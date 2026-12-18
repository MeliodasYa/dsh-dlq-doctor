function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "topic=orders.events.v1 dlqTopic=orders.events.v1.dlq maxDeliveries=3" } = {}) {
  const kv = parseKv(input);
  const topic = kv.topic || "orders.events.v1";
  const dlqTopic = kv.dlqTopic || topic + ".dlq";
  const maxDeliveries = Number(kv.maxDeliveries || 3);
  if (!topic || topic === dlqTopic) return { ok: false, error: "Provide distinct source topic and dlqTopic." };
  if (!Number.isInteger(maxDeliveries) || maxDeliveries < 1 || maxDeliveries > 20) return { ok: false, error: "maxDeliveries must be 1..20." };

  const lines = [
    `export const SOURCE_TOPIC = ${JSON.stringify(topic)};`,
    `export const DLQ_TOPIC = ${JSON.stringify(dlqTopic)};`,
    `export const MAX_DELIVERIES = ${maxDeliveries};`,
    "",
    "export async function consumeSafely({ message, deliveryCount = 1, handleFn, ackFn, nackFn, sendToDlqFn }) {",
    "  try {",
    "    await handleFn(message);",
    "    await ackFn(message);",
    "    return { outcome: \"acked\" };",
    "  } catch (err) {",
    "    if (deliveryCount >= MAX_DELIVERIES) {",
    "      await sendToDlqFn({ topic: DLQ_TOPIC, originalTopic: SOURCE_TOPIC, error: String(err?.message || err), payload: message });",
    "      await ackFn(message);",
    "      return { outcome: \"dlq\" };",
    "    }",
    "    await nackFn(message, { requeue: true });",
    "    return { outcome: \"requeued\" };",
    "  }",
    "}",
  ];
  return { ok: true, topic, dlqTopic, maxDeliveries, code: lines.join("\n") + "\n" };
}
