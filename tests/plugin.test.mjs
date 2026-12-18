import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches autoCommit/noAck, pre-ack, swallowed catch, prefetch(0) & eachBatch heartbeat gap", () => {
  const dirty = `
channel.prefetch(0);
channel.consume("q", async (msg) => {
  try {
    channel.ack(msg);
    await processOrder(msg);
  } catch (e) { console.error(e); }
}, { noAck: true });
await consumer.run({ eachBatch: async ({ batch }) => { for (const m of batch.messages) await work(m); } });
`;
  const rules = new Set(scanText(dirty, "src/consumer.ts").map((f) => f.ruleId));
  for (const r of [
    "CONSUMER_UNBOUNDED_PREFETCH_OOM",
    "CONSUMER_ACK_BEFORE_AWAIT_HANDLER",
    "CONSUMER_SWALLOWED_ERROR_WITHOUT_DLQ",
    "CONSUMER_AUTO_COMMIT_OR_NOACK_DATA_LOSS",
    "KAFKA_BATCH_HEARTBEAT_STARVATION",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("DLQ consumer router acks on success and moves exhausted poison messages to DLQ", async () => {
  assert.equal(generate({ input: "topic=x dlqTopic=x" }).ok, false);
  const res = generate({ input: "topic=orders.events.v1 dlqTopic=orders.events.v1.dlq maxDeliveries=3" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "dlq.mjs").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.code));
  const dlq = []; let acks = 0; let nacks = 0;
  assert.equal((await mod.consumeSafely({ message: { id: 1 }, deliveryCount: 1, handleFn: async () => {}, ackFn: async () => { acks += 1; }, nackFn: async () => { nacks += 1; }, sendToDlqFn: async (d) => dlq.push(d) })).outcome, "acked");
  assert.equal((await mod.consumeSafely({ message: { id: 2 }, deliveryCount: 3, handleFn: async () => { throw new Error("bad"); }, ackFn: async () => { acks += 1; }, nackFn: async () => { nacks += 1; }, sendToDlqFn: async (d) => dlq.push(d) })).outcome, "dlq");
  assert.equal(dlq.length, 1);
  assert.equal(acks, 2);
  assert.equal(nacks, 0);
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-dlq-doctor/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-dlq-doctor/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
