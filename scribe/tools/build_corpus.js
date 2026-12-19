// Build a normalized, citable corpus from a Qwen chat export (JSON).
// Usage: node build_corpus.js <export.json> <outDir> <name>
// Outputs:
//   <name>.corpus.md    full transcript (answers, tool calls, tool results) with stable refs
//   <name>.index.jsonl  one segment per line: {ref, msg, role, kind, tool, src, ts, text}
// Refs: M<n> = n-th message (same numbering as *_numbered.txt); M<n>.T<k> = k-th tool call in M<n>.
"use strict";
const fs = require("fs");
const path = require("path");
const { normalize } = require("./normalize");

const [src, outDir, name] = process.argv.slice(2);
if (!src || !outDir || !name) {
  console.error("usage: node build_corpus.js <export.json> <outDir> <name>");
  process.exit(2);
}

const exported = JSON.parse(fs.readFileSync(src, "utf8").replace(/^\uFEFF/, ""));
const msgs = Array.isArray(exported) ? exported[0]?.chat?.messages : undefined;
if (!Array.isArray(msgs) || msgs.length === 0) {
  throw new Error("Expected a Qwen Chat export with a non-empty chat.messages array.");
}

function unwrapResult(value) {
  if (typeof value !== "string") return JSON.stringify(value, null, 2);
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map((p) => (p && p.type === "text" ? p.text : JSON.stringify(p))).join("\n");
    }
    return typeof parsed === "string" ? parsed : JSON.stringify(parsed, null, 2);
  } catch {
    return value;
  }
}

// Render tool params as readable YAML-like text so multi-line strings (file contents, mail bodies)
// are not stored as one huge escaped JSON line.
function renderParams(value, indent = "") {
  if (value === null || value === undefined) return `${indent}(no params recorded)`;
  if (typeof value !== "object") return `${indent}${String(value)}`;
  const lines = [];
  const entries = Array.isArray(value) ? value.map((v, i) => [`- [${i}]`, v]) : Object.entries(value);
  for (const [k, v] of entries) {
    const key = Array.isArray(value) ? k : `${k}:`;
    if (typeof v === "string" && v.includes("\n")) {
      lines.push(`${indent}${key} |`);
      for (const l of v.split("\n")) lines.push(`${indent}  ${l}`);
    } else if (v && typeof v === "object") {
      lines.push(`${indent}${key}`);
      lines.push(renderParams(v, indent + "  "));
    } else {
      lines.push(`${indent}${key} ${JSON.stringify(v)}`);
    }
  }
  return lines.join("\n");
}

// Hard-wrap very long lines (the read tool truncates them); prefer breaking on whitespace.
function wrapLong(text, max = 1500) {
  return text.split("\n").map((line) => {
    if (line.length <= max) return line;
    const out = [];
    let rest = line;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(" ", max);
      if (cut < max / 2) cut = max;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).replace(/^ /, "");
    }
    out.push(rest);
    return out.join("\n");
  }).join("\n");
}

const segments = [];
const stats = { messages: msgs.length, calls: 0, results: 0, orphanResults: 0 };

msgs.forEach((m, i) => {
  const msg = `M${i + 1}`;
  const base = { msg, role: m.role, ts: m.timestamp };
  if (m.role === "user") {
    segments.push({ ...base, ref: msg, kind: "text", src: `${m.id}`, text: m.content || "" });
    return;
  }
  let t = 0;
  const pending = [];
  (m.content_list || []).forEach((c, j) => {
    const srcRef = `${m.id}#content_list[${j}]`;
    if (c.phase === "answer" && c.content) {
      segments.push({ ...base, ref: msg, kind: "text", src: srcRef, text: c.content });
    } else if (c.tool_name) {
      const local = (c.extra && c.extra.local_mcp) || {};
      const calls = Object.entries(local).flatMap(([server, arr]) =>
        (arr || []).map((x) => ({ server, tool: x.tool_name, params: x.params })));
      if (calls.length === 0) calls.push({ server: c.mcp_name, tool: c.tool_name, params: null });
      for (const call of calls) {
        t++;
        stats.calls++;
        const ref = `${msg}.T${t}`;
        pending.push({ ref, tool: call.tool });
        segments.push({ ...base, ref, kind: "call", tool: `${call.server}.${call.tool}`, src: srcRef,
          text: renderParams(call.params) });
      }
    } else if (c.mcp_results) {
      for (const [server, arr] of Object.entries(c.mcp_results)) {
        for (const entry of arr || []) {
          for (const [tool, value] of Object.entries(entry)) {
            stats.results++;
            // Qwen exports do not carry call ids: pair with the oldest pending call of the same tool.
            const k = pending.findIndex((p) => p.tool === tool);
            const ref = k >= 0 ? pending.splice(k, 1)[0].ref : null;
            if (!ref) stats.orphanResults++;
            segments.push({ ...base, ref: ref || `${msg}.T?`, kind: "result", tool: `${server}.${tool}`,
              src: srcRef, text: unwrapResult(value) });
          }
        }
      }
    }
  });
});

for (const s of segments) s.text = wrapLong(normalize(s.text));

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `${name}.index.jsonl`),
  segments.map((s) => JSON.stringify(s)).join("\n") + "\n", "utf8");

const fmtTs = (ts) => (ts ? new Date(ts * 1000).toISOString().replace(".000Z", "Z") : "?");
let md = `# Corpus ${name}\n\nSource: ${path.basename(src)} - ${msgs.length} messages. ` +
  `Refs: [M<n>] message, [M<n>.T<k>] tool call/result.\n\n`;
let last = "";
for (const s of segments) {
  if (s.msg !== last) {
    md += `\n## [${s.msg}] ${s.role.toUpperCase()} - ${fmtTs(s.ts)}\n\n`;
    last = s.msg;
  }
  if (s.kind === "text") md += `${s.text}\n\n`;
  else if (s.kind === "call") md += `### [${s.ref}] CALL ${s.tool}\n${s.text}\n\n`;
  else md += `### [${s.ref}] RESULT ${s.tool}\n\`\`\`\`text\n${s.text}\n\`\`\`\`\n\n`;
}
fs.writeFileSync(path.join(outDir, `${name}.corpus.md`), md, "utf8");

const residual = {};
for (const ch of md) {
  const cp = ch.codePointAt(0);
  if ((cp >= 0x0370 && cp <= 0x052f) || (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0x200b && cp <= 0x200f)) {
    residual[ch] = (residual[ch] || 0) + 1;
  }
}
console.log(JSON.stringify({ ...stats, segments: segments.length, corpusChars: md.length,
  approxTokens: Math.round(md.length / 3.5), residualSuspectChars: residual }));
