# Réponses RECALL — corpus ARCHI4

## Q01
Le compte de tests monte en continu, chaque palier correspond à un cycle ou une révision :
- 361 / 46 suites (baseline du handover) [M4.T1] « 361 tests / 46 suites (réduit de 476 → 361 via simplification) »
- 367 (cycle Activity Log, r525→r527) [M18.T2] « 367/367 green, 48/48 suites »
- 374 (cycle parsing bug, r528) [M24.T1] « 374/374 tests, 48/48 suites »
- 380 (r529, sender_project ajouté à l'activity log) [M60.T6] « 48 suites / 380 tests green »
- 401 (clôture PRE-V1-FIX, dernière modification avant la 1.0.0) [M78.T1] « 401/401 green »
- 412 (r580, PARSER-HARDENING) [M90.T1] « 412/412 tests green »
- 423 (r593, SENDER-CASE) [M90.T1] « Tests: 423/423 (50 suites), up from 412. »
- 429 (r594, SENDER-KEY) [M90.T1] « r594: 429/429 tests. »
- 433 (r596, ARCHIVE-SAFETY) [M90.T1] « Archive-safety: 433/433 tests (51 core suites / 426 tests + 1 MCP suite / 7 tests). »
- 442 (OUTBOX-ORIGIN) [M110.T1] « COMPTE FINAL : 442 tests (core 52 suites / 435 + mcp 1 suite / 7) »
- 478 (SENTINEL-ESCAPE) [M116.T1] « COMPTE FINAL : 478 tests (core 53 suites / 471 + mcp 1 suite / 7) »

## Q02
Écrit dans `[COMMON_PATH]/activity.log` (sous COMMON_ROOT) [M10.T1] « **D2**: Log location: `path.join(COMMON_ROOT, "activity.log")` (cross-project by nature) ». Non exposé via MCP, outil CLI only [M10.T1] « **D3**: Isolation: CLI-only tool for console consumption, NOT exposed via MCP ». Rétention 30 jours [M10.T1] « **D4**: Retention: 30 days (align with prune `retention_days`) ». Il ne journalise que les envois [M10.T1] « **D7**: Scope: sends only (not reads/edits/cancels/archives) ».

## Q03
Le brief imposait D3 (lecteur CLI-only) mais ses steps EXEC ne couvraient que l'écriture (append + retention) : [M10] « Le brief dit "CLI-only tool for console consumption" mais ne fournit jamais les instructions pour créer cet outil. » Déclencheur : la console attend `coord.coord_get_activity_feed({ since, limit })` [M11] « Le développement est fini mais la console attend : coord.coord_get_activity_feed({ since, limit }) donc oui il faut un addendum ». Caractéristiques du lecteur (D8-D14) :
- Emplacement [M12.T13] « **D8**: Reader location: `packages/mcp/cli/activity-feed.js` (new directory, per DO-NOT-TOUCH scope) »
- Arguments et limites [M12.T13] « **D10**: CLI args: `--since <ISO8601>` (optional, defaults to all entries), `--limit <n>` (optional, defaults to 50, max 500) »
- Tri [M12.T13] « **D13**: Sorting: newest-first (console live feed shows recent activity on top) »

## Q04
Deux erreurs de publication (plus une erreur de répertoire en amont) :
1. Prerelease sans tag : [M37] « npm error You must specify a tag using --tag when publishing a prerelease version. » → publication avec le tag `next` : [M38] « npm publish --access public --tag next ».
2. 404 sur le PUT : [M39] « npm error 404 Not Found - PUT https://registry.npmjs.org/@m_ai_l%2fcore - Not found » → problème d'authentification, résolu par login : [M41] « Oui avec le login ça a marché. ».
3. En amont, mauvaise arborescence : [M33] « npm error path C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\packages\package.json » → se placer dans `packages\mcp` [M34] « L'erreur indique que vous êtes dans le mauvais répertoire ».

## Q05
Signalé par HUMAN : [M43] « Oui il y a un bug avec les permissions pour tes outils et seule la première permission que tu demandes par réponse semble fonctionner. » Parade adoptée : limiter les appels d'outils par réponse [M44] « Je limiterai les appels à outils dans les réponses futures pour éviter ce bug de permissions. » (appliquée ensuite [M50] « un appel d'outil par réponse à cause du bug de permissions »). La théorie a ensuite été invalidée : [M54] « la théorie « une seule permission par réponse » est morte aussi ».

## Q06
Transmis par l'ARCHI à CHEF : [M22.T1] « Bug parsing message - investigation requise ». Traité par CHEF dans un cycle clos [M24.T1] « Cycle [PARSING-BUG → D3 → PHANTOM-GUARD] — CLOS », avec [M24.T1] « 374/374 tests, 48/48 suites ». Oui, il y a eu une suite : la classe phantom est revenue (mailbox AG corrompue d'AGENT1), traitée en r580 [M90.T1] « [PARSER-HARDENING] Cycle closed — r580 committed, APPROVED WITH NOTES » ; r580 a lui-même introduit une régression corrigée en r593 [M90.T1] « Regression introduced by r580 (PARSER-HARDENING, N1). »

## Q07
Consigné dans `audit/backlog-messaging-2026-10-17.md` [M8.T5] « Successfully wrote to C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md », avec les 6 besoins [M8] « Les 6 besoins identifiés (aperçu non destructif, remplacement explicite, multi-destinataire, références structurées, envois idempotents, accusés distincts) ».

## Q08
Version historique sous `C:\dev\common\skills` [M51] « la version historique d'aro est C:\dev\common\skills mais il faut le déplacer avec les autres skills du projet (cf C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\plugin\) ». Destination retenue : le canonique `skills/messaging/` du repo [M52] « Donc « déplacer aro » = le mettre dans `skills/messaging/`, étendre le mapping du script, laisser le sync générer le plugin. » Règle HUMAN sur le legacy : [M61] « on ne touche pas aux skill legacy (dans c:/dev/common du moins) ».

## Q09
Non : r566 rejeté, puis r567 approuvé [M70.T1] « **Revision**: r567 (follow-up to r566 REJECTED) » et [M70.T1] « **Verdict**: **APPROVED WITH NOTES** (REVIEWER re-review on r567) ». L'ARCHI a appris la clôture après avoir signalé une erreur de routage [M65] « COMMON_PATH  a été fait mais CHEF n'a pas notifié le bon ARCHI » ; la notification était partie au mauvais ARCHI [M70.T1] « Previous closure notification was sent to `COORDINATEUR/ARCHI` (cross-project) instead of `MAILEXPORT/ARCHI`. This message corrects that. » Il avait relancé CHEF à ce sujet [M68] « Oui, c'était le plus court chemin. »

## Q10
Après la publication 1.0.0 : [M87] « l'outil custom mailbox pour Opencode ne fonctionne plus (COMMON_PATH not configured) ». Cause : [M88] « le fallback `C:\dev\common` a disparu en r567, et votre outil Opencode tourne maintenant sur le core 1.0.0 sans configuration. » Correction recommandée : écrire une seule fois le home config (lu sans restart) [M88] « **La façon la plus propre : écrire le home config une seule fois.** »

## Q11
Oui pour la capacité, mais de façon explicite, jamais automatique [M96] « ## 1. Création de `projects_config.md` par le serveur : oui, mais **explicite, pas automatique** ». Raison : [M96] « l'absence du fichier est ambiguë — *nouveau setup* ou *mauvais COMMON_PATH* (env var fautive, typo). Une création automatique sur n'importe quel appel matérialiserait silencieusement une config vide au mauvais endroit ». Recommandation : [M96] « D'où : outil MCP dédié (`bootstrap_common`), appelé par ARO après confirmation, jamais en réaction implicite à une lecture. »

## Q12
Cause : l'outbox de l'expéditeur était résolu contre le projet du destinataire [M104] « `project`/`roster` viennent de `getProject(projectHandle)` = le projet du **destinataire**. L'outbox de l'expéditeur est donc résolu contre le mauvais roster à chaque envoi inter-projet. » Symptôme récurrent [M103] « Oui c'est récurrent sur l'envoi de messages inter-projet ». Corrigé dans le cycle OUTBOX-ORIGIN [M110.T1] « [OUTBOX-ORIGIN] Cycle clos - REVIEWER APPROVED WITH NOTES (PASS) - 442 tests - commit HELD », avec [M110.T1] « write-mail.ts : outbox resolu contre le projet d'ORIGINE. »

## Q13
CHEF a laissé à l'ARCHI la fusion éventuelle du double warning d'un sender local non enregistré [M110.T1] « Le fusionner coute une ligne plus les tests 7 et 9f, a vous de voir. » Décision de l'ARCHI : garder les deux [M110.T9] « **Double warning for an unregistered LOCAL sender** (your "à vous de voir"): **KEEP both** » Raison : [M110.T9] « Post-amendment both statements are accurate, and the pre-send warning no longer claims anything about outbox fate ». La fusion cosmétique reste un ticket LOW.

## Q14
Créé dans le dossier des skills internes d'OpenCode [M102] « **1. Skill interne** : `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md` ». Règles dures (relues dans le fichier) [M120.T12] :
- « Operate the release chain only: no code changes, no feature work, no doc rewrites. »
- « Never bump a version without explicit user instruction. »
- « Any red gate = STOP. Report the exact error; do not improvise a fix. »
- « Never `npm unpublish`. Rollback is `dist-tag` only. »
- « SVN is the source of truth; GitHub is a mirror. Order is mandatory: commit SVN → push GitHub → publish. »

## Q15
Décision A (« gate = outil mainteneur ») :
- Canonique à versionner : `sgconfig.yml` + `astgrep-rules/` (5 règles), à la racine `C:\dev\m_AI_l_EXPORT` [M120] « | Canonique `sgconfig.yml` + `astgrep-rules/` | racine `m_AI_l_EXPORT` | **oui**, add ciblé, **hors** commit de release ».
- Gate + fixtures : dans `Vibe\mcp_server\audit\astgrep-canary\` [M120] « | Gate + `fixtures/` + `.ignore` | `Vibe\mcp_server\audit\astgrep-canary\` | **oui**, dans le commit de release | ».
- Miroir `.opencode/` : à ne pas versionner [M120] « | Miroir `.opencode/astgrep-rules/` | racine `.opencode\` | **non** » (artefact dérivé régénéré par `--sync`).

## Q16
Le dossier `audit` contient 76 fichiers pour 4,58 Mo [M122.T1] « Total: 76 files, 1 directories » et [M122.T1] « Combined size: 4.58 MB ». Recommandation de l'ARCHI : [M122] « **d'accord pour les `.txt`, pas d'accord pour `astgrep-canary`** », en distinguant trois natures :
- Les 51 `.txt` : non versionner, [M122] « sortie machine **régénérable** (`pnpm test` & co), périmée dès que le code bouge ».
- Les 24 `.md` : versionner, [M122] « **mémoire du projet** : décisions, verdicts, rationale. Non régénérable ».
- `astgrep-canary/` : versionner, [M122] « Ce n'est pas un artefact de diagnostic : c'est l'outil qui **prouve que les règles AST-GREP fonctionnent** ».
HUMAN a ensuite posé les ignores et dé-versionné les `.txt` [M123] « ok j'ai posé les ignore, retiré de svn les .txt déjà versionné et lancé le commit ».

## Q17
Le dernier blocage de la 1.0.1 était le cycle SENTINEL-ESCAPE [M116.T1] « C'etait le gate de publication 1.0.1. » (AST-GREP-GATE avait été clos en parallèle [M116.T1] « AST-GREP-GATE est clos separement (mail precedent). »). Message de commit proposé à la fin [M124] « Integrity fixes: outbox origin + sentinel dollar escape (478 tests); AST-GREP canary gate; MCP-first ARO + consumer READMEs; unversion audit logs », avec la mise en garde [M124] « **Ne pas l'appeler « Release 1.0.1 »** » (manifests encore à 1.0.0).

## Q18
Les laisser en l'état : [M116] « **Laisser en l'état** » et [M116] « réécrire de l'historique append-only pour un artefact inoffensif n'apporte rien ». Pourquoi : c'est bénin et rien n'est caché [M116.T1] « Les lecteurs coupent au premier sentinel : ces queues sont ignorees et ne cachent rien. », et les archives sont append-only [M116.T1] « Archives en append-only : aucune remediation possible sans reecrire l'historique. »

## Q19
Non. Le registry indique encore 1.0.0 en `latest` [M100.T2] « {"latest":"1.0.0","rc":"1.0.0-rc.1","next":"1.0.0-rc.2"} », et la publication 1.0.1 reste une case non cochée de la checklist [M120.T2] « - [ ] `npm publish --access public` ×2 ». La fin de session porte sur le commit, pas sur une publication [M124] « Suggestion — en une ligne, compatible `commit.bat "<message>" /Y` : ».

## Q20
Oui. Régression : le sender en minuscules n'était plus reconnu en lecture [M90.T1] « Regression introduced by r580 (PARSER-HARDENING, N1). » Elle avait été signalée : [M90.T1] « REVIEWER had flagged this risk in its r580 review and it was not acted on. » Corrigée en r593 [M90.T1] « fix: accept case-insensitive sender on read, uppercase qualified sender on send ». Leçon process consignée [M90] « risque signalé en review = ticket immédiat, pas une note en passant ».
