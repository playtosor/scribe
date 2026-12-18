# Inventaire — manipulation du contexte d'une session OpenCode

Date de l'étude : 2026-12-17
Périmètre : OpenCode **v2.6.0** (build Rune stable, serveur local, `opencode-cli.exe`).
Statuts utilisés : **[V]** vérifié en direct · **[O]** documenté (OpenAPI local ou doc en ligne) mais non exécuté · **[?]** à confirmer par spike.

---

## 0. Environnement observé

- Serveur local joignable sur `127.0.0.1:28894` ; `GET /api/info` → `version: 2.6.0`.
- OpenAPI : **175 chemins** (templates) = **217 opérations** (méthodes), en local comme sur `opencode.ai/docs/openapi.json` — les deux ensembles sont identiques (mêmes chemins, mêmes méthodes) lors de la re-vérification du §9 ; les 217 ne sont donc pas une version en ligne « plus large ».
- Base locale `~/.local/share/opencode/opencode.db` (SQLite WAL), lue en lecture seule :
  - tables V2 : `session_v2` (2 033 lignes), `session_message` (83 711), `session_part` (14 165) ;
  - tables legacy encore présentes : `session` (1 834), `message` (70 205), `part` (282 597).
- Plugin : `@opencode-ai/plugin@1.19.5` installé dans `~/.config/opencode/node_modules` (npm : 1.19.6). Ses types V2 sont **partiels** (voir §4).

---

## 1. Modèle de données du contexte [V]

### 1.1 Types de messages en base

`session_message.type` : `assistant`, `user`, `system`, `idle`, `synthetic`, `model-switched`, `agent-switched`, `compaction`.

### 1.2 Structure d'un message assistant

```jsonc
{
  "type": "assistant", "id": "msg_...", "time": {"created": 0, "completed": 0},
  "agent": "...", "model": {"providerID": "...", "id": "...", "variant": "..."},
  "content": [
    {"type": "reasoning", "text": "...", "time": {}},
    {"type": "text", "text": "..."},
    {"type": "tool", "id": "call_...", "name": "read",
     "time": {"created": 0, "completed": 0},
     "state": {
       "status": "completed",             // streaming | running | completed | error
       "input": { "...": "..." },
       "content": [ {"type": "text", "text": "..."} ],   // résultat d'outil
       "metadata": { "...": "..." }
     }}
  ]
}
```

- **Un appel d'outil et son résultat sont un seul et même part** (`type:"tool"`, `id` = call id) ; il n'existe pas de part « résultat » séparé.
- `state.content` est un tableau de `Tool.Content` (`text` ou fichier) avec `minItems: 1` [O] — un tableau vide est refusé à l'import [V].
- Schémas associés : `Session.Message.Assistant.Tool` (`type,id,name,executed,native,state,time`), `Session.Message.ToolState.Completed` (`status,input,content,metadata`), `Session.Message.ToolState.Error` (`status,input,error,content?,metadata?`).

### 1.3 Message de compaction

`{"type":"compaction","status":"completed","reason":"auto|manual","summary":"...", "model":..., "tokens":..., "metadata":{...}}`
Un export réel montrait `metadata.recent` = texte des messages récents conservés autour du résumé.

### 1.4 Définition du « contexte actif »

- `GET /api/session/{id}/context` renvoie **les messages à partir de la dernière compaction** (le message `compaction` inclus).
- Vérifié sur une session compactée : 10 messages en base (seq 0..9) → `/context` renvoie 3 messages (compaction seq 7, synthetic seq 8, assistant seq 9) ; `GET /api/session/{id}/message` renvoie les 10 messages (le transcript stocké complet).
- Conséquence : la compaction **ne supprime rien** ; les messages antérieurs restent stockés et exportables.

### 1.5 Pas de masquage natif par message

Recherche dans les schémas de l'OpenAPI local (`hidden|mask|redact|omit|exclude|placeholder|truncat|compress|summar`) : aucun champ de ce type sur les messages. Les seuls `hidden` concernent `Agent.Info`, `Reference.Info`, les champs de formulaire. Il **n'existe aucun état « caché » natif** sur un message.

---

## 2. Inventaire par besoin

### 2.1 Cloner une session

| Voie | Description | Statut |
|---|---|---|
| A. `POST /api/session/{id}/fork {before?}` | Session enfant avec l'historique ; `before` = message d'arrêt, omis = historique complet. `Session.Info.fork = {sessionID, boundary:{type:"before"\|"through", messageID}}`. | [O] |
| B. `GET /api/experimental/session/{id}/export` | `{info, messages}` = **transcript complet**, compaction et messages pré-compaction inclus. `?sanitize=true` pour caviarder. | [V] |
| B. `POST /api/experimental/session/import {info, messages, location?}` | Crée une session depuis un export (même édité). Retourne `Session.Info`. | [V] |

Contraintes constatées sur l'import [V] (test de round-trip export → édition → import → export → suppression, fait dans un dossier temporaire) :
- **IDs de messages** : réutiliser les IDs d'origine → `409 ConflictError` (« Session messages already exist: … »). Il faut régénérer des IDs `msg_…`. Format imposé : `^msg_` pour les messages, `^ses` pour la session (sinon `400`).
- **`projectID` non conservé** : recalculé d'après `location` ; un nouveau projet est créé pour un dossier hors projet (une ligne `project` subsiste pour le dossier temporaire de test).
- `title`, `agent`, `model`, `time` conservés ; `parentID` supporté si le parent existe déjà (importer parent avant enfants) [O].
- Éditions acceptées au round-trip : texte utilisateur modifié, message retiré, `state.content` d'un outil remplacé par un placeholder texte, part `tool` entier retiré (17 parts d'outil → 16). Refusé : `state.content: []` → `400` (« Missing key ... »).
- C'est la **seule voie pour un clone éditable et persistant**.

### 2.2 Cacher / restaurer des messages (équivalent compaction)

Aucune primitive native « cacher un message arbitraire », aucune « dé-compaction », aucun `PATCH/DELETE` de message dans l'API (l'OpenAPI local n'expose que `GET /message`, `GET /message/{id}`).

| Voie | Effet | Persistant | Réversible | Statut |
|---|---|---|---|---|
| `POST /api/session/{id}/compact {id?, delivery?}` | Compaction : résumé par le modèle (ou custom via hook `compaction`, `event.result={summary}`), puis le contexte actif repart du résumé. | oui | non (dans la même session) | [O] |
| `POST /api/session/{id}/revert/stage {messageID, files?}` + `DELETE /api/session/{id}/revert` (clear) ou `POST …/revert/commit` | Frontière réversible sur un **suffixe** de conversation (+ fichiers). `Session.Revert = {messageID, partID?, snapshot?, files?}`. | oui | oui avant commit (clear) | [O] |
| Hook plugin `context` | Réécrit la requête modèle (messages/system/tools/options) sans toucher au stockage → masquage/remplacement réversible via règles en `ctx.storage`. | non (par requête) | oui (retirer la règle) | [O] / [?] |
| Export → édition JSON → import | Masque/supprime des messages ou parts dans un **clone** uniquement. | oui | non | [V] |
| Restaurer le pré-compaction dans la **même** session | Pas de route. Piste : hook `context` si `event.messages` donne accès à l'historique complet. | — | — | [?] |

### 2.3 Cacher / remplacer un résultat d'outil (placeholder)

| Voie | Description | Statut |
|---|---|---|
| Hook `context` | Remplacer `state.content` du part visé par `[{type:"text", text:"…"}]` pour la requête seulement ; placeholder = « résumé + heure » décidé par l'Assistant. | [O] / [?] |
| Hook `tool.execute.after` | Remplacer le résultat au moment de l'exécution (`event.result`). Reste à confirmer si la forme remplacée est celle persistée. | [O] / [?] |
| Import édité | `state.content = [{"type":"text","text":"[RESULT MASKED - 12:34]"}]` conservé dans le clone. | [V] |

Règle de schéma : `content` ≥ 1 item ; conserver `id`, `name`, `state.input`, `state.metadata`, `time` pour ne pas casser le part.

### 2.4 Supprimer un résultat d'outil

- **Import édité** : retirer le part `tool` de `content[]` → accepté (200) et persistant dans le clone [V].
- Côté provider, supprimer le résultat casse l'appariement `tool_use` / `tool_result` (exigé par Anthropic) → **placeholder à privilégier**.
- Hook `context` : retrait du part dans `event.messages` a priori possible [O] / [?].

### 2.5 Supprimer un message

- **Import édité** : retirer le message du tableau → 200, absent du clone [V].
- Aucune voie API en place. Hook `context` : à vérifier [?].

### 2.6 Ajouter du contexte

| Voie | Détail | Statut |
|---|---|---|
| `POST /api/session/{id}/synthetic {text, description?, metadata?, id?, delivery?, resume?}` | Message `synthetic` lu comme un message utilisateur par le modèle ; `description` = étiquette courte en UI ; `metadata` stocké mais invisible au modèle ; `resume:false` = mise en attente sans démarrer l'agent ; `id` = idempotence. | [O] |
| `PUT /api/experimental/session/{id}/instructions/entries/{key} {value}` / `DELETE …/{key}` | Bloc `<context key="…">` dans les instructions ; ajout/retrait annoncés au prochain step boundary. | [O] |
| `POST /api/session/{id}/shell {command, id?}` | Commande shell exécutée dans le dossier de la session. | [O] |
| Hook `compaction` | `event.result = {summary}` → résumé custom persisté sans appel modèle. | [O] / [?] |
| `POST /api/session/{id}/prompt {text,…}` / `POST …/command {name, text}` | Message utilisateur classique / commande slash. | [O] |

### 2.7 Autres manipulations disponibles (API locale)

- Session : `PATCH /api/session/{id} {title?, metadata?, permissions?, archived?}` (archiver/restaurer = `archived:true/false`), `POST …/agent`, `POST …/model`, `POST …/move`, `PUT …/environment`, `POST …/interrupt`, `POST …/background`, `GET …/diff`, `GET …/log`, `POST …/view`, `POST …/generate`, `DELETE /api/session/{id}` (supprime aussi les enfants).
- Inbox en attente (pas l'historique) : `GET …/inbox`, `PATCH …/inbox/{inboxID} {delivery:"steer"|"queue"}`, `DELETE …/inbox/{inboxID}`.
- Formulaires / permissions : `GET/POST …/form`, `…/form/{id}/reply`, `GET/POST …/permission`.
- Lecture / contrôle : `GET /api/experimental/session/{id}/context/raw` (index ordonné wire : system, tools, messages), `GET …/context/usage` (buckets de tokens par catégorie — pratique pour vérifier l'effet d'une manipulation), `GET …/asset`, `POST /api/experimental/session/{id}/wait`, `GET /api/session/active`.
- Événements : `GET /api/event` (dont `session.message.content.updated`, `session.compaction.*`, `session.revert.*`, `session.synthetic`, `session.forked`, `session.tool.*`).
- `Session.Inbox.Delivery` : `"steer"` (délivré avant le prochain appel modèle, même en cours de travail) | `"queue"` (attendre la fin du travail en cours).

---

## 3. Ce que l'API n'expose pas

- `PATCH` / `DELETE` d'un message ou d'une part.
- Statut « caché / masqué » par message.
- Dé-compaction, ou restauration en place de messages pré-compaction.
- Réécriture du stockage d'un message existant.

## 4. Hooks de plugin V2 et surface ctx (runtime 2.6.0)

### 4.1 Surface réelle de `ctx` (relevé par le plugin `bi-directional`, `ctx-dump.json`, 2026-12-11)

Clés : `app, location, options, agent, aisdk, command, credential, event, experimental, generate, model, provider, integration, mcp, permission, plugin, reference, rpc, skill, storage, tool, vcs, websearch, worktree, session, shell`.

`ctx.session` = `{hook, list, create, get, remove, switchAgent, switchModel, prompt, generate, command, compact, synthetic, interrupt, update, move, wait, context, instructions}`.

→ **Absents de `ctx.session`** : `fork`, `revert`, `export/import`, `message.list`, `delete message`. Ces opérations devront passer par le client HTTP/SDK (ou par `ctx.rpc` / un plugin V1) — point à trancher.

Les types installés `@opencode-ai/plugin@1.19.5` n'exposent que : `agent, aisdk, catalog, command, integration, plugin, reference, skill` (pas de `session`, `tool`, `storage`) → soit compléter par un typage local, soit mettre à jour le package.

### 4.2 Hooks session (doc V2)

`prompt`, `fork` (après copie, avant retour), `context` (chaque requête de l'agent), `compaction` (+ `event.result = {summary, native?, metadata?, tokens?}` pour fournir le résumé soi-même), `generate`, `title` (+ `event.result`), `experimental.model.resolve`, `model.request`, `http.request`, `http.response`, `experimental.ws.handshake`, `experimental.ws.send`, `experimental.ws.receive`, `retry`.

Autres hooks : `tool.execute.before`, `tool.execute.after` (remplacer `event.result`), `permission.evaluate`, `shell.create.before`, `push.send`.

Confirmation par chaînes présentes dans le binaire `opencode-cli.exe` v2.6.0 : `experimental.model.resolve`, `model.request`, `http.request`, `http.response`, `experimental.ws.handshake`, `experimental.ws.send`, `experimental.ws.receive`, `execute.before`, `execute.after`, `create.before`, ainsi qu'un message d'erreur « fork hook failed ». Les noms de hooks V1 (`chat.message`, `experimental.chat.system.transform`) ne sont pas présents en clair.

### 4.3 Règles d'ordonnancement utiles

- Les hooks `context` s'exécutent dans l'ordre d'enregistrement ; les modifications n'affectent que l'appel modèle sortant, pas l'historique.
- `event.metadata` (message) est lisible mais pas envoyé au modèle.
- `prompt` : reçoit un brouillon modifiable ; les IDs de session/message sont en lecture seule.
- `SessionBusy` (`409`) : une session en cours d'exécution peut refuser certaines opérations ; appliquer entre deux steps (`delivery:"queue"` côté inbox).

---

## 5. Manipulation directe de la base — non recommandée

Techniquement faisable (`UPDATE session_message.data`, `DELETE` de lignes), mais :
- base en WAL + serveur en cours d'exécution (état en mémoire / caches) ;
- double jeu de tables (legacy `message`/`part` et V2 `session_message`/`session_part`) ;
- JSON non validé, pas d'événements émis → clients et UI désynchronisés ;
- aucune garantie de compatibilité entre versions.
À réserver à un dernier recours, serveur arrêté et sauvegarde faite.

---

## 6. Tableau de synthèse

| Besoin | Mécanisme conseillé | Persistant | Réversible | Statut |
|---|---|---|---|---|
| Cloner (intégral ou jusqu'à un message) | `POST /session/{id}/fork` | oui | — | [O] |
| Cloner et éditer | `export` → JSON → `import` (IDs `msg_` régénérés) | oui | non | [V] |
| Cacher des messages | hook `context` (ou `compact`, ou import) | hooks : non | hooks : oui | [O]/[?] |
| Remplacer un résultat d'outil | hook `context` ou import (placeholder texte) | hooks : non / import : oui | hooks : oui | [V] (import) |
| Supprimer un résultat d'outil | retirer le part `tool` (import) — risqué côté provider | oui (clone) | non | [V] |
| Supprimer un message | le retirer du tableau à l'import | oui (clone) | non | [V] |
| Ajouter du contexte | `synthetic`, `instructions/entries`, hook `compaction` | oui | `DELETE` entries | [O] |

---

## 7. Points ouverts pour le projet ASSISTANT (spikes)

1. Client plugin : comment appeler `fork`, `revert`, `export/import`, `messages` depuis un plugin V2 ? (client HTTP/SDK, `ctx.rpc`, plugin dual V1 ?)
2. Hook `context` : `event.messages` contient-il les `id` de messages/parts ? Les parts `tool` sont-ils modifiables (remplacement de `state.content`) ? La suppression d'un message y est-elle tolérée ?
3. Hook `context` : peut-il lire l'historique complet (pré-compaction) pour une restauration éphémère ?
4. `tool.execute.after` : le résultat remplacé est-il bien celui qui est persisté ?
5. Sémantique exacte de `revert/stage` → `clear` / `commit` sur `/context` et sur les fichiers.
6. Import : comportement des sessions avec `parentID`/`fork`, et des messages `compaction` après édition ; impact provider d'un part `tool` retiré (test réel Anthropic notamment).

---

## 8. Vérifications reproductibles (sans secret)

- `opencode-cli api get /api/info` → version et PID du serveur.
- `opencode-cli api get /openapi.json` → OpenAPI local (175 routes).
- `opencode-cli api get /api/experimental/session/<id>/export` → structure `{info, messages}`.
- `opencode-cli api get /api/session/<id>/context` vs `…/message?limit=100` → comparaison contexte actif / transcript complet.
- Tests d'import réalisés dans `%TEMP%\opencode\clone_test` (sessions `ses_clonetest0003` à `0007`, **supprimées ensuite** ; une ligne de projet pour ce dossier temporaire subsiste, créée par l'import). Les identifiants d'API et le mot de passe de service ne sont pas reportés ici.

---

## 9. Re-vérification du 2026-12-17 (serveur 2.6.1) [V]

Recontrôle en direct, sans modification d'état (lectures seules : `GET /api/info`, OpenAPI local via `opencode-cli api get /openapi.json`, base SQLite en `mode=ro`, chaînes du binaire, `@opencode-ai/plugin/package.json`).

- **Version** : le serveur local répond désormais `version: 2.6.1` (même port `127.0.0.1:28894`, PID différent) ; le cli observé est `.../cli/2.6.1-x64-.../opencode-cli.exe`, absent du `PATH` — passer par le chemin complet ou par `opencode-cli api get …`.
- **OpenAPI 175/217** : 175 chemins, 217 opérations, à l'identique entre local et en ligne (diff d'ensembles vide, méthodes incluses). Correction du §0 appliquée en conséquence.
- **Auth** : un `GET /openapi.json` direct sans credentials renvoie `401` ; passer par `opencode-cli api get` (qui injecte l'auth du service).
- **Paramètres littéraux des routes** : l'OpenAPI nomme les paramètres `{sessionID}`, `{messageID}`, `{inboxID}` (le `{id}` du document est une abréviation). Méthodes confirmées : `POST …/fork`, `POST …/compact`, `POST …/revert/stage`, `DELETE …/revert`, `POST …/revert/commit`, `POST …/synthetic`, `GET …/context`, `GET …/message` et `GET …/message/{messageID}` (**GET uniquement** — confirme §2.2/§3), `GET /api/experimental/session/{sessionID}/export`, `POST /api/experimental/session/import` (sans `{sessionID}`), `PUT|DELETE …/instructions/entries/{key}`. Corps de requête relus dans l'OpenAPI : `synthetic {id?, text, description?, metadata?, delivery?, resume?}`, `fork {before?}`, `compact {id?, delivery?}`, `revert/stage {messageID, files?}` — conformes au §2.
- **Endpoints de session absents du §2.7**, présents dans l'OpenAPI local : `POST /api/experimental/session/{sessionID}/skill`, `GET|POST /api/experimental/session/{sessionID}/terminal`, `GET …/terminal/read`, `GET /api/experimental/session/stats`, `GET …/instructions/entries` (liste, en plus du `PUT`/`DELETE` par clé), `GET /api/session/{sessionID}`. Le `GET …/log` du §2.7 est bien sous `/api/experimental/session/{sessionID}/log`.
- **Base (dérive du snapshot §0, session en cours)** : `session_v2` 2 033 → 2 034, `session_message` 83 711 → 83 834, `session_part` 14 165 → 14 371 ; tables legacy inchangées (`session` 1 834, `message` 70 205, `part` 282 597) — cohérent avec un runtime V2 qui n'écrit plus dans le legacy. Types de `session_message` reconfirmés à l'identique : `assistant, user, system, idle, synthetic, model-switched, agent-switched, compaction`.
- **Schémas** : `Session.Message.Assistant.Tool` (`type,id,name,executed,native,state,time`), `ToolState.Completed` (`status,input,content,metadata`), `ToolState.Error` (`status,input,error,content,metadata`), `Session.Revert` (`messageID,partID,snapshot,files`), `Session.Info` (dont `fork`, `revert`, `location`) — conformes aux §1-2. La recherche de mots-clés « masquage » sur les 647 schémas ne remonte que `summar…` (compaction) et le drapeau `output.truncated` de `Session.Message.Shell` (troncature de sortie shell, sans rapport avec un masquage) : §1.5 tient.
- **Ordre des messages** (précision au §1.4) : sur la session courante non compactée, `/message` renvoie le même ensemble (46 messages) que `/context`, mais **en ordre décroissant** là où `/context` est croissant. La comparaison du §8 doit donc porter sur les ensembles d'IDs, pas sur les positions.
- **Hooks** : les chaînes `experimental.model.resolve`, `model.request`, `http.request/response`, `experimental.ws.handshake/send/receive`, `execute.before/after`, `create.before` et « fork hook failed » sont toujours présentes dans le binaire 2.6.1 ; `chat.message` et `experimental.chat.system.transform` toujours absentes (§4.2 tient). En revanche le dump `ctx` du §4.1 (2026-12-11) n'a **pas** été rejoué : les points ouverts du §7 restent donc ouverts tels quels.
- **Plugin** : `@opencode-ai/plugin` installé en **1.19.5** (confirmé dans son `package.json`), comme au §0.
