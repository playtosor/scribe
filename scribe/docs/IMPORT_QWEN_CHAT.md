# Import a Qwen Chat export with SCRIBE

1. Put the Qwen Chat JSON export in `chat_Exports/`, for example `chat_Exports/ARCHI6.json`. The plain-text export is not needed.
2. In OpenCode, open the repository and select the **SCRIBE** agent. Send `CLEAN QWEN_CHAT ARCHI6`.
3. Review the report, then send `Charge le corpus ARCHI6.` to the same agent. Preparation alone does not load the corpus into the model context.

`CLEAN` runs the local Node.js importer. It leaves the raw export untouched, refuses to overwrite either output file, and writes `scribe/corpus/ARCHI6.corpus.md` and `scribe/corpus/ARCHI6.index.jsonl`. Use a different name for a revised export if both versions should be kept. The terminal equivalent is `node scribe/tools/clean_qwen_chat.js ARCHI6`.

Normalization is **not** redaction. Review the generated files before committing, publishing, or loading material that should not be sent to the model provider.
