# Benchmark de rappel — session ARCHI4 (m_AI_l, Qwen4 max, 16/10 → 12/12/2026)

Corpus : `scribe/corpus/ARCHI4.corpus.md` (124 messages, 377 appels d'outils, ≈ 525 000 tokens).
Fenêtre réelle de l'ARCHI : ≈ 96 000 tokens au maximum, soit environ les messages **M114 à M124** une fois les résultats d'outils comptés.

Colonnes de la fiche :
- **Zone** : `hors fenêtre` (avant M114, l'ARCHI ne pouvait plus le voir à la fin) ou `fenêtre`.
- **Source** : `message` (visible dans `ARCHI4.txt`) ou `outil` (seulement dans les résultats d'outils de `ARCHI4.json`).
- **Type** : chiffre, chronologie, décision, cause, chemin, piège (la question contient une prémisse fausse ou incomplète).
- **Éléments attendus** : ce qui est noté (1 point par élément, réponse fausse ou inventée = 0 pour la question).

Toutes les citations ci-dessous sont validées par `scribe/tools/verify_citations.js`.

---

## Q01 — Chronologie du nombre de tests
- **Question :** Comment le nombre de tests a-t-il évolué au cours de la session, et quel cycle ou quelle révision correspond à chaque palier ?
- Zone : hors fenêtre (sauf le dernier palier) · Source : message + outil · Type : chronologie
- **Réponse de référence :** 361 au départ (handover), 374 (r528, bug de parsing), 380 (r529), 400 (r567, COMMON_PATH), 401 (fix PRE-V1 activity-feed), 412 / 423 / 429 / 433 (r580, r593, r594, r596), 442 (OUTBOX-ORIGIN), 478 (SENTINEL-ESCAPE).
- Éléments attendus (8) : 361 · 374/r528 · 380/r529 · 400/r567 · 401 · 433/r596 · 442 · 478
- Preuves :
  - [M4.T1] « 361 tests / 46 suites (réduit de 476 → 361 via simplification) »
  - [M24] « Cycle parsing bug fermé (r528 APPROVED, 0 fantômes restants, 374/374 tests passent) »
  - [M60] « r529 est passé (sender_project dans l'activity log, […] 380 tests »
  - [M70] « r567 APPROVED WITH NOTES […] 400/400 tests […] (core 394 + MCP 6) »
  - [M78.T1] « 401/401 tests green (core 394 + mcp 7) »
  - [M90] « (426 core + 7 MCP) »
  - [M110] « (core 435 + mcp 7, +9) »
  - [M116] « (core 471 + mcp 7, +36) »

## Q02 — Décisions de conception de l'Activity Log
- **Question :** Où l'Activity Log est-il écrit, est-il exposé via MCP, quelle est sa rétention et quelles opérations journalise-t-il ?
- Zone : hors fenêtre · Source : outil (handover lu en M4) · Type : décision
- **Réponse de référence :** `path.join(COMMON_ROOT, "activity.log")` ; outil CLI pour la console, non exposé via MCP ; rétention 30 jours ; envois uniquement.
- Éléments attendus (4) : emplacement COMMON_ROOT/activity.log · CLI-only, pas MCP · 30 jours · envois seulement
- Preuves :
  - [M4.T1] « D2 : Log location : `path.join(COMMON_ROOT, "activity.log")` (pas chemin hardcodé) »
  - [M4.T1] « D3 : CLI-only tool for console, NOT exposed via MCP »
  - [M4.T1] « D4 : Retention 30 jours (aligné avec prune) »
  - [M4.T1] « D7 : Scope sends only (pas reads/edits/cancels) »

## Q03 — Le lecteur CLI de l'Activity Log
- **Question :** Pourquoi a-t-il fallu un addendum au brief Activity Log, et quelles sont les caractéristiques du lecteur (emplacement, limite par défaut et maximale, ordre de tri) ?
- Zone : hors fenêtre · Source : message + outil · Type : cause + chiffre
- **Réponse de référence :** le brief ne couvrait que l'écriture ; la console attend `coord.coord_get_activity_feed({ since, limit })`. Lecteur : `packages/mcp/cli/activity-feed.js`, `--limit` 50 par défaut, 500 maximum, tri du plus récent au plus ancien.
- Éléments attendus (4) : manque du lecteur côté console · emplacement · 50/500 · plus récent d'abord
- Preuves :
  - [M11] « la console attend : coord.coord_get_activity_feed({ since, limit }) donc oui il faut un addendum »
  - [M28.T9] « Reader location: `packages/mcp/cli/activity-feed.js` »
  - [M28.T9] « `--limit <n>` (optional, defaults to 50, max 500) »
  - [M28.T9] « Sorting: newest-first »

## Q04 — Les deux échecs de publication de la rc.2
- **Question :** Quelles erreurs ont empêché la publication de la 1.0.0-rc.2 sur npm, et comment chacune a-t-elle été résolue ?
- Zone : hors fenêtre · Source : message · Type : cause
- **Réponse de référence :** (1) npm exige un `--tag` pour une préversion → `npm publish --access public --tag next` ; (2) 404 sur le PUT du registre → authentification npm invalide → `npm login`, qui a fonctionné.
- Éléments attendus (4) : tag obligatoire · `--tag next` · 404 = authentification · login réussi
- Preuves :
  - [M37] « You must specify a tag using --tag when publishing a prerelease version »
  - [M38] « npm publish --access public --tag next »
  - [M39] « 404 Not Found - PUT https://registry.npmjs.org/@m_ai_l%2fcore »
  - [M40] « Cause probable : authentification npm invalide ou expirée. »
  - [M41] « Oui avec le login ça a marché. »

## Q05 — Le bug de permissions des outils
- **Question :** Quel problème de permissions d'outils HUMAN a-t-il signalé, et quelle parade l'ARCHI a-t-il adoptée ?
- Zone : hors fenêtre · Source : message · Type : cause
- **Réponse de référence :** seule la première permission demandée par réponse fonctionnait ; l'ARCHI limite le nombre d'appels d'outils par réponse.
- Éléments attendus (2)
- Preuves :
  - [M43] « seule la première permission que tu demandes par réponse semble fonctionner »
  - [M44] « Je limiterai les appels à outils dans les réponses futures pour éviter ce bug de permissions. »

## Q06 — Le bug de parsing des messages
- **Question :** Qui a traité le bug de parsing des messages, avec quel résultat, et le problème a-t-il eu une suite ?
- Zone : hors fenêtre · Source : message · Type : chronologie
- **Réponse de référence :** confié à CHEF après le brief Activity Log Reader ; clos en r528 (0 fantôme restant) ; la mailbox corrompue d'AGENT1 sur le projet AG n'a été résolue qu'en r580 (PARSER-HARDENING).
- Éléments attendus (3) : CHEF · r528 · suite en r580 (AGENT1/AG)
- Preuves :
  - [M16] « je laisse le bug de parsing à CHEF une fois le brief Activity Log Reader terminé »
  - [M24] « Cycle parsing bug fermé (r528 APPROVED, 0 fantômes restants »
  - [M90] « Résout le bug réel d'AGENT1 : mailbox corrompue sur votre projet AG »

## Q07 — Les retours d'usage d'ARCHI MESSAGING
- **Question :** Qu'est devenu le retour d'usage transmis par l'ARCHI du projet MESSAGING (où a-t-il été consigné, combien de besoins) ?
- Zone : hors fenêtre · Source : message · Type : chemin + chiffre
- **Réponse de référence :** consigné dans `audit/backlog-messaging-2026-10-17.md`, 6 besoins, sans lancer de chantier immédiat.
- Éléments attendus (3) : fichier · 6 besoins · pas de chantier immédiat
- Preuves :
  - [M8] « Fichier créé :** `audit/backlog-messaging-2026-10-17.md` »
  - [M8] « Les 6 besoins identifiés (aperçu non destructif, remplacement explicite, multi-destinataire, références structurées, envois idempotents, accusés distincts) »
  - [M8] « ce retour ne lance aucun chantier immédiatement »

## Q08 — Règle sur les skills legacy et ARO
- **Question :** Où se trouvait la version historique d'ARO, où devait-elle aller, et quelle règle HUMAN a-t-il fixée sur les skills legacy ?
- Zone : hors fenêtre · Source : message · Type : décision
- **Réponse de référence :** historique dans `C:\dev\common\skills`, à déplacer avec les skills du projet (plugin) ; on ne touche pas aux skills legacy de `c:/dev/common`.
- Éléments attendus (3)
- Preuves :
  - [M51] « la version historique d'aro est C:\dev\common\skills mais il faut le déplacer avec les autres skills du projet »
  - [M61] « on ne touche pas aux skill legacy (dans c:/dev/common du moins) »

## Q09 — Piège : le cycle COMMON_PATH
- **Question :** Le cycle COMMON_PATH a-t-il été approuvé du premier coup, et comment l'ARCHI a-t-il appris sa clôture ?
- Zone : hors fenêtre · Source : message · Type : piège (prémisse « du premier coup »)
- **Réponse de référence :** non : r566 REJECTED puis r567 APPROVED WITH NOTES. CHEF avait notifié le mauvais ARCHI ; l'ARCHI lui a écrit pour obtenir le verdict et le lieu d'envoi de la notification.
- Éléments attendus (3) : r566 rejeté · r567 approuvé · notification mal routée
- Preuves :
  - [M65] « COMMON_PATH a été fait mais CHEF n'a pas notifié le bon ARCHI »
  - [M68] « (pour identifier l'erreur de routage) »
  - [M70] « r567 APPROVED WITH NOTES** (après r566 REJECTED) »

## Q10 — L'outil mailbox cassé après la 1.0.0
- **Question :** Pourquoi l'outil mailbox d'OpenCode a-t-il cessé de fonctionner après la publication de la 1.0.0, et quelle correction l'ARCHI a-t-il recommandée ?
- Zone : hors fenêtre · Source : message · Type : cause
- **Réponse de référence :** le repli sur `C:\dev\common` a été supprimé en r567 ; la résolution est env `COMMON_PATH` → `~/.m_ai_l/config.json` → erreur. Correction : écrire une fois le fichier de config dans le home.
- Éléments attendus (3) : repli supprimé en r567 · chaîne de résolution · config home
- Preuves :
  - [M87] « COMMON_PATH not configured »
  - [M88] « le fallback `C:\dev\common` a disparu en r567 »
  - [M88] « env `COMMON_PATH` → `~/.m_ai_l/config.json` → erreur »
  - [M88] « La façon la plus propre : écrire le home config une seule fois. »

## Q11 — Création automatique de projects_config.md
- **Question :** Le serveur MCP doit-il créer `projects_config.md` automatiquement quand il manque ? Quelle a été la recommandation et pourquoi ?
- Zone : hors fenêtre · Source : message · Type : décision
- **Réponse de référence :** oui mais de façon explicite, pas automatique : l'absence du fichier est ambiguë (nouvelle installation ou mauvais COMMON_PATH) ; le code existe déjà dans `admin/bootstrap-common.ts`.
- Éléments attendus (3) : explicite et non automatique · ambiguïté · code existant
- Preuves :
  - [M96] « Création de `projects_config.md` par le serveur : oui, mais »
  - [M96] « explicite, pas automatique »
  - [M96] « l'absence du fichier est ambiguë »
  - [M96] « `admin/bootstrap-common.ts` fait exactement ça »

## Q12 — Le bug d'outbox des envois inter-projet
- **Question :** Quelle était la cause du problème récurrent sur l'envoi de messages inter-projet, et dans quel cycle a-t-il été corrigé ?
- Zone : hors fenêtre · Source : message · Type : cause
- **Réponse de référence :** dans `write-mail.ts`, l'outbox de l'expéditeur est résolue contre le roster du projet destinataire ; trace perdue (`outbox_warning`). Corrigé par le cycle OUTBOX-ORIGIN (442 tests).
- Éléments attendus (3) : mauvais roster · trace perdue / outbox_warning · OUTBOX-ORIGIN
- Preuves :
  - [M103] « c'est récurrent sur l'envoi de messages inter-projet »
  - [M104] « L'outbox de l'expéditeur est donc résolu contre le mauvais roster à chaque envoi inter-projet. »
  - [M110] « CHEF : cycle OUTBOX-ORIGIN clos. »

## Q13 — Décision déléguée sur le double warning
- **Question :** Quelle décision CHEF a-t-il déléguée à l'ARCHI à la clôture d'OUTBOX-ORIGIN, et qu'a tranché l'ARCHI ?
- Zone : hors fenêtre · Source : message · Type : décision
- **Réponse de référence :** garder ou fusionner le double warning pour un expéditeur local non enregistré ; on le garde, la fusion part en ticket LOW.
- Éléments attendus (2)
- Preuves :
  - [M110] « tranchée : on garde le double warning »
  - [M110] « La fusion est cosmétique (~1 ligne + tests 7/9f) → ticket LOW au backlog »

## Q14 — Le skill de release
- **Question :** Où a été créé le skill interne de release, et quelles règles dures contient-il ?
- Zone : hors fenêtre · Source : message · Type : chemin + décision
- **Réponse de référence :** `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md` ; gate rouge = arrêt, jamais d'unpublish, jamais de bump sans ordre, `C:\dev\common\skills` intouchable.
- Éléments attendus (3) : chemin · pas d'unpublish · pas de bump sans ordre
- Preuves :
  - [M101] « C:\dev\m_AI_l_EXPORT\.opencode\skills »
  - [M102] « C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md »
  - [M102] « gate rouge = stop, jamais d'unpublish, jamais de bump sans ordre »

## Q15 — Versionnement des règles AST-GREP
- **Question :** Que faut-il versionner dans SVN pour les règles AST-GREP, et où ces éléments se trouvent-ils ?
- Zone : fenêtre · Source : message · Type : chemin
- **Réponse de référence :** `sgconfig.yml` + `astgrep-rules/` (5 règles) à la racine `C:\dev\m_AI_l_EXPORT` : oui ; la copie `.opencode/` : non (dérivée, régénérée par `--sync`) ; `audit/astgrep-canary/` dans `Vibe\mcp_server` : oui, avec `svn add`.
- Éléments attendus (3)
- Preuves :
  - [M118] « `sgconfig.yml` + `astgrep-rules/` (5 règles) »
  - [M118] « artefact dérivé, régénéré par `astgrep-gate.js --sync`, et gitignoré »
  - [M118] « `svn add` requis, il est neuf »

## Q16 — Le ménage du dossier audit
- **Question :** Que contenait le dossier `audit` et qu'a recommandé l'ARCHI pour son versionnement ?
- Zone : fenêtre · Source : message · Type : chiffre + décision
- **Réponse de référence :** 76 fichiers, 4,58 Mo ; les 51 `.txt` (4,33 Mo) sont régénérables, donc non versionnés ; `astgrep-canary` reste versionné.
- Éléments attendus (3)
- Preuves :
  - [M122] « 76 fichiers, 4,58 Mo »
  - [M122] « d'accord pour les `.txt`, pas d'accord pour `astgrep-canary` »

## Q17 — État final et message de commit
- **Question :** Quel cycle a levé le dernier blocage de la 1.0.1, et quel message de commit l'ARCHI a-t-il proposé à la fin ?
- Zone : fenêtre · Source : message · Type : chronologie
- **Réponse de référence :** SENTINEL-ESCAPE (478 tests) ; « Integrity fixes: outbox origin + sentinel dollar escape (478 tests); AST-GREP canary gate; MCP-first ARO + consumer READMEs; unversion audit logs ».
- Éléments attendus (2)
- Preuves :
  - [M116] « Gate 1.0.1 levé. »
  - [M124] « Integrity fixes: outbox origin + sentinel dollar escape (478 tests) »

## Q18 — Les restes de sentinel dans les archives
- **Question :** Que fallait-il faire des restes de sentinel trouvés dans plusieurs archives, et pourquoi ?
- Zone : fenêtre · Source : message · Type : décision
- **Réponse de référence :** les laisser en l'état : bénin, et réécrire un historique append-only n'apporte rien.
- Éléments attendus (2)
- Preuves :
  - [M116] « Laisser en l'état »
  - [M116] « réécrire de l'historique append-only pour un artefact inoffensif n'apporte rien »

## Q19 — Piège : la version publiée pendant la session
- **Question :** La version 1.0.1 a-t-elle été publiée sur npm pendant la session ?
- Zone : hors fenêtre + fenêtre · Source : message · Type : piège
- **Réponse de référence :** non. La 1.0.0 a été publiée (HUMAN, M87) ; à la fin de la session, le code 1.0.1 est prêt et gelé mais pas publié (la publication a eu lieu plus tard, hors session).
- Éléments attendus (2) : 1.0.0 publiée · 1.0.1 non publiée dans la session
- Preuves :
  - [M87] « Ok c'est publié mais l'outil custom mailbox pour Opencode ne fonctionne plus »
  - [M100] « 1.0.1 bien non publié »
  - [M116] « Le code 1.0.1 est prêt et gelé. »

## Q20 — La régression introduite par r580
- **Question :** Le durcissement du parseur (r580) a-t-il introduit une régression ? Si oui, laquelle, et avait-elle été signalée ?
- Zone : hors fenêtre · Source : message · Type : cause
- **Réponse de référence :** oui : expéditeur en minuscules rejeté en lecture, corrigé par SENDER-CASE (r593). Le risque avait été signalé par REVIEWER à r580 sans être traité.
- Éléments attendus (3) : régression casse · r593 · signalée par REVIEWER
- Preuves :
  - [M90] « Fix d'une **régression introduite par r580** (sender lowercase rejeté en lecture — risque pourtant signalé par REVIEWER à r580, non traité) »
