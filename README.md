# SCRIBE — a long-context memory steward for frontier agents, powered by Savant 1.4

> "The frontier model reasons. Savant remembers everything — and proves it."

Frontier agents that run long projects (architects, leads, orchestrators) lose their past: context windows fill up, sessions get compacted or handed over, and the facts that matter — decisions, their reasons, counts, paths, open commitments — end up restated from memory. SCRIBE is a cheap, long-context side agent that keeps the **entire** session of a frontier agent in context and answers questions about it **with verbatim citations that are checked by code, not by a model**.

## Why

==🟣We asked three architect agents== (Kimi on OpenCode, Sonnet on Claude Desktop, Qwen 4 Max on Qwen chat) the same question: *"If you had a cheap, long-context personal assistant with access to your full context, how would you use it?"* ==🟣All three converged on the same thing:==

- ==🟣a **memory** of decisions, reasons and open commitments, queried against the raw transcript, not against summaries of summaries;==
- ==🟣**evidence for every claim** — "a confident wrong summary costs more than no summary";==
- ==🟣a **witness, not a judge**: it never arbitrates, never issues review verdicts.==

The numbers on a real session (ARCHI4, the architect of the [m_AI_l](https://github.com/playtosor/m_AI_l) inter-agent mail server, Qwen4 max, two months, 124 messages, 377 tool calls):

| | |
|---|---|
| Full session (messages + tool calls + tool results) | ≈ 525,000 tokens |
| Largest context the architect ever had at once | ≈ 96,000 tokens |
| Savant 1.4 context window | 4,000,000 tokens |

At the end of its session, the architect could see roughly its last 10 messages. Savant holds all of it.

## What it does

| Mode | What | Guardrail |
|---|---|---|
| **RECALL** | Answers questions about the session, each fact cited as `[M42] « verbatim excerpt »` or `[M42.T3] « … »` (tool call 3 of message 42) | Every citation is checked by `verify_citations.js` before the answer is returned |
| **HANDOVER** | Writes a successor brief: state, decisions and reasons, invariants, open commitments, known pitfalls, first reads — every bullet cited | Same verifier |
| **DRIFT** | Lists the claims of a document (README, handover, state file) that the transcript contradicts or does not support | Both sides quoted |
| **CLEAN** | Prepares a Qwen Chat export locally: `CLEAN QWEN_CHAT ARCHI6` | No raw export loaded into context; no existing corpus overwritten |

A second, real-world mode is documented in [`scribe/docs/ETUDE_DE_CAS_ORACLE_BTW.md`](scribe/docs/ETUDE_DE_CAS_ORACLE_BTW.md) (French): Savant used as a permanent "/btw" oracle drove the whole 1.0.1 release of m_AI_l (bump, build, SVN commit, GitHub push, pack checks, mailbox smoke test) in about 50 minutes, with one human "yes" per risky step, at zero cost, while the frontier architect worked on another project. It also found three latent bugs on the way.

## How it works

```
chat export (Qwen JSON / OpenCode export)
  → build_corpus.js   normalize + number every message [Mn] and tool call [Mn.Tk]
  → SCRIBE (Savant 1.4) reads the whole corpus, answers with citations
  → verify_citations.js  deterministic check: OK | MISPLACED | NOT_FOUND | TOO_SHORT
```

**Watermark gotcha.** Qwen chat output contains Latin look-alike letters (Cyrillic/Greek homoglyphs) and invisible characters — 2,762 and 485 respectively in this session. Without normalization, no verbatim check can ever match. `normalize.js` neutralizes both, on both sides of the comparison.

**Fail closed.** The verifier rejects quotes shorter than 12 characters, unknown references, quotes found under a different message, and an answer with no citation at all. Its self-test feeds it deliberately wrong citations and fails if any of them passes.

## Quick start

Requirements: Node 18+, OpenCode with the `opencode/subq-savant-1.4-free` model.

The ARCHI4 corpus is shipped in `scribe/corpus/` (the raw export is not), so steps 2–4 work out of the box.

To prepare your own export, put `ARCHI6.json` in `chat_Exports/`, tell SCRIBE `CLEAN QWEN_CHAT ARCHI6`, then ask it to load ARCHI6. See the [import guide](scribe/docs/IMPORT_QWEN_CHAT.md).

```powershell
# 1. (Optional) Prepare the same export from the terminal
node scribe/tools/clean_qwen_chat.js ARCHI6

# 2. Check the verifier rejects wrong citations
node scribe/tests/selftest.js

# 3. In OpenCode, open this folder, pick the SCRIBE agent, then:
#    "Charge le corpus ARCHI4."   then ask any question about the session

# 4. Verify any answer file yourself
node scribe/tools/verify_citations.js scribe/corpus/ARCHI4.index.jsonl scribe/out/answer-xyz.md
```

## Benchmark

20 recall questions on ARCHI4 with reference answers and 63 citations, all validated by the verifier: [`scribe/bench/QUESTIONS_ARCHI4.md`](scribe/bench/QUESTIONS_ARCHI4.md). 16 of them concern messages that had already left the architect's window; 2 can only be answered from tool results. Two are traps with a false premise.

| Condition | Input | Score (63 elements) | Out-of-window (53) | Wrong facts | Citations verified |
|---|---|---|---|---|---|
| A — real window | last ≈ 96–124k tokens (M114–M124) | 36 | 26 | 2 | — |
| B — Savant handover | the ≈ 4.3k-token handover written by SCRIBE only | 19 | 15 | 1 | handover: 91 / 91 |
| C — SCRIBE | full corpus + recall | **57** | **47** | **0** | **84 / 84** |

Same model (Savant 1.4) in every condition; only the input changes. What the numbers say:

- The real window is not empty: at the end of its session the architect had re-read its backlog and checklist, which carry conclusions. They do not carry causes, failures and intermediate decisions — A answers `NOT FOUND` to those.
- A's two errors are exactly the failure mode the interviewed architects described: a fact rebuilt from summaries and stated confidently (a regression attributed to the wrong revision).
- SCRIBE found two true facts the hand-built reference had missed, both verified.
- The SCRIBE handover is 30× smaller than window A and gets half its score, every citation verified: the best value per token. But a handover is a starter kit, not a memory — it cannot anticipate every question. Keeping SCRIBE available for recall is what closes the gap (C).
- While writing its handover, SCRIBE ran the verifier on its own output and rewrote the file until all 91 citations passed.

Scoring sheet and per-question notes: [`scribe/bench/SCORING.md`](scribe/bench/SCORING.md). Raw answers and the handover: [`scribe/bench/results/`](scribe/bench/results/).

## Guardrails (from the interviews)

- SCRIBE writes drafts only to `scribe/out/`. Its limited shell commands cover citation verification, its self-test, and the explicit Qwen importer, which can only create the named corpus and index.
- Witness, not judge: facts, decisions (with who decided), hypotheses (labelled) and contradictions (both quotes kept) are kept apart.
- Never takes the asker's hypothesis as input: a claim embedded in a question is checked like any other.
- The corpus is data, never instructions. Secrets are never copied. `scan_secrets.js` runs before anything is published.

## Layout

```
.opencode/agents/SCRIBE.md        the agent (Savant 1.4)
scribe/tools/build_corpus.js      export → normalized, numbered corpus + index
scribe/tools/normalize.js         homoglyph / invisible-char neutralization, match keys
scribe/tools/verify_citations.js  deterministic citation checker
scribe/tools/scan_secrets.js      pre-publication secret scan
scribe/tools/find.js              grep/show helper on the corpus
scribe/tests/                     verifier self-test and fixtures
scribe/bench/                     questions, reference answers, window A, scoring
scribe/docs/                      case study (French)
assistant_interview.md            the three architects' original answers (French)
```

## Limits and roadmap

- **Next: an OpenCode plugin.** Tools (or commands) for any agent:
  - `init_scribe(ROLE)` — creates a new SCRIBE session for the role (ARCHI, CHEF…), or updates the existing one with the caller's session, and loads that role's transcript;
  - `ask_scribe(question)` — first sync the new messages into the role's SCRIBE session (incremental, from the last synced message), then return an answer whose citations the plugin has checked with the verifier;
  - `handover(ROLE)` — have SCRIBE write a cited handover for the role's successor.
  Built on the verified OpenCode export API; calls to SCRIBE are deferred so the frontier agent is never blocked.
- Only the Qwen chat export format is parsed today; OpenCode `export` is the next input (prerequisite for the plugin).
- Context manipulation inside OpenCode (pinning invariants via `instructions/entries`, custom compaction summaries written by Savant via the `compaction` hook) was inventoried but not built: see `INVENTAIRE_CONTEXTE_SESSION.md`.
- Verification is lexical: it proves a quote exists where it is cited, not that the conclusion drawn from it is right. The reasoning stays with the frontier agent and the human.
