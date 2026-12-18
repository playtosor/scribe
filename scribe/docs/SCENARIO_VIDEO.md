# Scénario de la vidéo de démo (≈ 3 min)

Langue des écrans : anglais (sous-titres ou voix au choix). Enregistrer en 1080p, police du terminal agrandie.

| # | Durée | À l'écran | Texte / voix |
|---|---|---|---|
| 1 | 0:00–0:20 | Titre + phrase d'accroche | « Frontier agents forget. SCRIBE, powered by Savant 1.4, remembers everything — and proves it. » |
| 2 | 0:20–0:45 | `assistant_interview.md` : surligner 3 citations (Kimi, Sonnet, Qwen) | « We asked three architect agents what they'd do with a cheap long-context assistant. Same answer: a memory with evidence, a witness not a judge. » |
| 3 | 0:45–1:05 | Tableau du README : 525k tokens / 96k vus / 4M Savant | « On a real two-month session, the architect could only see its last ten messages. Savant holds all 525,000 tokens. » |
| 4 | 1:05–1:20 | Terminal : `node scribe/tools/build_corpus.js …` puis la sortie (homoglyphes = 0 résiduels) | « Export, normalize — Qwen output is watermarked with look-alike letters — number every message and tool call. » |
| 5 | 1:20–2:05 | OpenCode, agent SCRIBE : « Charge le corpus ARCHI4 » (accélérer le chargement), puis Q01 (« Comment le nombre de tests a-t-il évolué ? ») → réponse avec citations | « Ask anything. Every fact comes with a verbatim citation. » |
| 6 | 2:05–2:25 | Terminal : `verify_citations.js` sur la réponse → toutes OK ; puis `selftest.js` → PASS | « Citations are checked by code, not by a model. And the checker is tested against deliberately wrong citations. » |
| 7 | 2:25–2:40 | Question piège Q19 (« La 1.0.1 a-t-elle été publiée pendant la session ? ») → SCRIBE corrige la prémisse | « It doesn't take your hypothesis for granted. » |
| 8 | 2:40–2:55 | Tableau des résultats A / B / C | « Real window vs Savant handover vs SCRIBE, same 20 questions. » |
| 9 | 2:55–3:10 | Étude de cas : release 1.0.1 en 50 min, 0 $, 3 bugs trouvés | « In real use, Savant ran a full release as a supervised /btw oracle, while the frontier architect worked elsewhere. » |
| 10 | 3:10–3:15 | URL du dépôt | — |

## À préparer avant d'enregistrer

- Une session SCRIBE avec le corpus déjà chargé (le chargement complet prend plusieurs appels de lecture : le filmer une fois en accéléré).
- Les réponses à Q01 et Q19 déjà vérifiées (`scribe/out/`), au cas où une prise rate.
- Le tableau des résultats rempli dans le README.
