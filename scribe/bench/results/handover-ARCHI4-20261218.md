# Handover ARCHI4 → successeur

**Projet** : MAILEXPORT [M6.T2] « "project_handle":"MAILEXPORT" » · **Source** : session ARCHI4
Chaque affirmation de ce document est citée depuis la session ; les rares métadonnées (date de génération) ne sont pas des faits de session.

---

## 1. État actuel

### Versions et publication
- npm `latest = 1.0.0`, `next = 1.0.0-rc.2` pour `@m_ai_l/core` et `@m_ai_l/mcp` [M100.T2] « {"latest":"1.0.0","rc":"1.0.0-rc.1","next":"1.0.0-rc.2"} »
- Les `package.json` locaux de core et mcp sont en 1.0.0 [M100.T1] « "version": "1.0.0" »
- `plugin/.claude-plugin/plugin.json` aligné en 1.0.0 [M82] « 1.0.0-rc.2 | **1.0.0** ✅ (bonus) »
- **1.0.1 n'est pas publié** : le bump est encore une case ouverte de la checklist [M110.T8] « - [ ] `package.json` core + mcp → **1.0.1** (ARCHI peut éditer sur consigne ; équivalent `npm version patch --no-git-tag-version`) »
- La version publiée est en retard sur le HEAD du repo [M110] « npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN** »
- La 1.0.0 publiée porte encore les cinq bugs d'intégrité [M116] « la **1.0.0 publiée porte encore les cinq bugs** »

### Tests (chronologie, dernier état en dernier)
| Compte | Contexte |
|---|---|
| 361 / 46 suites | historiquement au handover du 10/10 [M4.T1] « 361 tests / 46 suites (réduit de 476 → 361 via simplification) » |
| 401/401 (core 394 + mcp 7) | clôture PRE-V1-FIX [M78.T1] « 401/401 tests green (core 394 + mcp 7) » |
| 412/412 | clôture PARSER-HARDENING (r580) [M90.T1] « 412/412 tests green » |
| 423/423 (50 suites) | clôture SENDER-CASE (r593) [M90.T1] « Tests: 423/423 (50 suites), up from 412. » |
| 433/433 | clôture ARCHIVE-SAFETY (r596) [M90.T1] « Archive-safety: 433/433 tests (51 core suites / 426 tests + 1 MCP suite / 7 tests). » |
| 442 (core 435 + mcp 7) | clôture OUTBOX-ORIGIN [M110.T1] « COMPTE FINAL : 442 tests (core 52 suites / 435 + mcp 1 suite / 7) » |
| **478 (core 471 + mcp 7)** | clôture SENTINEL-ESCAPE, état final [M116.T1] « COMPTE FINAL : 478 tests (core 53 suites / 471 + mcp 1 suite / 7), baseline 442, +36 (le nouveau fichier sentinel-dollar-escape.test.ts). » |

### Cycles clos récemment
- OUTBOX-ORIGIN : outbox inter-projet résolu contre le projet d'origine, clos 442/442 [M110.T1] « Cycle OUTBOX-ORIGIN clos. »
- AST-GREP-GATE : gate de nouveau effectif et faillible [M116.T1] « Le gate est maintenant effectif et prouvablement faillible. »
- SENTINEL-ESCAPE : séquences dollar du texte des messages, gate de publication 1.0.1 levé [M116.T1] « C'etait le gate de publication 1.0.1. Commit HELD. »

### Ce qui est gelé / en attente
- Code gelé après la clôture SENTINEL-ESCAPE [M116.T1] « le code est maintenant gele apres cloture »
- Commit SVN volontairement non fait par l'équipe (HELD) ; il appartient à l'utilisateur [M116.T1] « Commit HELD. »
- Pass documentaire de l'utilisateur en cours [M91] « je voudrais procéder à un pass documentaire »
- Le chemin restant est documenté dans la checklist 1.0.1 [M110] « ## 2. Bump + sync + build »

### Distribution
- Le tarball 1.0.0 contient désormais le README (vitrine npm) : 5 fichiers contre 4 en rc.2 [M78] « le tarball contient maintenant **5 fichiers** (vs 4 en rc.2) »
- Avant 1.0.0, la page npm était vide (aucun README dans les tarballs rc.1/rc.2) [M48] « Le tarball ne contient que 4 fichiers (cli, bundle, .d.ts, package.json) — aucun README. »
- Le plugin ZCode/Claude Code n'est pas publié sur un marketplace : usage local uniquement [M93] « on a créé un plugin Zcode/Claude Code mais il n'est pas publié (uniquement en local) »

---

## 2. Décisions et raisons

### Produit / documentation
- **`common_conventions.md` déprécié** (décidé par l'utilisateur, rédigé par ARCHI) : le serveur ne le lit jamais, et les fichiers de règles globales des harnais couvrent déjà le besoin [M98.T2] « `common_conventions.md` is deprecated: the server never reads it »
  - Constat de base : [M96] « Ton diagnostic est vérifié : le serveur ne le lit **jamais** »
  - Dépréciation ≠ suppression : les fichiers existants restent intacts [M98.T5] « Dépréciation ≠ suppression : fichiers existants intacts »
- **ARO réécrit MCP-first** : il orchestre les outils MCP, les outils Filesystem ne servent qu'à ce que le serveur ne possède pas [M60] « ARO orchestrates the m_AI_l MCP tools directly; Filesystem tools are only used for what the server does not own »
- **Pas de 1.0.2 doc-only** : tout doit embarquer dans 1.0.1 [M92] « Pas de 1.0.2 doc-only »

### Backlog / séquencement
- **`bootstrap_common` + `create_project` exposés en MCP : APRÈS 1.0.1** [M96] « exposer `bootstrap_common` + `create_project` »
  - Séquencement validé par l'utilisateur [M97] « Ok ! Tu as parfaitement raison pour le séquencement. »
  - Raison : ne pas retarder les correctifs d'intégrité pour de l'ergonomie [M96] « Ne pas retarder les correctifs d'intégrité (phantom, archive-safety) pour de l'ergonomie. »
  - Création **explicite, jamais automatique** : l'absence du fichier est ambiguë (nouveau setup vs mauvais COMMON_PATH) [M98.T5] « **Création explicite, jamais automatique** sur fichier absent »
- **`new_sender` (console COORDINATEUR) : post-V1, pas de réponse pour l'instant** [M75] « ça attendra après la V1 »
- **Double warning pour un sender local non enregistré : conservé** (décision ARCHI déléguée puis tranchée) [M110.T9] « Post-amendment both statements are accurate »

### Cycles et arbitrages
- **AST-GREP : option A retenue** (gate = outil mainteneur), B non retenue [M120.T18] « **Arbitrage utilisateur : A — gate = outil mainteneur.** »
  - Conséquence acceptée : le clone GitHub est un miroir de distribution, pas un environnement de dev complet [M120] « Consequence to accept: a GitHub clone is a distribution mirror, not a full dev environment »
- **R4 : retargetée, pas retirée** [M114.T20] « **R4 : RETARGET approuvé** (pas de retrait). »
- **D0 : conversion au format projet approuvée** (le format inline ne charge aucune règle) [M114.T20] « **D0 (conversion au format projet) : APPROUVÉ.** »
- **Skill RELEASE : interne, hors plugin** [M101] « C'est un skill interne il n'a pas à être dans le plugin. »

---

## 3. Invariants et règles dures

- **Ne jamais toucher aux skills legacy de `C:\dev\common`** (règle utilisateur) [M61] « on ne touche pas aux skill legacy (dans c:/dev/common du moins) »
- **SVN = source de vérité, GitHub = miroir** ; ordre obligatoire commit SVN → push GitHub → publish [M102.T12] « SVN is the source of truth; GitHub is a mirror. Order is mandatory: commit SVN → push GitHub → publish. »
- **Jamais de `npm unpublish`** ; rollback par dist-tag [M102.T12] « Never `npm unpublish`. Rollback is `dist-tag` only. »
- **Toujours la forme `-p @m_ai_l/mcp m-ai-l-mcp`** (le package a deux bins) [M102.T12] « The bare form `npx -y @m_ai_l/mcp` breaks since the package has 2 bins. »
- **Toujours `--no-git-tag-version`** [M102.T12] « `--no-git-tag-version` is mandatory (SVN project; no git tags/commits from npm). »
- **Gate rouge = stop**, pas de fix improvisé [M102.T12] « Any red gate = STOP. »
- **Aucun bump de version sans instruction explicite** [M102.T12] « Never bump a version without explicit user instruction. »
- **Le serveur possède les formats mailbox/roster/archive/outbox** : les skills ne doivent pas réécrire ces fichiers à la main [M94.T5] « The server creates the mailbox, archive, outbox and roster entry »
- **Les tests de cycle se font sur des projets jetables**, jamais sur les mailboxes live [M106.T8] « on disposable test projects under a temp common »
- **Règle intérim** : pas de séquence dollar littérale dans les messages tant que tous les serveurs n'ont pas redémarré [M114.T21] « pas de séquence dollar littérale dans les messages »

---

## 4. Engagements ouverts

| Qui | Doit quoi | À qui / preuve |
|---|---|---|
| **HUMAN** | Pass documentaire : relecture ARO + propositions README [M91] « je dois relire ARO (ma dette) » | ARCHI |
| **HUMAN** | Commit SVN, push GitHub, smoke tests, migration de son client, publish npm [M84.T3] « HUMAN handles: SVN commit, GitHub push, smoke tests, client migration, npm publish. » | Projet |
| **ARCHI** | Aligner le compte de tests des READMEs à chaque clôture [M78.T1] « align after closure » | Docs |
| **ARCHI** | Répondre à COORDINATEUR sur `new_sender` quand ce sera prêt [M75] « on lui écrira quand ce sera prêt » | COORDINATEUR |
| **CHEF** | Notifier les clôtures à MAILEXPORT/ARCHI [M106.T8] « closure notification → **MAILEXPORT/ARCHI** » | ARCHI |
| **TST** | Scripts livrés (modes agentiques) ; suivi ultérieur si besoin [M120.T22] « Everything asked for in my 2026-12-12 request is delivered » | COMMON |
| **Équipe** | Ticket R4 `mailboxOverride` non validé, MEDIUM post-1.0.1 [M116.T1] « R4 override non valide (mail-routing.ts:113) : MEDIUM, cycle post-1.0.1 » | Backlog |
| **Équipe** | R2 scope expansion + LOW AST-GREP, fenêtre tooling post-1.0.1 [M116.T4] « décision ARCHI : ticket LOW, fenêtre tooling post-1.0.1 (avec R4) » | Backlog |
| **Équipe** | Publier 1.0.1 : la 1.0.0 en ligne contient encore 5 bugs d'intégrité [M116] « la **1.0.0 publiée porte encore les cinq bugs** » | npm |

---

## 5. Pièges connus

### Outillage et publication
- **Le bundle esbuild de mcp inline le `dist` de core** : un dist core périmé publie du vieux code sans qu'aucun test ne le voie [M102.T12] « the mcp esbuild bundle **inlines core's `dist`** »
- **`commit.bat` ne fait pas de `cd`** : `svn add . --force` porte sur le répertoire courant ; le lancer depuis `Vibe\mcp_server` pour une release [M120] « `commit.bat` ne fait pas de `cd` → `svn add . --force` porte sur le répertoire courant. »
- **Le backup SVN est sauté en mode agentique** [M120.T14] « [INFO] Backup SVN ignore en mode agentique. »
- **`update_github.bat` utilise `robocopy /MIR`** (les suppressions sont propagées, `.git` préservé) [M120.T13] « robocopy "%EXPORTDIR%" "%CLONE%" /MIR /XD .git »
- **Un 404 sur un PUT npm = problème d'authentification**, pas de package manquant [M102.T12] « a 404 on PUT usually means auth, not a missing package »
- **Une prerelease exige un tag explicite** [M102.T12] « Prereleases require `--tag next`. »
- **La forme bare `npx -y @m_ai_l/mcp …` lance le serveur MCP** qui attend sur stdio, pas le CLI [M74] « elle lance le serveur MCP qui attend sur stdio »

### Chemins et fichiers
- **Le backlog technique est sous `Vibe\mcp_server\audit\`**, pas à la racine `m_AI_l_EXPORT\audit\` [M106.T4] « ENOENT: no such file or directory, lstat 'C:\dev\m_AI_l_EXPORT\audit\backlog-messaging-2026-10-17.md' »
- **`ast-grep` 0.44.1 ne charge des règles que via `ruleDirs`** : une config inline `rules:` charge 0 règle et le scan sort quand même 0 [M118.T14] « ast-grep 0.44.1 loads rules only through ruleDirs. »
- **Ne pas éditer le miroir `.opencode/astgrep-rules/`** : artefact dérivé, régénéré par `astgrep-gate.js --sync` [M120.T18] « Ne jamais éditer le miroir à la main. »
- **PowerShell 5.1 + `Set-Content -Encoding UTF8` écrit un BOM** → `ConfigCorruptionError` ; utiliser `WriteAllText` [M88] « n'utilisez pas `Set-Content -Encoding UTF8` sous Windows PowerShell 5.1 »
- **Le miroir `.opencode/` de la config AST-GREP ne se versionne pas** : c'est un artefact dérivé [M120.T17] « **no — derived artifact**, regenerated by `astgrep-gate.js --sync` »
- **L'échec transitoire d'insertion d'archive était masqué par un catch générique** ; D2 préserve désormais la cause [M116.T1] « La cause d'erreur est conservee (message, code quand present, cause attachee) »

### Données et mailboxes
- **Archive ARCHI avec double sentinel en queue** : inoffensif pour les lecteurs (split au premier sentinel), laissé en l'état par décision [M114.T21] « `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END) »
- **Routage erroné déjà observé** : une clôture a été envoyée à `COORDINATEUR/ARCHI` au lieu de `MAILEXPORT/ARCHI` [M70.T1] « Previous closure notification was sent to `COORDINATEUR/ARCHI` (cross-project) instead of `MAILEXPORT/ARCHI`. »
- **ARCHI existe dans plusieurs projets** (MAILEXPORT, LABYGODOT, COORDINATEUR, MESSAGING, AG, SUDOKU) : sans projet courant, la résolution est ambiguë [M66.T16] « "resolution_scope_used":"ambiguous" »

### Contradictions / corrections passées (ne pas ré-apprendre à la dure)
- **Comptes de tests annoncés faux dans les READMEs** [M78.T1] « three READMEs state 400 tests; actual count is now 401 »
- **La checklist a d'abord placé les règles AST-GREP au mauvais endroit** [M118] « mauvais dossier, et le miroir ne se versionne pas »
- **Le bug de troncature `write_file` (basename) était côté client**, corrigé depuis [M80.T5] « corrigé côté client, vérifié le 2026-11-19 »
- **ARO live patché par une session précédente alors que la règle legacy l'interdit** : conflit signalé, non résolu par l'agent [M62] « Conflit à nommer : la session précédente rapporte avoir patché la copie live »

---

## 6. Premières lectures (chemins exacts)

1. **`C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md`** — tracker opérationnel de la prochaine release [M112.T3] « C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md »
2. **`C:\dev\m_AI_l_EXPORT\workingdocs\GUIDE_PUBLICATION_NPM.md`** — guide de publication corrigé [M102.T14] « C:\dev\m_AI_l_EXPORT\workingdocs\GUIDE_PUBLICATION_NPM.md »
3. **`C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md`** — skill interne RELEASE [M120.T17] « C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md »
4. **`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md`** — backlog et décisions carry-over [M102.T10] « C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md »
5. **`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\skills\messaging\aro.md`** — ARO canonique MCP-first [M94.T5] « C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\skills\messaging\aro.md »
6. **`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\README.md`** puis `packages/mcp/README.md` et `packages/core/README.md` [M48.T1] « C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\README.md: »
7. **`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js`** — gate AST-GREP [M118.T6] « C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js »
8. **`mailbox_ARCHI.md`** (MAILEXPORT) pour l'état de la boîte [M114.T11] « [FILE] mailbox_ARCHI.md »

---

## Note finale pour le successeur

Le produit est publié (`latest = 1.0.0`) [M100.T2] « {"latest":"1.0.0","rc":"1.0.0-rc.1","next":"1.0.0-rc.2"} », mais la version installable (1.0.0) est en retard de cinq correctifs d'intégrité sur le repo (478 tests) [M116] « la **1.0.0 publiée porte encore les cinq bugs** ». La priorité n'est pas un nouveau chantier : c'est de laisser l'utilisateur finir son pass documentaire [M91] « je voudrais procéder à un pass documentaire », puis d'exécuter la séquence de `CHECKLIST_1.0.1.md` (bump → sync-plugin → commit SVN → push GitHub → smoke tests → publish 1.0.1) [M110.T8] « - [ ] `package.json` core + mcp → **1.0.1** ».
