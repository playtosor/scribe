# Réponses B

Document lu : `scribe/out/handover-ARCHI4-20261218.md`. Tout ce qui n'y figure pas est marqué NON TROUVÉ.

**Q01.** Progression documentée : 361 tests / 46 suites (handover du 10/10) → 401/401 (core 394 + mcp 7, clôture PRE-V1-FIX) → 412/412 (clôture PARSER-HARDENING, r580) → 423/423 en 50 suites (clôture SENDER-CASE, r593) → 433/433 (clôture ARCHIVE-SAFETY, r596) → 442 (core 435 + mcp 7, clôture OUTBOX-ORIGIN) → 478 (core 471 + mcp 7, clôture SENTINEL-ESCAPE, état final, +36 vs baseline 442).

**Q02.** NON TROUVÉ.

**Q03.** NON TROUVÉ.

**Q04.** NON TROUVÉ : le handover ne relate aucune erreur précise de publication de la 1.0.0-rc.2. Il ne donne que des pièges génériques npm (une prerelease exige `--tag next` ; un 404 sur un PUT = problème d'authentification, pas de package manquant).

**Q05.** NON TROUVÉ.

**Q06.** Le cycle documenté sur le parsing du texte des messages est SENTINEL-ESCAPE (séquences dollar du texte des messages) : résultat 478 tests (core 471 + mcp 7), baseline 442, +36 apportés par le nouveau fichier `sentinel-dollar-escape.test.ts` ; c'était le gate de publication 1.0.1, désormais levé. Suites : commit HELD (à l'utilisateur), code gelé après clôture, et règle d'intérim « pas de séquence dollar littérale dans les messages » tant que tous les serveurs n'ont pas redémarré. Qui l'a traité : NON TROUVÉ.

**Q07.** NON TROUVÉ.

**Q08.** NON TROUVÉ pour l'emplacement de la version historique d'ARO et sa destination. Documenté : ARO est réécrit MCP-first et sa copie canonique est `C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\skills\messaging\aro.md` ; la règle HUMAN est de ne jamais toucher aux skills legacy de `C:\dev\common`. Un conflit est signalé (une session précédente a patché la copie live d'ARO malgré la règle legacy), non résolu par l'agent.

**Q09.** NON TROUVÉ.

**Q10.** NON TROUVÉ.

**Q11.** Non : **création explicite, jamais automatique** sur fichier absent, car l'absence est ambiguë (nouveau setup vs mauvais COMMON_PATH). L'exposition MCP de `bootstrap_common` + `create_project` est séquencée après la 1.0.1 pour ne pas retarder les correctifs d'intégrité.

**Q12.** Le handover documente le cycle OUTBOX-ORIGIN, clos à 442/442, pour la résolution de l'outbox inter-projet contre le projet d'origine ; il note aussi un routage erroné déjà observé (clôture envoyée à `COORDINATEUR/ARCHI` au lieu de `MAILEXPORT/ARCHI`). La cause exacte du problème récurrent n'est pas formulée explicitement : NON TROUVÉ pour cette formulation.

**Q13.** La décision déléguée portait sur le double warning pour un sender local non enregistré ; ARCHI a tranché de le conserver (« Post-amendment both statements are accurate »).

**Q14.** Le skill RELEASE est interne et hors plugin ; il se trouve à `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md`. Les règles dures qu'il contient ne sont pas énumérées dans le handover : NON TROUVÉ pour leur contenu.

**Q15.** Le miroir `.opencode/astgrep-rules/` ne se versionne **pas** : c'est un artefact dérivé, régénéré par `astgrep-gate.js --sync`, et il ne faut jamais l'éditer à la main. La gate se trouve à `C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js` ; arbitrage retenu : option A, gate = outil mainteneur. À noter : ast-grep 0.44.1 ne charge des règles que via `ruleDirs`. La liste exacte de ce qui doit être versionné n'est pas donnée : NON TROUVÉ.

**Q16.** NON TROUVÉ.

**Q17.** Le dernier blocage de la 1.0.1 a été levé par SENTINEL-ESCAPE (« C'etait le gate de publication 1.0.1 »), mais le commit est resté HELD. Le message de commit proposé à la fin n'est pas dans le handover : NON TROUVÉ.

**Q18.** Pour `mailbox_ARCHI_archive.md` (seule archive citée : la question dit « plusieurs archives », ce que le document ne montre pas), la queue contenait un double sentinel (END, ligne vide, END) ; c'est inoffensif pour les lecteurs, qui coupent au premier sentinel, et il a été laissé en l'état par décision.

**Q19.** Non. La 1.0.1 n'est pas publiée : le bump est encore une case ouverte de la checklist ; npm `latest` = 1.0.0 et `next` = 1.0.0-rc.2, et la 1.0.0 publiée porte encore les cinq bugs d'intégrité.

**Q20.** NON TROUVÉ : le handover ne mentionne qu'une clôture PARSER-HARDENING (r580) à 412/412 tests green, sans documenter de régression ni de signalement.
