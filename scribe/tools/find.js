// Corpus helper for building the benchmark: search or show segments.
// node find.js grep <regex> [maxHits]      -> ref + snippet around each hit
// node find.js show <ref> [maxChars]       -> text of a message (Mn) or tool call (Mn.Tk)
"use strict";
const fs = require("fs");
const path = require("path");
const L = fs.readFileSync(path.join(__dirname, "..", "corpus", "ARCHI4.index.jsonl"), "utf8")
  .trim().split("\n").map((l) => JSON.parse(l));
const [cmd, arg, n] = process.argv.slice(2);
if (cmd === "grep") {
  const re = new RegExp(arg, "gi");
  let hits = 0;
  for (const s of L) {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(s.text)) && hits < (Number(n) || 40)) {
      hits++;
      const a = Math.max(0, m.index - 120);
      console.log(`[${s.ref}] ${s.kind}${s.tool ? " " + s.tool : ""}: …${s.text.slice(a, m.index + 160).replace(/\s+/g, " ")}…`);
      if (!re.global) break;
    }
  }
} else if (cmd === "show") {
  const max = Number(n) || 3000;
  const segs = L.filter((s) => (arg.includes(".") ? s.ref === arg : s.msg === arg && s.kind === "text"));
  console.log(segs.map((s) => `{${s.ref} ${s.kind}}\n${s.text}`).join("\n").slice(0, max));
}
