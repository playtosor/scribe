// Self-test: the verifier must reject the deliberately wrong citations of the fixture.
// Usage: node scribe/tests/selftest.js   (exit 0 = verifier behaves as expected)
"use strict";
const { execFileSync } = require("child_process");
const path = require("path");

const root = path.resolve(__dirname, "..");
const expected = { total: 8, ok: 4, misplaced: 1, notFound: 2, tooShort: 1 };
let out;
try {
  out = execFileSync("node", [path.join(root, "tools", "verify_citations.js"),
    path.join(root, "corpus", "ARCHI4.index.jsonl"),
    path.join(__dirname, "fixtures", "answer_selftest.md"), "--json"], { encoding: "utf8" });
  console.error("FAIL: verifier exited 0 on a fixture that contains wrong citations");
  process.exit(1);
} catch (e) {
  if (e.status !== 1) { console.error(`FAIL: unexpected exit code ${e.status}`); process.exit(1); }
  out = e.stdout;
}
const { summary } = JSON.parse(out);
const diff = Object.keys(expected).filter((k) => summary[k] !== expected[k]);
if (diff.length) {
  console.error("FAIL", JSON.stringify({ expected, got: summary }));
  process.exit(1);
}
console.log("PASS", JSON.stringify(summary));
