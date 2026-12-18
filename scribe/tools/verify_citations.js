// Deterministic citation verifier. No model involved.
// Usage: node verify_citations.js <index.jsonl> <answer.md> [--json]
// A citation is a ref followed by a quoted excerpt:  [M12] « excerpt »  or  [M12.T3] "excerpt"
// An excerpt may contain "[...]" or "…" to elide text; fragments must then appear in order.
// Matching is done on normalized text (homoglyphs, invisible chars, quotes, dashes, whitespace, case).
// Statuses: OK (found at the cited ref) | MISPLACED (found, but under another ref) | NOT_FOUND |
//           UNKNOWN_REF (ref does not exist) | TOO_SHORT (excerpt under 12 chars, proves nothing)
// Exit codes: 0 = all citations OK, 1 = at least one MISPLACED/NOT_FOUND or no citation at all,
//             2 = execution error (fails closed).
"use strict";
const fs = require("fs");
const { matchKey } = require("./normalize");

const MIN_QUOTE_CHARS = 12;

function main() {
  const [indexPath, answerPath, flag] = process.argv.slice(2);
  if (!indexPath || !answerPath) {
    console.error("usage: node verify_citations.js <index.jsonl> <answer.md> [--json]");
    return 2;
  }
  const segments = fs.readFileSync(indexPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  if (segments.length === 0) throw new Error("empty index");

  // Text available under each ref. [M12] covers the whole message (text + calls + results);
  // [M12.T3] covers only that tool call and its result.
  const byRef = new Map();
  const add = (ref, text) => byRef.set(ref, (byRef.get(ref) || "") + " " + text);
  for (const s of segments) {
    add(s.msg, s.text);
    if (s.ref !== s.msg) add(s.ref, s.text);
  }
  for (const [k, v] of byRef) byRef.set(k, matchKey(v));

  const answer = fs.readFileSync(answerPath, "utf8");
  // French guillemets may nest (« le « x » faux »): they are matched with a depth counter.
  const re = /\[(M\d+(?:\.T\d+)?)\]\s*(?:(«)|"([^"\n]+?)"|“([^”\n]+?)”)/g;
  const results = [];
  let m;
  while ((m = re.exec(answer)) !== null) {
    const ref = m[1];
    let quote = m[3] || m[4];
    if (m[2]) {
      let depth = 1;
      let i = re.lastIndex;
      for (; i < answer.length && depth > 0; i++) {
        if (answer[i] === "«") depth++;
        else if (answer[i] === "»") depth--;
      }
      if (depth !== 0) throw new Error(`unbalanced « » after [${ref}]`);
      quote = answer.slice(re.lastIndex, i - 1).trim();
      re.lastIndex = i;
    }
    const fragments = quote.split(/\[\s*(?:\.\.\.|…)\s*\]|…/).map(matchKey).filter((f) => f.length > 0);
    const line = answer.slice(0, m.index).split("\n").length;
    const foundIn = (text) => {
      if (!text || fragments.length === 0) return false;
      let pos = 0;
      for (const f of fragments) {
        const i = text.indexOf(f, pos);
        if (i < 0) return false;
        pos = i + f.length;
      }
      return true;
    };
    let status = "NOT_FOUND";
    let actual = null;
    // Very short excerpts prove nothing (they match almost anywhere): rejected.
    if (fragments.join("").length < MIN_QUOTE_CHARS) status = "TOO_SHORT";
    else if (!byRef.has(ref)) status = "UNKNOWN_REF";
    else if (foundIn(byRef.get(ref))) status = "OK";
    else {
      for (const [k, v] of byRef) {
        if (/^M\d+$/.test(k) && foundIn(v)) { actual = k; status = "MISPLACED"; break; }
      }
    }
    results.push({ line, ref, status, actual, quote: quote.length > 90 ? quote.slice(0, 87) + "..." : quote });
  }

  const count = (s) => results.filter((r) => r.status === s).length;
  const summary = { total: results.length, ok: count("OK"), misplaced: count("MISPLACED"),
    notFound: count("NOT_FOUND") + count("UNKNOWN_REF"), tooShort: count("TOO_SHORT") };
  if (flag === "--json") {
    console.log(JSON.stringify({ summary, results }, null, 2));
  } else {
    for (const r of results) {
      const where = r.actual ? ` (found in ${r.actual})` : "";
      console.log(`${r.status.padEnd(11)} L${r.line} [${r.ref}]${where} « ${r.quote} »`);
    }
    console.log(`\nTOTAL ${summary.total} | OK ${summary.ok} | MISPLACED ${summary.misplaced} | NOT_FOUND ${summary.notFound} | TOO_SHORT ${summary.tooShort}`);
    if (summary.total === 0) console.log("FAIL: no citation found (fails closed).");
  }
  return summary.total > 0 && summary.ok === summary.total ? 0 : 1;
}

try {
  process.exitCode = main();
} catch (e) {
  console.error(`ERROR: ${e.message}`);
  process.exitCode = 2;
}
