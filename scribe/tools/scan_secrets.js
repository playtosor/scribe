// Pre-publication scan for secret-like strings. Prints matches masked (first 6 chars only).
// Usage: node scan_secrets.js <file> [<file> ...]
// Exit codes: 0 = nothing found, 1 = suspect strings found, 2 = execution error.
"use strict";
const fs = require("fs");

const PATTERNS = {
  jwt: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g,
  npmToken: /npm_[A-Za-z0-9]{30,}/g,
  githubToken: /gh[pousr]_[A-Za-z0-9]{30,}/g,
  openaiLikeKey: /\bsk-[A-Za-z0-9_-]{20,}/g,
  awsKey: /AKIA[0-9A-Z]{16}/g,
  privateKey: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  assignedSecret: /(password|passwd|secret|token|api[_-]?key)["']?\s*[:=]\s*["']?[^\s"'`,;)]{8,}/gi,
  email: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g,
};

try {
  const files = process.argv.slice(2);
  if (files.length === 0) throw new Error("usage: node scan_secrets.js <file> [...]");
  let total = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    for (const [name, re] of Object.entries(PATTERNS)) {
      const hits = [...new Set(text.match(re) || [])];
      if (hits.length === 0) continue;
      total += hits.length;
      const masked = hits.slice(0, 8).map((h) => h.slice(0, 6) + "…(" + h.length + ")");
      console.log(`${f}\t${name}\t${hits.length}\t${masked.join("  ")}`);
    }
  }
  console.log(`TOTAL suspect strings: ${total}`);
  process.exitCode = total === 0 ? 0 : 1;
} catch (e) {
  console.error(`ERROR: ${e.message}`);
  process.exitCode = 2;
}
