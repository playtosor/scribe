// Usage: node scribe/tools/clean_qwen_chat.js <NAME>
// Prepare a local Qwen corpus without loading it or overwriting an existing corpus.
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

function requirePlainPath(location, label, directory = false) {
  const stat = fs.lstatSync(location, { throwIfNoEntry: false });
  if (!(directory ? stat?.isDirectory() : stat?.isFile())) {
    throw new Error(`${label} must be ${directory ? "a directory" : "a regular file"} (not a symlink).`);
  }
}

function main(args) {
  const [name] = args;
  if (args.length !== 1 || name.length > 64 || !/^[A-Za-z0-9]/.test(name) || /[^A-Za-z0-9_-]/.test(name) ||
      /^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i.test(name)) {
    throw new Error("Supply one corpus name (1–64 ASCII letters, digits, underscores or hyphens, starting with a letter or digit); no paths or extensions.");
  }

  const exportDir = path.resolve(__dirname, "../../chat_Exports");
  const src = path.join(exportDir, `${name}.json`);
  const outDir = path.resolve(__dirname, "../corpus");
  requirePlainPath(exportDir, "chat_Exports/", true);
  requirePlainPath(src, `chat_Exports/${name}.json`);

  try {
    fs.mkdirSync(outDir);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  requirePlainPath(outDir, "scribe/corpus/", true);

  const filenames = [`${name}.corpus.md`, `${name}.index.jsonl`];
  if (filenames.some((file) => fs.lstatSync(path.join(outDir, file), { throwIfNoEntry: false }))) {
    throw new Error(`Corpus ${name} already exists (at least one output file); nothing was overwritten.`);
  }

  // Stage both files on the same filesystem. A hard link publishes each completed file
  // exclusively: an existing name cannot be replaced, even during concurrent imports.
  const staging = fs.mkdtempSync(path.join(outDir, ".qwen-import-"));
  const published = [];
  try {
    const build = spawnSync(process.execPath, [path.join(__dirname, "build_corpus.js"), src, staging, name], {
      encoding: "utf8",
      windowsHide: true,
    });
    if (build.error || build.status !== 0) {
      // Parser errors can contain text from the private transcript. Do not forward them.
      throw new Error("Corpus build failed. Check that the file is a valid Qwen Chat JSON export.");
    }
    for (const file of filenames) {
      const destination = path.join(outDir, file);
      fs.linkSync(path.join(staging, file), destination);
      published.push(destination);
    }
    process.stdout.write(build.stdout);
  } catch (error) {
    for (const file of published) fs.unlinkSync(file);
    if (error.code === "EEXIST") {
      throw new Error(`Corpus ${name} already exists (concurrent import); nothing was overwritten.`);
    }
    throw error;
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
