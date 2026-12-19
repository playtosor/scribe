// Run with: node --test scribe/tests/clean_qwen_chat.test.js
"use strict";
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scribe-clean-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const tools = path.join(root, "scribe", "tools");
  const corpus = path.join(root, "scribe", "corpus");
  const exports = path.join(root, "chat_Exports");
  fs.mkdirSync(tools, { recursive: true });
  fs.mkdirSync(exports);
  for (const file of ["clean_qwen_chat.js", "build_corpus.js", "normalize.js"]) {
    fs.copyFileSync(path.join(__dirname, "../tools", file), path.join(tools, file));
  }
  const raw = "\uFEFF" + JSON.stringify([{ chat: { messages: [
    { id: "first", role: "user", content: "un te\u0455t", timestamp: 1 },
    { id: "second", role: "assistant", content_list: [
      { mcp_results: { mock: [{ example: "sample result" }] } },
    ], timestamp: 2 },
  ] } }]);
  const input = path.join(exports, "ARCHI6.json");
  fs.writeFileSync(input, raw);
  const run = (...args) => spawnSync(process.execPath, [path.join(tools, "clean_qwen_chat.js"), ...args], {
    cwd: exports,
    encoding: "utf8",
  });
  return { run, input, raw, corpus };
}

test("builds a normalized corpus and index without touching the JSON", (t) => {
  const { run, input, raw, corpus } = fixture(t);
  const result = run("ARCHI6");
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.messages, 2);
  assert.equal(report.orphanResults, 1);
  assert.match(fs.readFileSync(path.join(corpus, "ARCHI6.corpus.md"), "utf8"), /\[M1\] USER[\s\S]*un test/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(corpus, "ARCHI6.index.jsonl"), "utf8").split("\n")[0]).text, "un test");
  assert.equal(fs.readFileSync(input, "utf8"), raw);
  assert.deepEqual(fs.readdirSync(corpus).sort(), ["ARCHI6.corpus.md", "ARCHI6.index.jsonl"]);
});

test("refuses to replace even one existing output", (t) => {
  const { run, corpus } = fixture(t);
  fs.mkdirSync(corpus);
  const index = path.join(corpus, "ARCHI6.index.jsonl");
  fs.writeFileSync(index, "keep this file");
  const result = run("ARCHI6");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /already exists/);
  assert.equal(fs.readFileSync(index, "utf8"), "keep this file");
  assert.deepEqual(fs.readdirSync(corpus), ["ARCHI6.index.jsonl"]);
});

test("rejects paths, flags, reserved names and extra arguments", (t) => {
  const { run, corpus } = fixture(t);
  for (const args of [[], ["../ARCHI6"], ["ARCHI6.json"], ["--help"], ["ARCHI6", "extra"], ["NUL"], ["ARCHI6\n"]]) {
    const result = run(...args);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /one corpus name/);
  }
  assert.equal(fs.existsSync(corpus), false);
});

test("reports missing and malformed exports without exposing transcript text", (t) => {
  const { run, input, corpus } = fixture(t);
  const missing = run("MISSING");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /MISSING\.json/);
  for (const bad of ['{"private transcript marker"', '{"info": {}, "messages": []}']) {
    fs.writeFileSync(input, bad);
    const result = run("ARCHI6");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /valid Qwen Chat JSON export/);
    assert.doesNotMatch(result.stderr, /private transcript marker/);
    assert.deepEqual(fs.readdirSync(corpus), []);
  }
});
