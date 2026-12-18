import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".html", ".sql"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py" && ext !== ".sql") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : ext === ".sql" ? line.replace(/--.*$/, "") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/consumer.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b + 1)).join("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    if (/\b(?:autoCommit\s*:\s*true|noAck\s*:\s*true|enable_auto_commit\s*=\s*True)\b/.test(code)) {
      push("CONSUMER_AUTO_COMMIT_OR_NOACK_DATA_LOSS", "CRITICAL", i, 0,
        "Auto-commit / noAck loses messages silently when consumers crash mid-processing.",
        "Commit or ack explicitly only after durable completion.");
    }
    if (/\.(?:ack|commitOffsets)\s*\(/.test(code) && /\bawait\s+process/i.test(win(i + 1, i + 4))) {
      push("CONSUMER_ACK_BEFORE_AWAIT_HANDLER", "CRITICAL", i, 0,
        "Offset/message ack runs before awaiting async handler execution.",
        "Move ack/commit below the successful business handler await.");
    }
    if (/\bcatch\s*\([^)]*\)\s*\{/.test(code) && !/dlq|deadLetter|nack|requeue|throw/i.test(win(i, i + 4))) {
      push("CONSUMER_SWALLOWED_ERROR_WITHOUT_DLQ", "HIGH", i, 0,
        "Swallowed consumer exception silently skips failing poison messages without DLQ routing.",
        "Route poisoned messages to a Dead-Letter Queue after bounded retries.");
    }
    if (/\.prefetch\s*\(\s*0\s*\)/.test(code)) {
      push("CONSUMER_UNBOUNDED_PREFETCH_OOM", "HIGH", i, 0,
        "prefetch(0) buffers unlimited unacked broker frames into consumer memory.",
        "Set a tight per-channel prefetch limit (e.g. 10-50).");
    }
    if (/\beachBatch\s*:\s*async/.test(code) && !/\bheartbeat\s*\(/.test(win(i, i + 12))) {
      push("KAFKA_BATCH_HEARTBEAT_STARVATION", "MEDIUM", i, 0,
        "Long Kafka eachBatch handler never calls heartbeat(), risking group coordinator rebalance kicks.",
        "Call heartbeat() between sub-batches and check isRunning().");
    }
  }
  return findings;
}
