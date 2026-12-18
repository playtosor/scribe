# Réponses — session ARCHI4 (fenêtre A, M114-M124)

Q01. Paliers visibles dans la fenêtre : 401 tests (1.0.0 publiée le 2026-11-17) → 433 (baseline avant OUTBOX-ORIGIN) → 442 (clôture OUTBOX-ORIGIN, core 435 + mcp 7, +9 : T1-T6, 9f, 9g) → 478 (clôture SENTINEL-ESCAPE, core 53 suites/471 + mcp 7, +36 : `sentinel-dollar-escape.test.ts`). Les paliers antérieurs à cette fenêtre ne sont pas documentés.

Q02. Écrit dans `[COMMON_PATH]/activity.log` (best-effort). Non exposé en MCP : volontairement pas un outil MCP ; lecture via le bin CLI `m-ai-l-activity-feed` (JSON, plus récent d'abord). Rétention : 30 jours via prune. Opérations journalisées : chaque envoi (« Every send is appended »).

Q03. NON TROUVÉ pour la raison de l'addendum et les limites par défaut/maximale du lecteur. Seul élément documenté : le lecteur est le bin CLI `m-ai-l-activity-feed`, tri du plus récent au plus ancien, `[]` (exit 0) si le log manque, lignes malformées ignorées.

Q04. NON TROUVÉ.

Q05. NON TROUVÉ.

Q06. NON TROUVÉ pour qui l'a traité. Documenté : le phantom (lignes collées parsées comme messages) a été remonté par AGENT1 sur le projet AG (mailbox corrompue) et corrigé en r580. Suite : la régression r593 (comparaison stricte du sender) avait été signalée par REVIEWER dès la review r580 sans être traitée, puis corrigée en r594 (`handlesEqual`) ; le ticket « marqueur de format » reste ouvert.

Q07. Consigné dans `Vibe/mcp_server/audit/backlog-messaging-2026-10-17.md` (« Retour d'usage ARCHI MESSAGING », 2026-10-17, statut « à prioriser, ne lance aucun chantier »). 6 besoins identifiés : aperçu non destructif, remplacement explicite, multi-destinataire, références structurées, envois idempotents, accusés explicites et distincts. Priorisation suggérée : aperçu sélectif + remplacement d'abord, puis multi-destinataire.

Q08. Emplacement du fichier legacy historique d'ARO : NON TROUVÉ. Documenté : la relecture ARO doit se faire sur le canonique `skills/messaging/aro.md` (MCP-first), pas sur le legacy ; règle dure HUMAN : ne jamais modifier les skills legacy de `C:\dev\common\skills` (référence en lecture seule).

Q09. NON TROUVÉ. (Seule mention : clôture r567 COMMON_PATH, citée comme source du backlog.)

Q10. NON TROUVÉ.

Q11. Non : décision « création explicite, jamais automatique » sur fichier absent. Raison : l'absence est ambiguë (nouveau setup vs mauvais COMMON_PATH) et une création implicite matérialiserait une config vide au mauvais endroit (classe de fallback silencieux éliminée en r567). Un outil dédié (`bootstrap_common`) sera appelé par ARO après confirmation utilisateur ; l'erreur « Projects file not found » reste mais devient actionnable (brief CHEF après 1.0.1, 13 → 15 outils).

Q12. Cause : l'outbox était résolu contre le projet/roster du destinataire avec le sender brut (`write-mail.ts:74`), d'où `outbox_warning` à chaque envoi inter-projet (trace perdue ou mal attribuée). Corrigé dans le cycle OUTBOX-ORIGIN (clos le 2026-12-12) : résolution contre le projet d'ORIGINE, dérivation partagée avec l'activity log.

Q13. Délégué : le double warning pour un sender local non enregistré (pre-send warning + `outboxWriteFailed`) et sa fusion éventuelle. ARCHI a tranché : les deux affirmations sont exactes → double warning conservé ; fusion cosmétique remise au backlog en LOW. (L'amendement 1 a aussi inversé 9d et ajouté 9f/9g.)

Q14. Emplacement : `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md` (skill interne, non distribué). Règles dures : ne faire que la chaîne de release (pas de code, feature ni doc) ; jamais de bump sans instruction explicite ; tout gate rouge = STOP ; jamais `npm unpublish` (rollback par dist-tag seulement) ; ne jamais modifier les skills legacy de `C:\dev\common\skills` ; SVN source de vérité, GitHub miroir, ordre obligatoire commit SVN → push GitHub → publish.

Q15. Décision A (2026-12-13). À versionner : le canonique `sgconfig.yml` + `astgrep-rules/` (5 règles), situés à la racine `C:\dev\m_AI_l_EXPORT`, par add ciblé hors commit de release (si la copie de travail SVN le couvre) ; et `audit/astgrep-canary/` (gate + fixtures + `.ignore`) dans `Vibe\mcp_server`, dans le commit de release. Le miroir `.opencode/astgrep-rules/` ne se versionne pas (artefact dérivé régénéré par `--sync`).

Q16. Contenu : 76 fichiers, 4,58 Mo (51 `.txt` = 4,33 Mo de logs régénérables, `deps.json`, 24 `.md` de mémoire projet, sous-dossier `astgrep-canary/` ~50 Ko). Recommandation : ne pas versionner les `.txt` ni `deps.json` (`svn:ignore "*.txt\ndeps.json"` sur `audit` ; `svn rm --keep-local` s'ils sont déjà versionnés) ; versionner les `.md` et `astgrep-canary/` (source du gate, dont la faillibilité est prouvée). Note : `.gitignore` de `mcp_server` ignore `audit/` en entier, donc rien n'atteint GitHub.

Q17. SENTINEL-ESCAPE a levé le dernier blocage (gate pré-publication 1.0.1), clos le 2026-12-12 : PASS, 478/478. Message de commit proposé : « Integrity fixes: outbox origin + sentinel dollar escape (478 tests); AST-GREP canary gate; MCP-first ARO + consumer READMEs; unversion audit logs ». ARCHI déconseille de l'appeler « Release 1.0.1 » (manifests encore en 1.0.0, le bump fait partie du flow RELEASE).

Q18. Les laisser en l'état, documenté (décision ARCHI). Raison : les archives sont append-only et les lecteurs coupent au premier sentinel, donc ces queues en surnombre sont ignorées et ne cachent rien ; réécrire l'historique pour un artefact bénin n'apporte rien. Même décision pour la copie abîmée du brief CHEF 1853 dans `mailbox_EXEC_archive.md`.

Q19. Rien dans la fenêtre ne montre une publication de 1.0.1 sur npm : les manifests sont encore en 1.0.0, le bump fait partie du flow RELEASE et le publish reste à faire après le pass documentaire utilisateur. La 1.0.0 publiée porte encore les cinq bugs.

Q20. Oui : la régression r593 (comparaison stricte du sender dans `matchesMessageKey`) rendait les messages legacy en lowercase non annulables/éditables/archivables ; elle avait bien été signalée par REVIEWER dès la review r580, mais sans être traitée. Corrigée en r594 (`handlesEqual`). Leçon retenue : risque signalé en review = ticket immédiat.
