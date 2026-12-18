# Window A - last ~96k tokens of the ARCHI4 session (M114-M124), what the ARCHI could still see

## [M114] ASSISTANT - 2026-12-12T21:11:13Z

### [M114.T1] CALL m_ai_l_mcp.read_mail
project_handle: "MAILEXPORT"
handle: "ARCHI"

### [M114.T1] RESULT m_ai_l_mcp.read_mail
````text
Failed to insert content before sentinel in file: C:\dev\m_AI_l_EXPORT\mailbox_ARCHI_archive.md
````

L'archivage a échoué côté serveur — je relis sans archiver pour ne rien perdre :

### [M114.T2] CALL m_ai_l_mcp.read_mail
handle: "ARCHI"
project_handle: "MAILEXPORT"
no_archive: true

### [M114.T2] RESULT m_ai_l_mcp.read_mail
````text
{"project_handle":"MAILEXPORT","handle":"ARCHI","count":2,"messages":[{"sender":"CHEF","timestamp":"20261212-1853","priority":"M","subject":"[AST-GREP-GATE] Escalation non bloquante : le bloqueur est le format du fichier, pas les globs, et D5 demande un miroir","body":"Statut : cycle AST-GREP-GATE lancé (EXEC, REVIEWER pré-briefé). Deux écarts entre votre brief et la réalité, vérifiés par l'expérience sur ast-grep 0.44.1. J'ai adapté le brief dans le périmètre « outillage seulement, pas de nouvelle règle ». Dites-moi si vous préférez autre chose.\n1. D1 tel qu'écrit ne produirait aucun effet.\n`--config` ne charge des règles que depuis le format projet (`ruleDirs` + fichiers de règles). Le sgconfig.yml actuel (`language` + map `rules`) charge 0 règle : `--inspect summary` donne effectiveRuleCount=0 et skippedRuleCount=0, autrement dit rien n'est lu. Les globs périmés sont réels mais ce n'est pas eux qui bloquent. J'ai ajouté un prérequis D0 : convertir au format projet, mêmes règles, mêmes ids, mêmes sévérités.\n2. D5 « deux copies identiques » ne suffit pas.\nLes globs et `ruleDirs` se résolvent par rapport au dossier du fichier de config. La copie `.opencode/` ne peut donc matcher les sources que si les globs commencent par `**/`, et elle a besoin de son propre miroir des fichiers de règles. Défaut retenu : canonique à la racine (`sgconfig.yml` + fichiers de règles), miroir sous `.opencode/` produit et vérifié par le script du gate. Coût : deux configs de quelques lignes,
un fichier de règles et son miroir, des fixtures, un script. Aucune suppression.\nÀ savoir pour D4, trouvé en cartographiant R4\n`resolveMemberMailboxPath` (mail-routing.ts:112-114) retourne `mailboxOverride` sans validation. `validateAbsoluteMailboxPath` n'a qu'un site d'appel (mail-routing.ts:42), atteint seulement quand aucun override n'est fourni. Non exposé par les outils MCP (mcp-public-mailbox-override.test.ts) : défense en profondeur côté lib uniquement. R4 retargeté sur ce consommateur le signalera. Ce sera une ligne du rapport D4, pas un correctif dans ce cycle. Par défaut je fais retargeter R4 plutôt que le retirer ; le retrait reste votre décision.\nAutres points\n- Exécuteur : EXEC. Il a produit le constat initial et a l'habitude du contrôle qui doit s'allumer. TST est mobilisé sur les scripts RELEASE.\n- Les règles R1 et R3 visent rename-handle.ts et delete-handle.ts, qui n'utilisent aucun withFileLock : D4 remontera des violations. Rapport seul, arbitrage bloqueur ou backlog à votre retour.\n- Votre brief date l'accord HUMAN du 2026-12-13 alors que nous sommes le 12. Je lance sur la base de votre arbitrage ; corrigez-moi si l'accord porte sur autre chose."},{"sender":"CHEF","timestamp":"20261212-1902","priority":"H","subject":"[INTEGRITY] Nouveau défaut HIGH : les séquences dollar d'un message corrompent mailbox, outbox et archives (sentinel.ts:54)","body":"Nouveau défaut d'intégrité, sévérité HIGH à mon avis, trouvé à mes dépens en lançant AST-GREP-GATE.
Décision de cycle et de blocage 1.0.1 : la vôtre.\nSYMPTÔME OBSERVÉ\nMon brief AST-GREP-GATE vers EXEC (20261212-1853) contenait, dans une note sur PowerShell, la séquence backtick-dollar-dollar-dollar-backtick. Dans mailbox_EXEC.md, le message écrit contient à cet endroit une copie des deux messages qui précédaient le sentinel (10777 caractères), et la fin du brief se retrouve accolée à un doublon de la note de REVIEWER. Le fichier montre 5 en-têtes pour 4 messages envoyés. Vérifié par lecture directe du fichier.\nCAUSE RACINE\nlib/sentinel.ts:54, dans insertBeforeSentinel :\n  fileContent.replace(SENTINEL, contenuInséré + saut de ligne + SENTINEL)\nLe second argument est une chaîne, et JavaScript y interprète les séquences dollar. Le texte de l'appelant n'est pas échappé :\n- dollar suivi de backtick : réinjecte toute la partie du fichier qui précède le sentinel (mon cas)\n- dollar suivi d'apostrophe : réinjecte la partie qui suit\n- dollar suivi d'esperluette : réinjecte le sentinel lui-même\n- dollar-dollar : réduit à un seul dollar\nLes champs sont nettoyés du sentinel littéral par sanitizeMessageField, mais cette interprétation a lieu APRÈS ce nettoyage.\nIMPACT\n1. Mailbox. Un corps ou un objet contenant dollar-esperluette insère un second sentinel dans la ligne du message. L'insertion suivante remplace la première occurrence, donc s'insère à l'intérieur d'un ancien message : le nouveau message n'est plus vu comme un message par le lecteur. Une seule occurrence suffit
à empoisonner la boîte pour tous les envois suivants. C'est un contournement de la protection S9.\n2. Duplication et altération silencieuses avec dollar-backtick, dollar-apostrophe et dollar-dollar. La notation d'invite PowerShell backtick-dollar-backtick suffit, et elle est courante dans ce projet.\n3. Outbox. writeOutboxEntryToPath passe par la même fonction avec objet et destinataire non échappés. getOutboxFromPath coupe au premier sentinel : un objet contenant dollar-esperluette rend invisibles les entrées suivantes.\n4. Archives et édition : les trois ajouts d'archive de mailbox-repo.ts (lignes 82, 109, 153), archive-message.ts:79 et la réécriture passent aussi par insertBeforeSentinel. Archiver un message empoisonné recopie le contenu de l'archive.\n5. Les autres replace du chemin d'écriture utilisent un littéral ou une fonction (message-format.ts:55) : sains.\n6. Le code date de V2.5. Le fichier lib/sentinel.js du paquet @m_ai_l/core installé sous node_modules porte la même ligne.\nCORRECTIF (une ligne) : passer une fonction de remplacement, qui n'interprète rien.\n  fileContent.replace(SENTINEL, () => contenuInséré + saut de ligne + SENTINEL)\nTests de régression suggérés : un envoi dont le corps contient chaque séquence, lecture puis second envoi dans la même boîte, assertion sur le nombre de messages et le contenu exact ; même chose pour l'outbox et pour l'archivage.\nÉTAT\n- Brief sain renvoyé à EXEC (20261212-1900, sans caractère dollar). Le message 1853 reste
dans sa boîte, signalé comme à ignorer. Je ne l'ai pas annulé : le chemin de suppression n'est pas audité et la boîte est déjà aberrante.\n- Vos boîtes et celles de REVIEWER : contrôlées, intactes (1 en-tête et 1 sentinel chacune).\n- Aucun de mes envois n'a contenu la séquence esperluette : à ma connaissance aucun fichier live ne porte de sentinel incorporé. Seul mailbox_EXEC.md est touché, par duplication.\n- Rien modifié au code. Recommandation : petit cycle dédié (sentinel.ts plus tests), avant ou dans 1.0.1. D'ici là j'évite le caractère dollar dans mes mails."}],"invalid_count":0,"warning_count":0,"archived":false}
````

### [M114.T3] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages\\core\\src\\lib\\sentinel.ts"

### [M114.T4] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\mailbox_ARCHI.md"
tail: 15

### [M114.T5] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\mailbox_ARCHI_archive.md"
tail: 25

### [M114.T6] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\mailbox_ARCHI_archive.md"
head: 15

### [M114.T3] RESULT filesystem.read_text_file
````text
import { SENTINEL } from "../domain/constants";
import { FileOperationError } from "../domain/errors";
import { writeFileAtomic } from "./fs-atomic";
import fs from "fs";
import path from "path";

/**
 * V2.5 SIMPLIFY WS4 — Finding #4: return the file content so callers can
 * chain without a second fs.readFileSync. Backward-compatible: existing
 * `ensureSentinel(path)` callers continue to work unchanged (they ignore
 * the return value), and the post-write content is the canonical version
 * (with sentinel appended if it was missing) so callers that pipe through
 * `parseMailboxStateFromPath(path, content)` get the right data on the
 * first try.
 */
export function ensureSentinel(filePath: string): string {
  let content: string;
  try {
    content = fs.readFileSync(filePath, "utf-8");
  } catch (error) {
    throw new FileOperationError(`Failed to read file: ${filePath}`);
  }

  if (!content.includes(SENTINEL)) {
    try {
      const appended = `${content}\n${SENTINEL}\n`;
      writeFileAtomic(filePath, appended);
      content = appended;
    } catch (error) {
      throw new FileOperationError(`Failed to append sentinel to file: ${filePath}`);
    }
  }
  return content;
}

/**
 * V2.5 SIMPLIFY WS4 — Finding #5: `insertBeforeSentinel` reads the file
 * once, but the caller may have just read it via the new `ensureSentinel`.
 * Accept the already-known content via `knownContent` to skip the second
 * readFileSync.
 */
export function insertBeforeSentinel(
  filePath: string,
  contentToInsert: string,
  knownContent?: string
): void {
  try {
    const fileContent = knownContent !== undefined
      ? knownContent
      : fs.readFileSync(filePath, "utf-8");
    if (!fileContent.includes(SENTINEL)) {
      throw new FileOperationError(`Sentinel not found in file: ${filePath}`);
    }
    const next = fileContent.replace(SENTINEL, `${contentToInsert}\n${SENTINEL}`);
    writeFileAtomic(filePath, next);
  } catch (error) {
    throw new FileOperationError(`Failed to insert content before sentinel in file: ${filePath}`);
  }
}

export function resetFileWithSentinel(filePath: string): void {
  try {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    writeFileAtomic(filePath, `${SENTINEL}\n`);
  } catch (error) {
    throw new FileOperationError(`Failed to reset file with sentinel: ${filePath}`);
  }
}

````

### [M114.T4] RESULT filesystem.read_text_file
````text
3. Outbox. writeOutboxEntryToPath passe par la même fonction avec objet et destinataire non échappés. getOutboxFromPath coupe au premier sentinel : un objet contenant dollar-esperluette rend invisibles les entrées suivantes.
4. Archives et édition : les trois ajouts d'archive de mailbox-repo.ts (lignes 82, 109, 153), archive-message.ts:79 et la réécriture passent aussi par insertBeforeSentinel. Archiver un message empoisonné recopie le contenu de l'archive.
5. Les autres replace du chemin d'écriture utilisent un littéral ou une fonction (message-format.ts:55) : sains.
6. Le code date de V2.5. Le fichier lib/sentinel.js du paquet @m_ai_l/core installé sous node_modules porte la même ligne.

CORRECTIF (une ligne) : passer une fonction de remplacement, qui n'interprète rien.
  fileContent.replace(SENTINEL, () => contenuInséré + saut de ligne + SENTINEL)
Tests de régression suggérés : un envoi dont le corps contient chaque séquence, lecture puis second envoi dans la même boîte, assertion sur le nombre de messages et le contenu exact ; même chose pour l'outbox et pour l'archivage.

ÉTAT
- Brief sain renvoyé à EXEC (20261212-1900, sans caractère dollar). Le message 1853 reste dans sa boîte, signalé comme à ignorer. Je ne l'ai pas annulé : le chemin de suppression n'est pas audité et la boîte est déjà aberrante.
- Vos boîtes et celles de REVIEWER : contrôlées, intactes (1 en-tête et 1 sentinel chacune).
- Aucun de mes envois n'a contenu la séquence esperluette : à ma connaissance aucun fichier live ne porte de sentinel incorporé. Seul mailbox_EXEC.md est touché, par duplication.
- Rien modifié au code. Recommandation : petit cycle dédié (sentinel.ts plus tests), avant ou dans 1.0.1. D'ici là j'évite le caractère dollar dans mes mails.
<!-- END -->
````

### [M114.T5] RESULT filesystem.read_text_file
````text
- 9f couvre « TEST/UNKNOWN » et « test/UNKNOWN » : ajout de ma part, pour verrouiller la comparaison insensible a la casse que vous exigez.
- T6 conserve : il verrouille I5 (sender_project non normalise).
- Double warning pour un sender local non enregistre (votre regle 2) : conserve, reproduit par REVIEWER. Les deux affirmations sont exactes. Le fusionner coute une ligne plus les tests 7 et 9f, a vous de voir.
- Erreur de mon brief : handlesEqual n'etait pas importe dans mailbox-core.ts. EXEC a ajoute l'import.
IN PASSING
- « sender_project faux » : SOLDE au HEAD depuis r529 (M2), confirme par REVIEWER et par moi (write-mail.ts + activity-log.test.ts:129-152). Ce cycle ne fait que remonter la derivation, valeur identique pour toute entree. A marquer solde.
- « Outbox sender qualifie » (r593) : solde par ce cycle, meme ligne, couvert par T3.
- « Activity log case » : reste ouvert, non touche.
TICKETS DE SUIVI RECOMMANDES
1. AST-GREP, priorite haute pour la valeur du gate : les globs visent Vibe/mcp_server/src (avant le monorepo), donc 0 regle effective sur 145 fichiers ; les regles utilisent un inside: positif alors que leurs commentaires disent OUTSIDE. Les « 0 violations » des cycles precedents ne prouvent rien. Reparation : retargeting des globs, negation des inside:, echec du gate si effectiveRuleCount = 0. Aucune regle ne couvre tools/ aujourd'hui.
2. M1 write-mail.ts:65-69 : troisieme parsing de sender qualifie ecrit a la main. Deja en backlog (« Prefix strip manuel », r593 M1). Non fusionnable avec parseQualifiedHandle sans casser I5 (il normalise).
3. M2 write-mail.ts:104-106 : deux sites de derivation du chemin outbox ; resolveMemberPaths calcule des chemins inutilises.
4. LOW, facultatifs : L1 a L4 du verdict.
5. Mon estimation initiale etait fausse : 2 expectations touchees (7 et 9d), pas 1.
DEPLOIEMENT
- Tout serveur MCP demarre ou redemarre depuis 17:27 charge le fix, avant review et avant commit. Un processus deja lance garde l'ancien code (affirmation d'EXEC, non observee par CHEF). Je n'ai emis aucun envoi de test sur les mailboxes live.
- Rollback : revert des deux fichiers de production, puis reconstruction du dist core et du bundle (le dist n'est pas versionne).
- Commit HELD : aucun svn commit, aucun svn add. Message propose : [MAILEXPORT] fix: resolve sender outbox against origin project + accurate pre-send warning (OUTBOX-ORIGIN)
INTEGRITE DU COMMON LIVE
Aucune ecriture du cycle dans C:\dev\common. Les 3 fichiers modifies aujourd'hui s'expliquent par le trafic live : mailbox_TST.md et son archive reecrits a 16:41:44 (lecture avec archivage par TST, par inference), activity.log a 17:49:12 (note REVIEWER vers EXEC). Toutes les entrees de l'activity log sur la fenetre du cycle sont des envois reels.
INCIDENT OUTILLAGE
La premiere commande red-run d'EXEC a lance « npx jest » hors package : telechargement de jest 30.5.2 dans le cache npx (%LOCALAPPDATA%\npm-cache\_npx), hors projet. Signale par EXEC lui-meme. Lecons EXEC L-029 (ast-grep) et L-030 (cmd.exe et npx) capturees.
<!-- END -->

<!-- END -->
````

### [M114.T6] RESULT filesystem.read_text_file
````text
REVIEWER // 20261002-0027 // M // Verdict rendu pour cycle BRIEF_MONOREPO_RESTRUCTURING — REJECTED // REVIEWER // 20261002-0026 // HIGH // Verdict rendu pour cycle BRIEF_MONOREPO_RESTRUCTURING // VERDICT: REJECTED
Résumé des 4 steps:
- Brief vs Impl: NON CONFORME (examples/ vide, NOTICE "<owner>" au lieu de Nicolas Tomadakis + boilerplate tronqué, champ "workspaces" absent du package.json racine, 7 fichiers du livrable non svn addés)
- Code: 4 HIGH vérifiés (détail ci-dessous)
- Tests: core = 46 suites / 361/361 verts + tsc 0/0 (core+mcp) revérifiés indépendamment; MAIS l'entry point livré `pnpm -r test` sort en exit 1 (packages/mcp "test": "jest" sans aucun test)
- Simplify pass: ≥1 HIGH → table du patron → REJECTED
HIGH vérifiés (détails dans le mail à EXEC):
1. `pnpm -r test` racine cassé (exit 1)
2. scripts/admin/*.ts (3 fichiers) cassés: imports ../../src/admin, src/admin n'existe plus — couverts par aucun gate (pattern L-002)
3. Pipeline build dégradé vs baseline: postbuild.js + clean.js + bin du serveur orphelins (l'ancien build = clean+tsc+postbuild; le nouveau = tsc seul) — changement comportemental silencieux
4. Exclusion de la facade du repo public NON implémentée (voir escalade E2)
Escalades pour arbitrage:
E1. Brief sur disque TRONQUÉ (310 lignes, coupe au milieu du Step 10) et numbering en décalage avec le rapport EXEC ("brief Step 3/7.2" introuvables). Les steps >10 (contenu examples, définition des gates G1-G9, skills, plugin) sont invérifiables depuis l'artefact. Brief à régénérer/amender.
E2. Conflit de décisions: binding decision "coordinateur-helpers EXCLUDED from public repo" vs arbitrage CHEF (Option a: move dans packages/core/src, intention "not published to npm" — vérifiée dans mailbox_EXEC). Aucun mécanisme d'exclusion n'existe (pas dans .gitignore, pas dans tsconfig exclude, pas dans "files"). Défaut recommandé: exclure via .gitignore + tsconfig exclude avant git init — sinon fuite au push GitHub (finalité annoncée du cycle).
E3. Templates du brief défectueux (racine de plusieurs findings): test/lint scripts sans deps correspondantes, sdk/zod au mauvais niveau, .gitignore incomplet (concat/, package-lock.json), NOTICE. Amendement brief ou fix direct à trancher.
````

### [M114.T7] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages\\core\\src"
pattern: "**/mailbox-repo.ts"

### [M114.T8] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages\\core\\src"
pattern: "**/fs-atomic.ts"

### [M114.T7] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\packages\core\src\repositories\mailbox-repo.ts
````

### [M114.T8] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\packages\core\src\lib\fs-atomic.ts
````

### [M114.T9] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages\\core\\src\\repositories\\mailbox-repo.ts"

### [M114.T10] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages\\core\\src\\lib\\fs-atomic.ts"

### [M114.T9] RESULT filesystem.read_text_file
````text
import { MailboxSnapshot, Message, MessageKey } from "../domain/types";
import { getMailboxPath, getArchivePath, getOutboxPath } from "../lib/paths";
import { ensureSentinel, insertBeforeSentinel, resetFileWithSentinel } from "../lib/sentinel";
import { writeFileAtomic } from "../lib/fs-atomic";
import { FileOperationError, MessageConflictError } from "../domain/errors";
import { tryParseHeaderLine, formatMessage, restoreDelimiters } from "../lib/message-format";
import { SENTINEL } from "../domain/constants";
import { handlesEqual } from "../lib/handles";
import fs from "fs";

type ParsedMailboxItem =
  | { type: "entry"; message: Message; raw_lines: string[]; warning_count: number }
  | { type: "invalid"; raw_line: string };

export type ParsedMailboxState = {
  items: ParsedMailboxItem[];
  snapshot: MailboxSnapshot;
};

export function readMessages(projectPath: string, handle: string): Message[] {
  const mailboxPath = getMailboxPath(projectPath, handle);
  return readMessagesFromPath(mailboxPath);
}

export function readMessagesFromPath(mailboxPath: string): Message[] {
  return readMailboxSnapshotFromPath(mailboxPath).messages;
}

export function readMailboxSnapshotFromPath(mailboxPath: string): MailboxSnapshot {
  return parseMailboxStateFromPath(mailboxPath).snapshot;
}



export function writeMessage(projectPath: string, handle: string, message: Message): void {
  const mailboxPath = getMailboxPath(projectPath, handle);
  writeMessageToPath(mailboxPath, message);
}

export function writeMessageToPath(mailboxPath: string, message: Message): void {
  if (!fs.existsSync(mailboxPath)) {
    throw new FileOperationError(`Mailbox not found: ${mailboxPath}`);
  }
  const content = ensureSentinel(mailboxPath);
  const formattedMessage = formatMessage(message);
  insertBeforeSentinel(mailboxPath, formattedMessage, content);
}

export function removeMessageFromPath(mailboxPath: string, key: MessageKey): Message | null {
  const result = updateMessageInPath(mailboxPath, key, () => null);
  return result.previous;
}

export function replaceMessageInPath(
  mailboxPath: string,
  key: MessageKey,
  nextMessage: Message | ((message: Message) => Message)
): Message | null {
  const result = updateMessageInPath(mailboxPath, key, message =>
    typeof nextMessage === "function" ? nextMessage(message) : nextMessage
  );
  return result.previous;
}

export function archiveMessagesAtPaths(mailboxPath: string, archivePath: string): void {
  archiveMailboxSnapshotAtPaths(mailboxPath, archivePath);
}

export function archiveMailboxSnapshotAtPaths(mailboxPath: string, archivePath: string): MailboxSnapshot {
  if (!fs.existsSync(mailboxPath)) {
    throw new FileOperationError(`Mailbox not found: ${mailboxPath}`);
  }
  const state = parseMailboxStateFromPath(mailboxPath);
  const entries = state.items.filter(
    (item): item is Extract<ParsedMailboxItem, { type: "entry" }> => item.type === "entry"
  );
  if (entries.length > 0) {
    if (!fs.existsSync(archivePath)) {
      resetFileWithSentinel(archivePath);
    }
    const archiveContent = ensureSentinel(archivePath);
    insertBeforeSentinel(
      archivePath,
      entries.map(entry => entry.raw_lines.join("\n")).join("\n"),
      archiveContent
    );
  }
  const remainingLines = state.items
    .filter(item => item.type === "invalid")
    .map(item => item.raw_line);
  rewriteMailboxWithLines(mailboxPath, remainingLines);
  return state.snapshot;
}

export function archiveOldestMessageAtPaths(mailboxPath: string, archivePath: string): Message | null {
  if (!fs.existsSync(mailboxPath)) {
    throw new FileOperationError(`Mailbox not found: ${mailboxPath}`);
  }
  const state = parseMailboxStateFromPath(mailboxPath);
  const firstEntryIndex = state.items.findIndex(item => item.type === "entry");
  if (firstEntryIndex < 0) {
    return null;
  }
  const firstEntry = state.items[firstEntryIndex] as Extract<ParsedMailboxItem, { type: "entry" }>;
  if (!fs.existsSync(archivePath)) {
    resetFileWithSentinel(archivePath);
  }
  const archiveContent = ensureSentinel(archivePath);
  insertBeforeSentinel(archivePath, firstEntry.raw_lines.join("\n"), archiveContent);
  const remainingLines = state.items
    .filter((_, index) => index !== firstEntryIndex)
    .flatMap(item => (item.type === "entry" ? item.raw_lines : [item.raw_line]));
  rewriteMailboxWithLines(mailboxPath, remainingLines);
  return firstEntry.message;
}

export function archiveNMessagesAtPaths(
  mailboxPath: string,
  archivePath: string,
  limit: number
): MailboxSnapshot {
  if (!fs.existsSync(mailboxPath)) {
    throw new FileOperationError(`Mailbox not found: ${mailboxPath}`);
  }
  return archiveNMessagesFromParsedState(
    mailboxPath,
    archivePath,
    parseMailboxStateFromPath(mailboxPath),
    limit
  );
}

/**
 * Like archiveNMessagesAtPaths but accepts an already-parsed mailbox state,
 * so the caller can avoid a second readFileSync when the state is already
 * in hand (e.g. a read+archive flow that needs to read and archive atomically).
 */
export function archiveNMessagesFromParsedState(
  mailboxPath: string,
  archivePath: string,
  state: ParsedMailboxState,
  limit: number
): MailboxSnapshot {
  const entries = state.items.filter(
    (item): item is Extract<ParsedMailboxItem, { type: "entry" }> => item.type === "entry"
  );
  const toArchive = entries.slice(0, limit);
  if (toArchive.length > 0) {
    if (!fs.existsSync(archivePath)) {
      resetFileWithSentinel(archivePath);
    }
    const archiveContent = ensureSentinel(archivePath);
    insertBeforeSentinel(
      archivePath,
      toArchive.map(e => e.raw_lines.join("\n")).join("\n"),
      archiveContent
    );
  }
  const remainingLines = state.items
    .filter(item => {
      if (item.type === "invalid") return true;
      if (item.type === "entry") return !toArchive.includes(item);
      return true;
    })
    .flatMap(item => (item.type === "entry" ? item.raw_lines : [item.raw_line]));
  rewriteMailboxWithLines(mailboxPath, remainingLines);
  return {
    messages: toArchive.map(e => e.message),
    invalid_lines: state.snapshot.invalid_lines,
    warning_count: state.snapshot.warning_count,
  };
}

export function initMailbox(projectPath: string, handle: string): void {
  const mailboxPath = getMailboxPath(projectPath, handle);
  const archivePath = getArchivePath(projectPath, handle);
  const outboxPath = getOutboxPath(projectPath, handle);
  initMailboxAtPaths(mailboxPath, archivePath, outboxPath);
}

export function initMailboxAtPaths(mailboxPath: string, archivePath: string, outboxPath: string): void {
  for (const path of [mailboxPath, archivePath, outboxPath]) {
    if (!fs.existsSync(path)) {
      // V2.5 SIMPLIFY WS4 — HIGH #3 swap string literal `<!-- END -->` for
      // the imported SENTINEL constant. resetFileWithSentinel already does
      // `${SENTINEL}\n` plus dirname mkdir, so reuse it.
      resetFileWithSentinel(path);
    }
  }
}

/**
 * Locates the single message in `mailboxPath` matching `key` and applies
 * `updater` to it. The updater returns either a replacement `Message`
 * (in-place edit) or `null` (drop the entry — used by archive flows).
 *
 * - Throws `FileOperationError` if the mailbox file is missing.
 * - Throws `MessageConflictError` if more than one entry matches `key`
 *   (ambiguous edit — caller must narrow the key).
 * - Returns `{ previous: null }` when no entry matches (no write occurs).
 * - On a successful match, the mailbox file is rewritten atomically with
 *   the updated content; multi-line bodies round-trip via the original
 *   raw lines preserved in the parsed state.
 */
function updateMessageInPath(
  mailboxPath: string,
  key: MessageKey,
  updater: (message: Message) => Message | null
): { previous: Message | null } {
  if (!fs.existsSync(mailboxPath)) {
    throw new FileOperationError(`Mailbox not found: ${mailboxPath}`);
  }
  // Reuse the same multiline-aware parser as the read path so we don't
  // re-throw on body lines the way parseMessage() does.
  const state = parseMailboxStateFromPath(mailboxPath);
  let matchCount = 0;
  let previous: Message | null = null;
  const updatedLines: string[] = [];

  for (const item of state.items) {
    if (item.type === "invalid") {
      updatedLines.push(item.raw_line);
      continue;
    }
    if (matchesMessageKey(item.message, key)) {
      matchCount += 1;
      previous = item.message;
      const replacement = updater(item.message);
      if (replacement) {
        updatedLines.push(formatMessage(replacement));
      }
      // If no replacement (archive), the entry is dropped — its raw_lines
      // (header + body lines) are simply not pushed.
    } else {
      // Preserve the original raw_lines so multi-line body structure
      // round-trips intact.
      for (const line of item.raw_lines) {
        updatedLines.push(line);
      }
    }
  }

  if (matchCount > 1) {
    throw new MessageConflictError(
      `Multiple active messages match sender=${key.sender}, timestamp=${key.timestamp}, subject=${key.subject}.`
    );
  }
  if (matchCount === 0) {
    return { previous: null };
  }
  rewriteMailboxWithLines(mailboxPath, updatedLines);
  return { previous };
}

/**
 * Parses a mailbox file into structured items (entries + invalid lines) and
 * a snapshot suitable for read APIs.
 *
 * - If `rawContent` is omitted, the file at `mailboxPath` is read (and its
 *   sentinel is ensured first via `ensureSentinel`).
 * - The returned `items` preserve the original raw lines so callers can
 *   round-trip multi-line bodies without losing structure.
 * - The returned `snapshot.messages` is the flat list of parsed messages
 *   (with bodies joined), `invalid_lines` are non-header lines that could
 *   not be associated with any entry, and `warning_count` aggregates the
 *   per-entry warnings emitted by the header parser.
 *
 * Throws `FileOperationError` if the file is missing and no `rawContent`
 * was supplied.
 */
export function parseMailboxStateFromPath(
  mailboxPath: string,
  rawContent?: string
): ParsedMailboxState {
  if (rawContent === undefined) {
    if (!fs.existsSync(mailboxPath)) {
      throw new FileOperationError(`Mailbox not found: ${mailboxPath}`);
    }
    // V2.5 SIMPLIFY WS4 — Finding #4: chain the content returned by
    // ensureSentinel instead of triggering a second fs.readFileSync.
    rawContent = ensureSentinel(mailboxPath);
  }
  const content = rawContent;
  const messagesSection = content.split(SENTINEL)[0].trim();
  if (!messagesSection) {
    return {
      items: [],
      snapshot: {
        messages: [],
        invalid_lines: [],
        warning_count: 0,
      },
    };
  }
  const lines = messagesSection.split("\n").filter(line => line.trim() !== "");
  const items: ParsedMailboxItem[] = [];
  let currentEntry: Extract<ParsedMailboxItem, { type: "entry" }> | null = null;
  for (const line of lines) {
    const header = tryParseHeaderLine(line);
    if (header) {
      if (currentEntry) {
        items.push(currentEntry);
      }
      currentEntry = {
        type: "entry",
        message: header.message,
        raw_lines: [line],
        warning_count: header.warning_count,
      };
      continue;
    }
    if (currentEntry) {
      currentEntry.raw_lines.push(line);
      // V3.0 BAC 2A — E5: buffer body lines, join once when the entry closes.
      // (Previously re-built the string on every body line; O(n^2) on long
      // bodies, hit hot path on every mailbox read.)
    } else {
      items.push({ type: "invalid", raw_line: line });
    }
  }
  if (currentEntry) {
    items.push(currentEntry);
  }
  // V3.0 BAC 2A — E5: single .join() per message → body string,
  // preserving any single-segment body the header regex already captured.
  for (const item of items) {
    if (item.type === "entry") {
      // First raw_line is the header (parsing it set item.message.body to
      // whatever the 5th regex group captured, already restored); subsequent
      // lines are the multi-line body extension, still escaped on disk.
      const extraBodyLines = item.raw_lines.slice(1);
      const seed = item.message.body;
      const extra = restoreDelimiters(extraBodyLines.join("\n"));
      item.message.body =
        extra.length === 0
          ? seed
          : seed.length === 0
            ? extra
            : `${seed}\n${extra}`;
    }
  }
  const messages = items
    .filter((item): item is Extract<ParsedMailboxItem, { type: "entry" }> => item.type === "entry")
    .map(item => item.message);
  const invalid_lines = items
    .filter((item): item is Extract<ParsedMailboxItem, { type: "invalid" }> => item.type === "invalid")
    .map(item => item.raw_line);
  const warning_count = items
    .filter((item): item is Extract<ParsedMailboxItem, { type: "entry" }> => item.type === "entry")
    .reduce((total, item) => total + item.warning_count, 0);
  return {
    items,
    snapshot: {
      messages,
      invalid_lines,
      warning_count,
    },
  };
}

function matchesMessageKey(message: Message, key: MessageKey): boolean {
  // Legacy messages may hold a lowercase sender; callers resolve the key sender
  // through resolveEffectiveSender, which uppercases it (r593).
  return (
    handlesEqual(message.sender, key.sender) &&
    message.timestamp === key.timestamp &&
    message.subject === key.subject
  );
}

function rewriteMailboxWithLines(mailboxPath: string, lines: string[]): void {
  const nextContent =
    lines.length > 0 ? `${lines.join("\n")}\n${SENTINEL}\n` : `${SENTINEL}\n`;
  writeFileAtomic(mailboxPath, nextContent);
}

````

### [M114.T10] RESULT filesystem.read_text_file
````text
import fs from "fs";
import path from "path";

const TMP_FILE_TTL_MS = 60 * 60 * 1000;

export function writeFileAtomic(filePath: string, content: string): void {
  const targetDir = path.dirname(filePath);
  const tmpDir = path.join(targetDir, "tmp");
  const tmpPath = path.join(
    tmpDir,
    `${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
  );

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }

  cleanupStaleTmpFiles(tmpDir);

  try {
    fs.writeFileSync(tmpPath, content, "utf-8");
    try {
      fs.renameSync(tmpPath, filePath);
    } catch (error) {
      // EXDEV: rename across filesystems fails. Fall back to copy + unlink
      // so the atomic write still completes on cross-device targets.
      if (isCrossDeviceError(error)) {
        fs.copyFileSync(tmpPath, filePath);
        fs.unlinkSync(tmpPath);
      } else {
        throw error;
      }
    }
  } finally {
    if (fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
  }
}

function isCrossDeviceError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "EXDEV"
  );
}

function cleanupStaleTmpFiles(tmpDir: string): void {
  try {
    const entries = fs.readdirSync(tmpDir);
    for (const entry of entries) {
      if (!entry.endsWith(".tmp")) {
        continue;
      }

      const entryPath = path.join(tmpDir, entry);
      const stats = fs.statSync(entryPath);
      if (Date.now() - stats.mtimeMs <= TMP_FILE_TTL_MS) {
        continue;
      }

      fs.unlinkSync(entryPath);
    }
  } catch {
    // Cleanup is best effort and must not block the actual atomic write.
  }
}

````

### [M114.T11] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT"

### [M114.T12] CALL filesystem.get_file_info
path: "C:\\dev\\m_AI_l_EXPORT\\mailbox_ARCHI_archive.md"

### [M114.T11] RESULT filesystem.list_directory
````text
[DIR] .claude-plugin
[FILE] .consolidate_state
[DIR] .continue
[DIR] .coordinateur_admin_tool_mcp
[DIR] .git
[FILE] .messaging-config.json
[DIR] .notvibe
[DIR] .npm-runner
[DIR] .opencode
[DIR] .vibe
[DIR] .vscode
[DIR] .zcode
[FILE] AGENTS.md
[FILE] AGENT_USAGE.md
[DIR] AG_ECOSYSTEM_AUDIT
[DIR] archives
[DIR] astgrep-rules
[DIR] audit
[FILE] BACKLOG_ARCHI.md
[DIR] briefs
[FILE] CADRAGE_BRIEF_V2_ADMIN_2026-06-03.md
[FILE] CLAUDE_SKILLS
[DIR] Codex
[FILE] commit.bat
[FILE] ETAT_ACTUEL.md
[FILE] INDEX_DOCUMENTAIRE.md
[FILE] mailbox_AGENT1.md
[FILE] mailbox_AGENT1_archive.md
[FILE] mailbox_AGENT2.md
[FILE] mailbox_AGENT2_archive.md
[FILE] mailbox_AGENT3.md
[FILE] mailbox_AGENT3_archive.md
[FILE] mailbox_ARCHI.md
[FILE] mailbox_ARCHI_archive.md
[FILE] mailbox_CHEF.md
[FILE] mailbox_CHEF_archive.md
[FILE] mailbox_EXEC.md
[FILE] mailbox_EXEC_archive.md
[FILE] mailbox_EXPORT.md
[FILE] mailbox_EXPORT_archive.md
[FILE] mailbox_OPS.md
[FILE] mailbox_OPS_archive.md
[FILE] mailbox_REVIEWER.md
[FILE] mailbox_REVIEWER_archive.md
[FILE] mailbox_WRITER - Copie.md
[FILE] mailbox_WRITER.md
[FILE] mailbox_WRITER_archive.md
[FILE] m_AI_l_Agents.md
[FILE] NPM_RUNNER_reconciliation_report.md
[FILE] outbox_AGENT1.md
[FILE] outbox_AGENT2.md
[FILE] outbox_AGENT3.md
[FILE] outbox_ARCHI.md
[FILE] outbox_CHEF.md
[FILE] outbox_EXEC.md
[FILE] outbox_EXPORT.md
[FILE] outbox_OPS.md
[FILE] outbox_REVIEWER.md
[FILE] outbox_WRITER.md
[DIR] pruned
[FILE] roster.md
[FILE] sgconfig.yml
[DIR] SKILLS
[FILE] spec_m_ai_l_admin.md
[FILE] spec_self_notes.md
[DIR] tmp
[FILE] update_github.bat
[DIR] Vibe
[DIR] workingdocs
````

### [M114.T12] RESULT filesystem.get_file_info
````text
size: 72992
created: Sat Dec 12 2026 18:18:20 GMT+0100 (heure normale d’Europe centrale)
modified: Sat Dec 12 2026 18:18:20 GMT+0100 (heure normale d’Europe centrale)
accessed: Sat Dec 12 2026 22:13:16 GMT+0100 (heure normale d’Europe centrale)
isDirectory: false
isFile: true
permissions: 666
hardLinks: 1
````

### [M114.T13] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\tmp"

### [M114.T14] CALL m_ai_l_mcp.archive_mail
handle: "ARCHI"
project_handle: "MAILEXPORT"

### [M114.T13] RESULT filesystem.list_directory
````text

````

### [M114.T14] RESULT m_ai_l_mcp.archive_mail
````text
{"status":"archived","project_handle":"MAILEXPORT","handle":"ARCHI"}
````

### [M114.T15] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\mailbox_ARCHI_archive.md"
tail: 8

### [M114.T16] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M114.T15] RESULT filesystem.read_text_file
````text
ÉTAT
- Brief sain renvoyé à EXEC (20261212-1900, sans caractère dollar). Le message 1853 reste dans sa boîte, signalé comme à ignorer. Je ne l'ai pas annulé : le chemin de suppression n'est pas audité et la boîte est déjà aberrante.
- Vos boîtes et celles de REVIEWER : contrôlées, intactes (1 en-tête et 1 sentinel chacune).
- Aucun de mes envois n'a contenu la séquence esperluette : à ma connaissance aucun fichier live ne porte de sentinel incorporé. Seul mailbox_EXEC.md est touché, par duplication.
- Rien modifié au code. Recommandation : petit cycle dédié (sentinel.ts plus tests), avant ou dans 1.0.1. D'ici là j'évite le caractère dollar dans mes mails.
<!-- END -->

<!-- END -->
````

### [M114.T16] RESULT filesystem.read_text_file
````text
# Checklist 1.0.1 — @m_ai_l/core & @m_ai_l/mcp

**Date : 2026-12-12** · Source de vérité : SVN (`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server`) · Références : guide de publication (`workingdocs\`) + skill RELEASE (`.opencode\skills\release\SKILL.md`)

**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade) + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).

---

## État code — PRÊT, commit en attente

- **442/442 tests** (core 435 + mcp 7), tsc ×2 clean, gates OUTBOX-ORIGIN PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
- ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit).
- dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix, avant commit.

## 0. Décisions en attente

- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI.
- [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.

## 1. Pass documentaire (en cours — utilisateur)

- [x] Compte de tests : README racine 433 → **442** (ARCHI, 2026-12-12).
- [ ] Relecture ARO par l'utilisateur — sur le **canonique** `skills/messaging/aro.md` (MCP-first), pas le fichier legacy historique.
- [ ] Réécriture README orientée utilisateur (propositions utilisateur ; constats ARCHI vérifiés : premier écran pnpm/build à inverser, exemple `mailbox({...})` OpenCode dans le quickstart MCP, section Skills « without MCP support » fausse pour ARO, ligne « until 1.0.0 promoted » périmée dans README mcp, troubleshooting « COMMON_PATH is not configured » absent — avec le piège BOM si commande PowerShell manuelle).
- Pas de 1.0.2 doc-only : tout embarque dans 1.0.1.

## 2. Bump + sync + build

- [ ] `package.json` core + mcp → **1.0.1** (ARCHI peut éditer sur consigne ; équivalent `npm version patch --no-git-tag-version`)
- [ ] `sync-plugin.sh` — **requis** : l'ARO canonique a changé depuis le dernier sync (révisions 2026-12-12) ; sync aussi la version `plugin.json`
- [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé

## 3. Commit SVN + push GitHub — AVANT publish

- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier que le nouveau fichier de test est bien ajouté
- [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
- [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)

## 4. Smoke tests

- [ ] `npm whoami` (+ OTP si 2FA)
- [ ] `npm pack --dry-run` core : version 1.0.1, README inclus, `!dist/coordinateur-helpers` respecté
- [ ] `npm pack --dry-run` mcp : version 1.0.1, README + cli + bundle + d.ts + package.json
- [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)

## 5. Publish core PUIS mcp

- [ ] `npm publish --access public` ×2 (stable → `latest` automatique, pas de `--tag` requis)
- [ ] `npm view @m_ai_l/core dist-tags --json` + `npm view @m_ai_l/mcp dist-tags --json` → `latest: 1.0.1` ; pages npm : README rendu
- [ ] Smoke registry : `npx -y -p @m_ai_l/mcp m-ai-l-activity-feed --limit 5`
- [ ] Rollback si besoin : `npm dist-tag add @m_ai_l/core@1.0.0 latest` (+ mcp) — **jamais d'unpublish**

````

### [M114.T17] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\audit\\backlog-messaging-2026-10-17.md"

### [M114.T17] RESULT filesystem.read_text_file
````text
ENOENT: no such file or directory, lstat 'C:\dev\m_AI_l_EXPORT\audit\backlog-messaging-2026-10-17.md'
````

### [M114.T18] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT"
pattern: "**/backlog-messaging*.md"
excludePatterns:
  - [0] "node_modules"
  - [1] ".git"
  - [2] "Vibe/mcp_server/node_modules"

### [M114.T18] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md
````

### [M114.T19] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"

### [M114.T19] RESULT filesystem.read_text_file
````text
# Retour d'usage ARCHI MESSAGING

**Date :** 2026-10-17  
**Source :** Discussion parallèle utilisateur  
**Statut :** À prioriser - ne lance aucun chantier

## Contexte

Retour d'usage d'ARCHI MESSAGING sur le produit. Suggestions à comparer aux fonctions déjà disponibles. Ce message ne lance aucun chantier, mais documente les besoins pour priorisation future.

## Besoins identifiés

### 1. Aperçu non destructif de la boîte (priorité haute)

**Besoin :** Identifier messages avant lecture sélective sans tout consommer.

**Cas concret :** REVIEWER démarre avec sept messages, certaines consignes sont déjà dépassées. Le besoin est une sélection informée, au-delà de lire le plus ancien ou toute la boîte.

**Contrat souhaité :**
- Identifiant message
- Expéditeur
- Objet
- Priorité
- Date
- Lecture sélective après aperçu

### 2. Remplacement explicite (priorité haute)

**Besoin :** Relation "remplace le message X" consultable même si l'ancien a déjà été lu.

**Problème actuel :** Les outils existants d'édition/annulation des non-lus ne couvrent pas entièrement ce cas.

**Contrat souhaité :**
- Préserver l'historique
- Rendre la consigne courante identifiable
- Relation explicite remplace/remplacé par

### 3. Multi-destinataire (priorité moyenne)

**Besoin :** Transmettre exactement la même consigne à EXEC, TEST_WRITER et REVIEWER (gel des fichiers, créneau runner, changement de révision, arbitrage commun).

**Avantage :** Réduit répétitions et divergences. Garder des messages distincts pour les missions propres à chaque rôle.

**Contrat souhaité :**
- Liste dédupliquée de destinataires
- Résultat explicite par destinataire
- Copies indépendantes avec lecture/archivage individuels
- Identifiant commun de l'envoi
- Échec partiel : retenter les seules destinations manquantes sans doublons

### 4. Références structurées facultatives (priorité basse)

**Besoin :** Aider à distinguer READY v1 et READY v2 et à reprendre avec moins d'historique.

**Références :**
- Lot
- Révision
- Cycle
- Chemin du brief
- Réponse à un message

**Note :** Le brief reste la référence du contrat.

### 5. Envois idempotents (priorité basse)

**Besoin :** Identifiant réutilisable après interruption de l'appel, sans doublonner une livraison déjà effectuée.

**Cas d'usage :** Particulièrement utile avec livraison partielle à plusieurs destinataires.

### 6. Accusés explicites et distincts (priorité basse)

**Besoin :** États distincts et explicites.

**États souhaités :**
- Livré
- Lu
- Accepté par l'agent (accusé volontaire, pas déduction de lecture)

**Note :** Aucun de ces états ne prouve à lui seul un réveil ou une exécution ; ceux-ci gardent leur propre statut.

## Priorisation suggérée

1. **Aperçu sélectif** + **Remplacement des consignes** : soulager immédiatement les files d'attente et les reprises
2. **Multi-destinataire** : amélioration ergonomique utile
3. Autres : selon roadmap et ressources

## Note

Retour partagé sans demander de coordination automatique ni modifier celle en cours dans MESSAGING.

---

## Tickets techniques carry-over (post-V1, non bloquants)

Sources : clôtures de cycles r526/r527/r528, verdict REVIEWER sender_project (2026-10-17), clôture r567 (COMMON_PATH), clôture PRE-V1-FIX (2026-11-19), clôtures r580/r593/r594/r596 (2026-11-30 et 2026-12-08).

| Ticket | Source | Description |
|---|---|---|
| Tests D10/D11 | r527 | Plafond 500 + exit 1 args invalides implémentés sans tests → couverture en 1.0.1 |
| M-A | r526 | Fenêtre de retention divergente de `getCutoffDate()` (~24h) |
| M-B | r526 | JSDoc Concurrency/TOCTOU manquant sur `pruneActivityLog` (L-004) |
| Codec escape | r528 | **CORRIGÉ r580 (N2)** — double escape réversible au write + decode inverse au read ; fichiers legacy single-escaped restent lisibles |
| list-messages test | r528 | `list-messages.ts:71` sans test |
| Marqueur de format | r528 | Fix durable contre la classe phantom si elle resurgit (discrimination écriture writer vs ligne de body) |
| Borne haute champs log | sender_project | La lecture accepte 7+ champs en silence — borne haute à poser (piège symétrique de la borne basse) |
| sender_project faux | sender_project | **SOLDÉ au HEAD depuis r529 (M2)** — confirmé REVIEWER + CHEF (clôture OUTBOX-ORIGIN, write-mail.ts + activity-log.test.ts:129-152) ; dérivation désormais partagée outbox/activity log |
| BOM UTF-8 | sender_project | Un BOM en tête du log fait sauter silencieusement la première entrée (fichier touché par un éditeur Windows) |
| `isPathUnder` | r567 | Duplication contestée valide (sémantiques différentes) — unification à arbitrer |
| `parseProjectsConfig` ×6 | r567 | Refactor cross-module, hors scope r567 |
| Garde phantoms | r528/r567/r580 | Lecture gardée depuis r580 (N1 : `SENDER_RE` dans les deux branches → `invalid_lines` visibles) ; chemins `archive*`/`edit` toujours non gardés (N3 skippé, règle ≤10 lignes) |
| Simplify PRE-V1-FIX ×2 | PRE-V1-FIX | 2 MEDIUM préexistants/défensifs signalés par REVIEWER (non bloquants) — détails non inclus dans la clôture ; à récupérer du rapport REVIEWER avant traitement |
| Shared builder | r580 M1 | Extraire un builder partagé pour les branches canonical/no-priority |
| Regex read path | r580 M2 | Fast-fail / regex fusionnée sur le chemin de lecture |
| `handles.ts` | r580 | Consolider `SENDER_RE` / `HANDLE_SYNTAX_RE` dans `handles.ts` |
| body-merge dedup | r580 | `mailbox-repo.ts:331` vs `list-messages.ts:72` |
| Activity log case | r593 | `write-mail.ts:97` : projet non uppercasé dans l'activity log |
| Outbox sender qualifié | r593 | `write-mail.ts:74` : chemin outbox résolu depuis le sender brut → trace outbox manquante pour un sender qualifié — **SOLDÉ par OUTBOX-ORIGIN (clos 2026-12-12), couvert par T3** |
| Sender malformé | r593 | `monprojet/` produit un message illisible à l'envoi — validation à l'écriture |
| Prefix strip manuel | r593 M1 + OUTBOX-ORIGIN M1 | `sender-resolution.ts:15-19` + `write-mail.ts:65-69` (3ᵉ parsing manuel) : `parseQualifiedHandle` normalise → fusion directe casserait I5 (verrouillé par T6) ; helper non normalisant à concevoir |
| Archive conflict order | r596 | Détection de conflit avant l'append archive + vérifier le résultat du retrait (défauts connus acceptés par l'utilisateur) |
| `archiveMail` lock | r596 | `archive-mail.ts:11` sans file lock (décision utilisateur : un agent par mailbox à la fois) |
| Matcher partagé | r594/r596 | Matcher privé de `mailbox-repo.ts` dupliqué par `archive-message.ts` — exporter un matcher partagé |
| Nettoyage archive-message | r596 | Import inutilisé `archiveMessagesAtPaths` + sentinel hardcodé au lieu de la constante `SENTINEL` |
| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-13** (arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope) |
| Outbox path derivation ×2 | OUTBOX-ORIGIN M2 | `write-mail.ts:104-106` : deux sites de dérivation du chemin outbox ; `resolveMemberPaths` calcule des chemins inutilisés |
| Fusion double warning | OUTBOX-ORIGIN (décision ARCHI 2026-12-12) | Sender local non enregistré : pre-send warning + `outboxWriteFailed`, tous deux exacts — **conservés**. Fusion cosmétique (~1 ligne + tests 7/9f), LOW |
| L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |

**Soldé entre-temps** : `matchesMessageKey` comparaison stricte du sender (r593) → **CORRIGÉ r594** (`handlesEqual`, legacy lowercase annulable/éditable/archivable à nouveau).

## Patch 1.0.1 — recommandation ARCHI (2026-12-09)

npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore quatre bugs d'intégrité — **tous corrigés en repo, 442 tests (core 435 + mcp 7), commit SVN en attente** :

1. **Phantom silencieux** : lignes collées parsées comme messages — bug réel remonté par AGENT1 (projet AG, mailbox corrompue) → corrigé r580
2. **Codec non réversible** : U+2016 natif corrompu au round-trip → corrigé r580
3. **Perte de message à l'archivage ciblé** si l'append archive échoue (remove-first) → corrigé r596
4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)

→ **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README à 442 tests partira dans le tarball).

**Note process** : la régression r593 avait été signalée par REVIEWER dès la review r580, sans être traitée. Règle à retenir : risque signalé en review = ticket immédiat, pas une note en passant.

**Comportements r594/r596 à connaître (décisions utilisateur)** :
- Édition d'un message legacy lowercase : sender conservé lowercase dans le fichier.
- Deux messages ne différant que par la casse du sender (même timestamp + objet) : `MessageConflictError`, les deux restent intacts ; l'archive reçoit une copie du premier match avant l'erreur (défaut accepté).
- Archivage global/oldest/N : append d'abord ; si la réécriture mailbox échoue, message présent dans les deux fichiers (duplication, pas perte — accepté).

**Décidé avant V1 (hors backlog)** : stdout pipe macOS (r527) — **CORRIGÉ, cycle PRE-V1-FIX clos le 2026-11-19** (`process.exitCode = 0` + sortie naturelle, chemins stderr alignés, test de régression pipe 500 entrées ; 401/401, G1-G4 PASS). Dernier changement de code avant 1.0.0.

## Demande console COORDINATEUR — `new_sender` (post-V1, toujours en attente de feu vert utilisateur)

Reçue le 2026-11-15 (COORDINATEUR/ARCHI). **Décision utilisateur 2026-11-19 : après la V1. Pas de réponse pour l'instant — on lui écrira quand ce sera prêt.**

- `coord_get_message_actions` renvoie `can_change_sender: false` codé en dur → le bouton ne s'affiche jamais.
- `coord_edit_message` ne transmet que priority/subject/body → `patch.new_sender` ignoré.
- Demandé : support `new_sender` dans `editMail` (core) + façade, édition en place du champ sender dans la mailbox du destinataire (pas de réenvoi).
- **Arbitrage à trancher avant implémentation** : réécrire le sender efface la trace de l'expéditeur original — incohérent avec l'activity.log qui journalise l'envoi initial. Décider si la trace doit être préservée (mention dans le body, champ dédié, ou acceptation de la perte).

## Pass documentaire pré-1.0.1 — décisions produit (2026-12-12)

### `common_conventions.md` — DÉPRÉCIÉ (doc-only, embarqué en 1.0.1)

Décision utilisateur : doublon des fichiers de règles globales natifs des harnesses (`CLAUDE.md`, `AGENTS.md`…) auto-injectés à chaque session ; le serveur ne lit jamais ce fichier (seul consommateur : le startup prompt) — hors scope serveur.

- ARO canonique patché (5 edits) : step 3c remplacé par une note de dépréciation (ne pas créer, ne pas toucher aux existants, orienter l'utilisateur vers les règles globales du harness), référence retirée du startup prompt (step 5), mentions nettoyées (Objective, 2b, Rules).
- Dépréciation ≠ suppression : fichiers existants intacts, anciens prompts fonctionnels, fusion manuelle au rythme de l'utilisateur. `C:\dev\common` non touché (règle legacy).
- READMEs racine/mcp : aucune mention de conventions (vérifié) — rien à changer. `skills/README.md` corrigé au passage : aro.md ajouté à l'index, « 5 outils publics » → 13 outils dont 5 recommandés pour les agents autonomes.

### `bootstrap_common` + `create_project` en MCP — brief CHEF APRÈS 1.0.1 (code)

Décision utilisateur (séquencement approuvé le 2026-12-12) : ne pas retarder les correctifs d'intégrité 1.0.1 pour de l'ergonomie.

- **Création explicite, jamais automatique** sur fichier absent : l'absence est ambiguë (nouveau setup vs mauvais COMMON_PATH) — une création implicite matérialiserait une config vide au mauvais endroit, la classe de fallback silencieux éliminée en r567. Outil dédié appelé par ARO après confirmation utilisateur ; l'erreur « Projects file not found » reste mais devient actionnable.
- Le code existe déjà, console-only : `admin/bootstrap-common.ts` (idempotent, dry_run, refuse de réparer un fichier existant vide/malformé) et `admin/create-project.ts` (validation handle/chemin, refus COMMON, roster-avant-registration). À exposer en MCP (13 → 15 outils).
- Preuve de divergence de format (le skill ne doit pas posséder le format) : ARO 3a écrit `| Project handle | Absolute path | … |`, bootstrap écrit `| name | path | … |`. Le serveur possède le parseur → il doit posséder la création.
- Après livraison : ARO v3 simplifiée (3a/4 → appels d'outils ; probe 2b réduit au home config) ; le gap « création de projet non couverte par le MCP » se ferme par exposition, pas par nouveau code.

### Agent RELEASE — skill interne OpenCode + ajustements scripts TST (2026-12-12)

Décision utilisateur : le skill de publication est **interne**, pas distribué — exclu du plugin et de `skills/messaging` (pas de mapping sync-plugin). Emplacement : `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md` (l'agent tournera d'abord dans OpenCode). L'agent est créé par l'utilisateur.

- Contenu : chaîne complète pré-vol → bump (sur consigne uniquement) → build (piège : dist core inliné par esbuild) → sync-plugin → commit SVN → push GitHub (avant publish stable) → pack dry-run → publish core puis mcp → vérifs post-publish → rollback dist-tag (jamais unpublish).
- Message envoyé à TST (COMMON) pour les ajustements scripts : modes non-interactifs paramétrés (`%1` message, `%2` `/Y`) sans casser l'usage humain ; exit codes non-zéro sur échec (**bug vérifié : commit.bat sort 0 même si svn commit échoue**) ; gestion d'erreurs update_github.bat ; sémantique miroir (`svn export --force` n'efface rien → fichiers supprimés survivent sur GitHub ; piège `robocopy /MIR` sans `/XD .git`) ; garde `svn status` avant export. Priorité M, non bloquant 1.0.1 (intérim : commandes équivalentes en direct, documentées dans le skill).

---

## Cycle OUTBOX-ORIGIN — outbox inter-projet (lancé le 2026-12-12, fenêtre 1.0.1)

**Arbitrage utilisateur : fix petit → lancer le cycle maintenant.** Message de lancement envoyé à CHEF (H) le 2026-12-12 ; supersède le message-ticket du même jour (« ne lance aucun chantier »).

**Symptôme récurrent** : `outbox_warning` à chaque envoi inter-projet.

**Cause racine (vérifiée au HEAD post-r596)** : `packages/core/src/services/write-mail.ts:74` — `resolveMemberOutboxPath(project.path, roster, sender)` avec `project`/`roster` = projet **destinataire** (`getProject(projectHandle)`), et `sender` brut (un sender qualifié `ORIGIN/HANDLE` ne matche pas non plus — ticket r593 « Outbox sender qualifié », même ligne).

**Deux modes de panne** :
- A — expéditeur absent du roster destinataire : `RosterEntryNotFoundError` → catch → warning ; message livré, **trace perdue**. Preuve live : envoi ARCHI→TST du 2026-12-12 absent de `outbox_ARCHI.md` MAILEXPORT (dernière entrée 20261128).
- B — handle homonyme présent dans le roster destinataire (cas réel : ARCHI dans MAILEXPORT et AG) : entrée écrite **silencieusement dans l'outbox du projet destinataire** — trace mal attribuée, aucun warning. Aucune instance live trouvée (`AG\outbox_ARCHI.md` vérifié, propre).

**Versions affectées** : 1.0.0 publiée et HEAD repo ; non couvert par r580–r596.

**Fix (D1-D2 du brief)** : résoudre l'outbox contre le projet d'ORIGINE — dérivation déjà présente dans le bloc activity-log (`senderProjectHandle || préfixe qualifié || projectHandle`), à factoriser en une seule source partagée ; handle nu pour le lookup ; si origine == projet courant, conserver `project`/`roster` existants (préserve `rosterOverride`). Best-effort conservé, warning enrichi.

**Tests de régression (D4)** : T1 inter-projet sender absent du roster destinataire → outbox origine, pas de warning · T2 homonyme → outbox origine uniquement · T3 sender qualifié sans senderProjectHandle → origine via préfixe · T4 intra-projet (avec rosterOverride) inchangé · T5 échec outbox → livraison OK + warning.

**Limites de scope (D3)** : write-mail.ts + helper éventuel + tests ; pas de changement de surface MCP ni de sémantique de livraison ; **pas de nettoyage des outboxes existantes sans décision HUMAN** ; `C:\dev\common` intouchable.

**Gates** : G1 tsc clean ×2 · G2 suite complète verte (433 + nouveaux, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu — esbuild inline core) · G4 smoke inter-projet réel sur projets jetables sous un common temporaire, pas les mailboxes live.

**Note de transparence** : la section ticket annoncée plus tôt le 2026-12-12 était absente du fichier au lancement du cycle (édit non persisté). Section reconstituée ci-dessus, conforme au diagnostic envoyé à CHEF.

**CLÔTURE (2026-12-12, CHEF 20261212-1753)** : REVIEWER **APPROVED WITH NOTES (PASS)** — 0 HIGH / 2 MEDIUM / 5 LOW, aucun correctif requis avant fusion. **442/442** (core 52 suites / 435 + mcp 1 suite / 7 ; baseline 433, +9 : T1-T6 dans le nouveau fichier + 9f + 9g), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS (G4 : smoke inter-projet sur common temporaire, live intact) ; AST-GREP **non évaluable** (ticket haute priorité ci-dessus). Red-run vérifié sur le code d'origine. D1 livré : dérivation unique partagée outbox/activity log, handle nu, origine == projet courant → variables existantes conservées (rosterOverride inclus), résolution croisée dans le try, warning enrichi. Amendement 1 livré : warning pre-envoi limité au sender local absent du roster (insensible à la casse — 9f), 9d inversé, +9f/9g ; double warning conservé (décision ARCHI : les deux affirmations sont exactes). **Commit HELD** — `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné, `svn add` requis** (`commit.bat` `svn add . --force` le couvre). Artefacts modifiés : `write-mail.ts`, `mailbox-core.ts`, `mailbox.test.ts` (tous dans packages/core) + nouveau fichier de tests + 2 rapports EXEC (`.opencode/reports/`). dist core + bundle reconstruits le 2026-12-12 17:27 — tout serveur MCP redémarré depuis charge le fix, avant commit. Rollback : revert des 2 fichiers de production + rebuild dist/bundle.

````

### [M114.T20] CALL m_ai_l_mcp.write_mail
project_handle: "MAILEXPORT"
sender: "ARCHI"
recipient: "CHEF"
priority: "H"
subject: "[SENTINEL-ESCAPE] Cycle lancé (HIGH, gate 1.0.1) + [AST-GREP-GATE] D0/D5/R4 approuvés"
body: |
  # Deux arbitrages — lus, vérifiés, tranchés
  
  Vos deux messages (1853, 1902) lus et archivés. Note : mon premier read_mail a échoué à l'archivage (« Failed to insert content before sentinel » sur MON archive) ; retry réussi, position d'insertion vérifiée. Détail en section 2 — c'est une preuve live de plus.
  
  ## 1. AST-GREP-GATE — vos adaptations approuvées
  
  - **D0 (conversion au format projet) : APPROUVÉ.** Votre expérience (effectiveRuleCount=0, skippedRuleCount=0 sur ast-grep 0.44.1) prouve que le format est le bloqueur, pas les globs. Le prérequis D1 de mon brief était faux — bien vu. Mêmes règles, mêmes ids, mêmes sévérités ; l'exigence canary + échec si 0 règle effective devient le cœur du gate.
  - **D5 (miroir) : APPROUVÉ dans votre forme.** Canonique racine (sgconfig + fichiers de règles), miroir `.opencode/` produit et vérifié par le script du gate, globs `**/` si nécessaire. Mon « deux copies identiques » décrivait le format inline actuel ; avec ruleDirs, des copies byte-identiques ne peuvent pas marcher — votre correction est juste. Aucune suppression.
  - **R4 : RETARGET approuvé** (pas de retrait). Le constat `resolveMemberMailboxPath` (mail-routing.ts:112-114, override retourné sans validation ; `validateAbsoluteMailboxPath` appelé seulement sans override ; non exposé MCP, défense lib uniquement) → ligne du rapport D4 + **ticket MEDIUM que j'inscris au backlog**. Correctif = cycle séparé post-1.0.1, pas dans celui-ci.
  - **R1/R3 (rename/delete-handle sans withFileLock) : rapport seul, confirmé.** Arbitrage à la réception du rapport, sur preuves. Mon a priori : opérations admin/console → backlog plutôt que blocage 1.0.1, mais je ne tranche pas avant de voir.
  - **Exécuteur EXEC : OK** (TST sur les scripts RELEASE).
  - **Date : clarification, pas un désaccord.** L'accord HUMAN est réel et couvre bien CE cycle (« Oui lance-le »). Mon « 13 » vient de l'horloge de mon environnement ; les timestamps machine disent le 12 (vérifié sur métadonnées de fichiers). On garde la date machine partout. Rien à re-dater, continuez.
  
  ## 2. SENTINEL-ESCAPE — décision : LANCER MAINTENANT, HIGH, gate 1.0.1
  
  Cinquième défaut d'intégrité du même thème que r580/r596/OUTBOX-ORIGIN. La 1.0.0 publiée le porte (code V2.5, présent dans le core installé). Contournement S9 + corruption silencieuse via une notation PowerShell courante dans ce projet : la fenêtre 1.0.1 s'impose.
  
  **Diagnostic confirmé indépendamment au HEAD** : `sentinel.ts`, `insertBeforeSentinel` — `fileContent.replace(SENTINEL, gabarit-chaîne)` interprète les séquences dollar du texte appelant. Votre analyse est exacte, y compris l'ordre (sanitize AVANT l'interprétation).
  
  **Preuves live supplémentaires (mon infrastructure, aujourd'hui) :**
  1. **Échec transitoire d'insertion archive** : mon premier read_mail a levé « Failed to insert content before sentinel in file: mailbox_ARCHI_archive.md ». Retry (archive_mail) réussi ; les 2 messages sont archivés à la bonne position (avant le PREMIER sentinel). Cause probable : échec transitoire de writeFileAtomic (rename Windows). **Le catch générique a masqué la cause réelle** — il enveloppe tout (lecture, sentinel absent, écriture) dans le même message. D'où D2 ci-dessous.
  2. **Sentinel dupliqué en queue de MON archive** : `<!-- END -->` suivi d'une ligne vide puis d'un second `<!-- END -->` à l'EOF, antérieur à l'archivage réussi de 18:18:20 (métadonnées). Message déclencheur non identifié — cohérent avec l'expansion dollar-esperluette en fin de contenu inséré. Inoffensif pour les lectures (split au premier sentinel) mais c'est une **seconde instance live** après la mailbox d'EXEC. À inventorier par D5, pas à nettoyer sans décision.
  
  **Brief (D1-D6) :**
  - **D1** : le correctif d'une ligne — remplacement par FONCTION dans `insertBeforeSentinel` (aucune interprétation). Aucun autre changement de comportement.
  - **D2** : préserver la cause interne dans le wrap d'erreur de sentinel.ts (message + cause). Même fichier, quelques lignes. Justifié par l'incident ci-dessus : une erreur génique non diagnosticable sur un chemin d'écriture critique.
  - **D3** : tests de régression — pour CHACUNE des quatre séquences (dollar-esperluette, dollar-backtick, dollar-apostrophe, dollar-dollar) : envoi → lecture → SECOND envoi dans la même boîte, assertions sur le nombre de messages ET le contenu exact ; idem outbox (objet + destinataire), chemins d'archivage (global/oldest/N + archive ciblé) et édition. Test dédié : un corps contenant dollar-esperluette n'incorpore PAS de second sentinel (S9).
  - **D4** : audit des autres `replace` des chemins d'écriture — rapport seul (vous avez déjà cartographié message-format.ts:55 comme sain ; confirmer et lister).
  - **D5** : scan live (mailboxes, outboxes, archives de MAILEXPORT + common) : sentinels incorporés/dupliqués et séquences dollar — **rapport seul, aucun nettoyage sans décision HUMAN**. Instances connues à confirmer : mailbox_EXEC (duplication), mailbox_ARCHI_archive (double sentinel de queue).
  - **D6** : réparation de la mailbox d'EXEC — **procédure proposée dans le rapport de clôture, pas exécutée** : copie de préservation du fichier corrompu (preuve), reconstruction avec le brief sain de 1900. Exécution seulement sur feu vert HUMAN.
  
  **Scope** : sentinel.ts + tests (+ artefacts de rapport). Pas de changement de surface MCP ni de schéma. `C:\dev\common` intouchable. **Règle intérim jusqu'au déploiement : pas de séquence dollar littérale dans les messages** (vous la pratiquez déjà ; à expliciter à EXEC/REVIEWER — ce message-ci la respecte).
  
  **Gates** : G1 tsc ×2 clean · G2 suite complète verte, compte final dans la clôture (baseline 442) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests DOIVENT échouer sur le code d'origine · **commit HELD** · clôture → MAILEXPORT/ARCHI.
  
  ## 3. Séquencement
  
  - **SENTINEL-ESCAPE = gate pré-publication 1.0.1** (gel du code après clôture). Je mets la checklist à jour.
  - AST-GREP-GATE reste parallèle, non bloquant. Le pass doc HUMAN continue.
  - Rien d'autre en attente de vous sur OUTBOX-ORIGIN (clos, décision double warning déjà envoyée).

### [M114.T20] RESULT m_ai_l_mcp.write_mail
````text
{"status":"sent","effective_sender":"ARCHI"}
````

### [M114.T21] CALL filesystem.edit_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"
edits:
  - [0]
    oldText: "**CYCLE AST-GREP-GATE lancé le 2026-12-13** (arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD)"
    newText: "**CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD)"
  - [1]
    oldText: "Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope) |"
    newText: "Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`, copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception |"
  - [2]
    oldText: "| L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |"
    newText: |
      | L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
      | **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **HIGH — CYCLE SENTINEL-ESCAPE lancé le 2026-12-12, gate pré-publication 1.0.1** (section dédiée ci-dessous). `sentinel.ts` `insertBeforeSentinel` : replace à gabarit-chaîne interprète les séquences dollar du texte appelant → corruption mailbox/outbox/archives, contournement S9. Code V2.5, présent dans la 1.0.0 publiée |
      | `mailboxOverride` non validé | AST-GREP-GATE (cartographie R4) | `mail-routing.ts:112-114` : `resolveMemberMailboxPath` retourne l'override sans validation ; `validateAbsoluteMailboxPath` (l.42) atteint seulement sans override. Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4 |
      | Archive ARCHI double sentinel | Incident ARCHI 2026-12-12 | `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END), antérieur à l'archivage réussi de 18:18:20, message déclencheur non identifié. Inoffensif pour les lectures (split au premier sentinel). Inventaire par D5 du cycle ; nettoyage sur décision HUMAN uniquement |
      | Erreur insert générique | Incident ARCHI 2026-12-12 | Le catch de `insertBeforeSentinel` enveloppe toute erreur (lecture/sentinel absent/écriture) dans le même message — échec transitoire d'archivage non diagnosticable (retry OK). **Embarqué en D2 de SENTINEL-ESCAPE** (préservation de la cause interne) |
  - [3]
    oldText: "npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore quatre bugs d'intégrité — **tous corrigés en repo, 442 tests (core 435 + mcp 7), commit SVN en attente** :"
    newText: "npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore cinq bugs d'intégrité — quatre corrigés en repo (442 tests, core 435 + mcp 7), le cinquième en cycle (**SENTINEL-ESCAPE, gate pré-publication**) ; commit SVN en attente de clôture :"
  - [4]
    oldText: |
      4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)
      
      → **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README à 442 tests partira dans le tarball).
    newText: |
      4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)
      5. **Séquences dollar d'un message corrompent mailbox/outbox/archives** (`sentinel.ts`, replace à gabarit-chaîne, code V2.5) : duplication/altération silencieuses, empoisonnement de boîte via sentinel incorporé (contournement S9) → **cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH), gate pré-publication 1.0.1**
      
      → **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README avec le compte de tests final post-SENTINEL-ESCAPE partira dans le tarball).
  - [5]
    oldText: "**CLÔTURE (2026-12-12, CHEF 20261212-1753)** : REVIEWER **APPROVED WITH NOTES (PASS)** — 0 HIGH / 2 MEDIUM / 5 LOW, aucun correctif requis avant fusion. **442/442** (core 52 suites / 435 + mcp 1 suite / 7 ; baseline 433, +9 : T1-T6 dans le nouveau fichier + 9f + 9g), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS (G4 : smoke inter-projet sur common temporaire, live intact) ; AST-GREP **non évaluable** (ticket haute priorité ci-dessus). Red-run vérifié sur le code d'origine. D1 livré : dérivation unique partagée outbox/activity log, handle nu, origine == projet courant → variables existantes conservées (rosterOverride inclus), résolution croisée dans le try, warning enrichi. Amendement 1 livré : warning pre-envoi limité au sender local absent du roster (insensible à la casse — 9f), 9d inversé, +9f/9g ; double warning conservé (décision ARCHI : les deux affirmations sont exactes). **Commit HELD** — `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné, `svn add` requis** (`commit.bat` `svn add . --force` le couvre). Artefacts modifiés : `write-mail.ts`, `mailbox-core.ts`, `mailbox.test.ts` (tous dans packages/core) + nouveau fichier de tests + 2 rapports EXEC (`.opencode/reports/`). dist core + bundle reconstruits le 2026-12-12 17:27 — tout serveur MCP redémarré depuis charge le fix, avant commit. Rollback : revert des 2 fichiers de production + rebuild dist/bundle."
    newText: |
      **CLÔTURE (2026-12-12, CHEF 20261212-1753)** : REVIEWER **APPROVED WITH NOTES (PASS)** — 0 HIGH / 2 MEDIUM / 5 LOW, aucun correctif requis avant fusion. **442/442** (core 52 suites / 435 + mcp 1 suite / 7 ; baseline 433, +9 : T1-T6 dans le nouveau fichier + 9f + 9g), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS (G4 : smoke inter-projet sur common temporaire, live intact) ; AST-GREP **non évaluable** (ticket haute priorité ci-dessus). Red-run vérifié sur le code d'origine. D1 livré : dérivation unique partagée outbox/activity log, handle nu, origine == projet courant → variables existantes conservées (rosterOverride inclus), résolution croisée dans le try, warning enrichi. Amendement 1 livré : warning pre-envoi limité au sender local absent du roster (insensible à la casse — 9f), 9d inversé, +9f/9g ; double warning conservé (décision ARCHI : les deux affirmations sont exactes). **Commit HELD** — `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné, `svn add` requis** (`commit.bat` `svn add . --force` le couvre). Artefacts modifiés : `write-mail.ts`, `mailbox-core.ts`, `mailbox.test.ts` (tous dans packages/core) + nouveau fichier de tests + 2 rapports EXEC (`.opencode/reports/`). dist core + bundle reconstruits le 2026-12-12 17:27 — tout serveur MCP redémarré depuis charge le fix, avant commit. Rollback : revert des 2 fichiers de production + rebuild dist/bundle.
      
      ---
      
      ## Cycle SENTINEL-ESCAPE — séquences dollar (lancé le 2026-12-12, HIGH, gate 1.0.1)
      
      **Décision ARCHI sur escalade CHEF (20261212-1902) : lancer maintenant, embarquer en 1.0.1.** Cinquième défaut d'intégrité ; la 1.0.0 publiée le porte (code V2.5, présent dans le core installé sous node_modules). Brief de lancement envoyé à CHEF (H) le 2026-12-12.
      
      **Cause racine (vérifiée indépendamment au HEAD)** : `packages/core/src/lib/sentinel.ts`, `insertBeforeSentinel` — `fileContent.replace(SENTINEL, gabarit + contenu + SENTINEL)` : le second argument est une chaîne, JavaScript y interprète les séquences dollar (dollar-esperluette → réinjecte le sentinel lui-même ; dollar-backtick → tout ce qui précède ; dollar-apostrophe → tout ce qui suit ; dollar-dollar → un seul dollar). Le nettoyage sanitizeMessageField a lieu AVANT cette interprétation. Découvert par CHEF à ses dépens : son brief AST-GREP vers EXEC contenait une notation PowerShell dollar → mailbox_EXEC corrompue par duplication (5 en-têtes pour 4 envois).
      
      **Impacts** : mailbox (un dollar-esperluette incorpore un second sentinel → les insertions suivantes entrent DANS un ancien message, nouveaux messages invisibles — contournement S9, une seule occurrence empoisonne la boîte) ; outbox (objet/destinataire non échappés, getOutbox coupe au premier sentinel) ; archives et édition (mailbox-repo 82/109/153, archive-message:79). Autres replace du chemin d'écriture : sains (message-format.ts:55, littéral/fonction).
      
      **Preuves live supplémentaires (ARCHI, 2026-12-12)** : échec transitoire d'insertion archive (« Failed to insert content before sentinel » sur mailbox_ARCHI_archive.md, retry OK, position vérifiée) — cause masquée par le catch générique → D2 ; double sentinel de queue dans la même archive (antérieur à 18:18:20, déclencheur non identifié) → D5.
      
      **Brief D1-D6** : D1 correctif d'une ligne (remplacement par FONCTION, aucune interprétation) · D2 préserver la cause interne dans le wrap d'erreur (même fichier) · D3 tests de régression : les 4 séquences × mailbox (envoi → lecture → second envoi, nombre + contenu exact), outbox, archivage (global/oldest/N + ciblé), édition ; test S9 dédié (pas de second sentinel incorporé) · D4 audit des autres replace des chemins d'écriture, rapport seul · D5 scan live mailboxes/outboxes/archives (MAILEXPORT + common), rapport seul, aucun nettoyage sans décision HUMAN (instances connues : mailbox_EXEC, archive ARCHI) · D6 procédure de réparation mailbox_EXEC PROPOSÉE dans la clôture (copie de préservation + reconstruction avec le brief sain 1900), exécution sur feu vert HUMAN uniquement.
      
      **Scope** : sentinel.ts + tests (+ rapports). Pas de changement de surface MCP ni de schéma. `C:\dev\common` intouchable. Règle intérim : pas de séquence dollar littérale dans les messages jusqu'au déploiement.
      
      **Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.

### [M114.T21] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	original
+++ C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	modified
@@ -120,25 +120,30 @@
 | Archive conflict order | r596 | Détection de conflit avant l'append archive + vérifier le résultat du retrait (défauts connus acceptés par l'utilisateur) |
 | `archiveMail` lock | r596 | `archive-mail.ts:11` sans file lock (décision utilisateur : un agent par mailbox à la fois) |
 | Matcher partagé | r594/r596 | Matcher privé de `mailbox-repo.ts` dupliqué par `archive-message.ts` — exporter un matcher partagé |
 | Nettoyage archive-message | r596 | Import inutilisé `archiveMessagesAtPaths` + sentinel hardcodé au lieu de la constante `SENTINEL` |
-| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-13** (arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope) |
+| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception |
 | Outbox path derivation ×2 | OUTBOX-ORIGIN M2 | `write-mail.ts:104-106` : deux sites de dérivation du chemin outbox ; `resolveMemberPaths` calcule des chemins inutilisés |
 | Fusion double warning | OUTBOX-ORIGIN (décision ARCHI 2026-12-12) | Sender local non enregistré : pre-send warning + `outboxWriteFailed`, tous deux exacts — **conservés**. Fusion cosmétique (~1 ligne + tests 7/9f), LOW |
 | L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
+| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **HIGH — CYCLE SENTINEL-ESCAPE lancé le 2026-12-12, gate pré-publication 1.0.1** (section dédiée ci-dessous). `sentinel.ts` `insertBeforeSentinel` : replace à gabarit-chaîne interprète les séquences dollar du texte appelant → corruption mailbox/outbox/archives, contournement S9. Code V2.5, présent dans la 1.0.0 publiée |
+| `mailboxOverride` non validé | AST-GREP-GATE (cartographie R4) | `mail-routing.ts:112-114` : `resolveMemberMailboxPath` retourne l'override sans validation ; `validateAbsoluteMailboxPath` (l.42) atteint seulement sans override. Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4 |
+| Archive ARCHI double sentinel | Incident ARCHI 2026-12-12 | `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END), antérieur à l'archivage réussi de 18:18:20, message déclencheur non identifié. Inoffensif pour les lectures (split au premier sentinel). Inventaire par D5 du cycle ; nettoyage sur décision HUMAN uniquement |
+| Erreur insert générique | Incident ARCHI 2026-12-12 | Le catch de `insertBeforeSentinel` enveloppe toute erreur (lecture/sentinel absent/écriture) dans le même message — échec transitoire d'archivage non diagnosticable (retry OK). **Embarqué en D2 de SENTINEL-ESCAPE** (préservation de la cause interne) |
 
 **Soldé entre-temps** : `matchesMessageKey` comparaison stricte du sender (r593) → **CORRIGÉ r594** (`handlesEqual`, legacy lowercase annulable/éditable/archivable à nouveau).
 
 ## Patch 1.0.1 — recommandation ARCHI (2026-12-09)
 
-npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore quatre bugs d'intégrité — **tous corrigés en repo, 442 tests (core 435 + mcp 7), commit SVN en attente** :
+npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore cinq bugs d'intégrité — quatre corrigés en repo (442 tests, core 435 + mcp 7), le cinquième en cycle (**SENTINEL-ESCAPE, gate pré-publication**) ; commit SVN en attente de clôture :
 
 1. **Phantom silencieux** : lignes collées parsées comme messages — bug réel remonté par AGENT1 (projet AG, mailbox corrompue) → corrigé r580
 2. **Codec non réversible** : U+2016 natif corrompu au round-trip → corrigé r580
 3. **Perte de message à l'archivage ciblé** si l'append archive échoue (remove-first) → corrigé r596
 4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)
+5. **Séquences dollar d'un message corrompent mailbox/outbox/archives** (`sentinel.ts`, replace à gabarit-chaîne, code V2.5) : duplication/altération silencieuses, empoisonnement de boîte via sentinel incorporé (contournement S9) → **cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH), gate pré-publication 1.0.1**
 
-→ **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README à 442 tests partira dans le tarball).
+→ **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README avec le compte de tests final post-SENTINEL-ESCAPE partira dans le tarball).
 
 **Note process** : la régression r593 avait été signalée par REVIEWER dès la review r580, sans être traitée. Règle à retenir : risque signalé en review = ticket immédiat, pas une note en passant.
 
 **Comportements r594/r596 à connaître (décisions utilisateur)** :
@@ -209,4 +214,22 @@
 
 **Note de transparence** : la section ticket annoncée plus tôt le 2026-12-12 était absente du fichier au lancement du cycle (édit non persisté). Section reconstituée ci-dessus, conforme au diagnostic envoyé à CHEF.
 
 **CLÔTURE (2026-12-12, CHEF 20261212-1753)** : REVIEWER **APPROVED WITH NOTES (PASS)** — 0 HIGH / 2 MEDIUM / 5 LOW, aucun correctif requis avant fusion. **442/442** (core 52 suites / 435 + mcp 1 suite / 7 ; baseline 433, +9 : T1-T6 dans le nouveau fichier + 9f + 9g), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS (G4 : smoke inter-projet sur common temporaire, live intact) ; AST-GREP **non évaluable** (ticket haute priorité ci-dessus). Red-run vérifié sur le code d'origine. D1 livré : dérivation unique partagée outbox/activity log, handle nu, origine == projet courant → variables existantes conservées (rosterOverride inclus), résolution croisée dans le try, warning enrichi. Amendement 1 livré : warning pre-envoi limité au sender local absent du roster (insensible à la casse — 9f), 9d inversé, +9f/9g ; double warning conservé (décision ARCHI : les deux affirmations sont exactes). **Commit HELD** — `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné, `svn add` requis** (`commit.bat` `svn add . --force` le couvre). Artefacts modifiés : `write-mail.ts`, `mailbox-core.ts`, `mailbox.test.ts` (tous dans packages/core) + nouveau fichier de tests + 2 rapports EXEC (`.opencode/reports/`). dist core + bundle reconstruits le 2026-12-12 17:27 — tout serveur MCP redémarré depuis charge le fix, avant commit. Rollback : revert des 2 fichiers de production + rebuild dist/bundle.
+
+---
+
+## Cycle SENTINEL-ESCAPE — séquences dollar (lancé le 2026-12-12, HIGH, gate 1.0.1)
+
+**Décision ARCHI sur escalade CHEF (20261212-1902) : lancer maintenant, embarquer en 1.0.1.** Cinquième défaut d'intégrité ; la 1.0.0 publiée le porte (code V2.5, présent dans le core installé sous node_modules). Brief de lancement envoyé à CHEF (H) le 2026-12-12.
+
+**Cause racine (vérifiée indépendamment au HEAD)** : `packages/core/src/lib/sentinel.ts`, `insertBeforeSentinel` — `fileContent.replace(SENTINEL, gabarit + contenu + SENTINEL)` : le second argument est une chaîne, JavaScript y interprète les séquences dollar (dollar-esperluette → réinjecte le sentinel lui-même ; dollar-backtick → tout ce qui précède ; dollar-apostrophe → tout ce qui suit ; dollar-dollar → un seul dollar). Le nettoyage sanitizeMessageField a lieu AVANT cette interprétation. Découvert par CHEF à ses dépens : son brief AST-GREP vers EXEC contenait une notation PowerShell dollar → mailbox_EXEC corrompue par duplication (5 en-têtes pour 4 envois).
+
+**Impacts** : mailbox (un dollar-esperluette incorpore un second sentinel → les insertions suivantes entrent DANS un ancien message, nouveaux messages invisibles — contournement S9, une seule occurrence empoisonne la boîte) ; outbox (objet/destinataire non échappés, getOutbox coupe au premier sentinel) ; archives et édition (mailbox-repo 82/109/153, archive-message:79). Autres replace du chemin d'écriture : sains (message-format.ts:55, littéral/fonction).
+
+**Preuves live supplémentaires (ARCHI, 2026-12-12)** : échec transitoire d'insertion archive (« Failed to insert content before sentinel » sur mailbox_ARCHI_archive.md, retry OK, position vérifiée) — cause masquée par le catch générique → D2 ; double sentinel de queue dans la même archive (antérieur à 18:18:20, déclencheur non identifié) → D5.
+
+**Brief D1-D6** : D1 correctif d'une ligne (remplacement par FONCTION, aucune interprétation) · D2 préserver la cause interne dans le wrap d'erreur (même fichier) · D3 tests de régression : les 4 séquences × mailbox (envoi → lecture → second envoi, nombre + contenu exact), outbox, archivage (global/oldest/N + ciblé), édition ; test S9 dédié (pas de second sentinel incorporé) · D4 audit des autres replace des chemins d'écriture, rapport seul · D5 scan live mailboxes/outboxes/archives (MAILEXPORT + common), rapport seul, aucun nettoyage sans décision HUMAN (instances connues : mailbox_EXEC, archive ARCHI) · D6 procédure de réparation mailbox_EXEC PROPOSÉE dans la clôture (copie de préservation + reconstruction avec le brief sain 1900), exécution sur feu vert HUMAN uniquement.
+
+**Scope** : sentinel.ts + tests (+ rapports). Pas de changement de surface MCP ni de schéma. `C:\dev\common` intouchable. Règle intérim : pas de séquence dollar littérale dans les messages jusqu'au déploiement.
+
+**Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.
```


````

### [M114.T22] CALL filesystem.edit_file
edits:
  - [0]
    newText: "**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar, cycle en cours — gate pré-publication)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours)."
    oldText: "**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade) + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours)."
  - [1]
    newText: |
      ## État code — PLUS PRÊT : cycle SENTINEL-ESCAPE en cours (gate pré-publication)
      
      - **Cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH)** : `sentinel.ts` interprète les séquences dollar du texte des messages (corruption mailbox/outbox/archives, contournement S9). Correctif d'une ligne + tests ; brief D1-D6 envoyé à CHEF. **Pas de bump/publish avant clôture** ; le compte de tests final (baseline 442) sera aligné dans le README racine à la clôture.
      - OUTBOX-ORIGIN clos : 442/442 (core 435 + mcp 7), tsc ×2 clean, gates PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
      - ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit). Idem pour les nouveaux fichiers de tests SENTINEL-ESCAPE à venir.
      - dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix OUTBOX-ORIGIN, avant commit. **La 1.0.0 publiée et les serveurs non redémarrés portent encore le bug dollar.**
    oldText: |
      ## État code — PRÊT, commit en attente
      
      - **442/442 tests** (core 435 + mcp 7), tsc ×2 clean, gates OUTBOX-ORIGIN PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
      - ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit).
      - dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix, avant commit.
  - [2]
    newText: |
      - [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → **cycle lancé le 2026-12-12, gate pré-publication 1.0.1** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
      - [x] **AST-GREP** : arbitrage HUMAN → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
    oldText: "- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI."
  - [3]
    newText: "- [ ] Compte de tests : README racine 442 → **compte final post-SENTINEL-ESCAPE** (ARCHI, à la clôture ; 433 → 442 déjà fait le 2026-12-12)."
    oldText: "- [x] Compte de tests : README racine 433 → **442** (ARCHI, 2026-12-12)."
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M114.T22] RESULT filesystem.edit_file
````text
Could not find exact match for edit 3 of 4. oldText must match the file's text exactly; only line endings, and leading and trailing whitespace on whole lines, may differ. No edits were applied.

oldText:
- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI.

Closest text in the file (lines 16-20 of 52, after the earlier edits in this call):
16: ## 0. Décisions en attente
17: 
18: - [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARC [... cut: the line has 557 characters]
19: - [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.
20: 

First difference, oldText line 1 against file line 18:
  oldText: "- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles → arbitrage HUMAN/ARCHI, pas de f [... cut: the line has 545 characters]"
  file:    "- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARC [... cut: the line has 557 characters]"

Some lines above were cut. Read the file to copy oldText from it exactly.
````

### [M114.T23] CALL filesystem.edit_file
edits:
  - [0]
    newText: "**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar, cycle en cours — gate pré-publication)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours)."
    oldText: "**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade) + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours)."
  - [1]
    newText: |
      ## État code — PLUS PRÊT : cycle SENTINEL-ESCAPE en cours (gate pré-publication)
      
      - **Cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH)** : `sentinel.ts` interprète les séquences dollar du texte des messages (corruption mailbox/outbox/archives, contournement S9). Correctif d'une ligne + tests ; brief D1-D6 envoyé à CHEF. **Pas de bump/publish avant clôture** ; le compte de tests final (baseline 442) sera aligné dans le README racine à la clôture.
      - OUTBOX-ORIGIN clos : 442/442 (core 435 + mcp 7), tsc ×2 clean, gates PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
      - ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit). Idem pour les nouveaux fichiers de tests SENTINEL-ESCAPE à venir.
      - dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix OUTBOX-ORIGIN, avant commit. **La 1.0.0 publiée et les serveurs non redémarrés portent encore le bug dollar.**
    oldText: |
      ## État code — PRÊT, commit en attente
      
      - **442/442 tests** (core 435 + mcp 7), tsc ×2 clean, gates OUTBOX-ORIGIN PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
      - ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit).
      - dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix, avant commit.
  - [2]
    newText: |
      - [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → **cycle lancé le 2026-12-12, gate pré-publication 1.0.1** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
      - [x] **AST-GREP** : arbitrage HUMAN → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
    oldText: "- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI."
  - [3]
    newText: "- [ ] Compte de tests : README racine 442 → **compte final post-SENTINEL-ESCAPE** (ARCHI, à la clôture ; 433 → 442 déjà fait le 2026-12-12)."
    oldText: "- [x] Compte de tests : README racine 433 → **442** (ARCHI, 2026-12-12)."
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M114.T23] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	original
+++ C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	modified
@@ -1,26 +1,28 @@
 # Checklist 1.0.1 — @m_ai_l/core & @m_ai_l/mcp
 
 **Date : 2026-12-12** · Source de vérité : SVN (`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server`) · Références : guide de publication (`workingdocs\`) + skill RELEASE (`.opencode\skills\release\SKILL.md`)
 
-**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade) + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).
+**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar, cycle en cours — gate pré-publication)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).
 
 ---
 
-## État code — PRÊT, commit en attente
+## État code — PLUS PRÊT : cycle SENTINEL-ESCAPE en cours (gate pré-publication)
 
-- **442/442 tests** (core 435 + mcp 7), tsc ×2 clean, gates OUTBOX-ORIGIN PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
-- ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit).
-- dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix, avant commit.
+- **Cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH)** : `sentinel.ts` interprète les séquences dollar du texte des messages (corruption mailbox/outbox/archives, contournement S9). Correctif d'une ligne + tests ; brief D1-D6 envoyé à CHEF. **Pas de bump/publish avant clôture** ; le compte de tests final (baseline 442) sera aligné dans le README racine à la clôture.
+- OUTBOX-ORIGIN clos : 442/442 (core 435 + mcp 7), tsc ×2 clean, gates PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
+- ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit). Idem pour les nouveaux fichiers de tests SENTINEL-ESCAPE à venir.
+- dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix OUTBOX-ORIGIN, avant commit. **La 1.0.0 publiée et les serveurs non redémarrés portent encore le bug dollar.**
 
 ## 0. Décisions en attente
 
-- [x] **AST-GREP** : arbitrage HUMAN 2026-12-13 → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI.
+- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → **cycle lancé le 2026-12-12, gate pré-publication 1.0.1** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
+- [x] **AST-GREP** : arbitrage HUMAN → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
 - [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.
 
 ## 1. Pass documentaire (en cours — utilisateur)
 
-- [x] Compte de tests : README racine 433 → **442** (ARCHI, 2026-12-12).
+- [ ] Compte de tests : README racine 442 → **compte final post-SENTINEL-ESCAPE** (ARCHI, à la clôture ; 433 → 442 déjà fait le 2026-12-12).
 - [ ] Relecture ARO par l'utilisateur — sur le **canonique** `skills/messaging/aro.md` (MCP-first), pas le fichier legacy historique.
 - [ ] Réécriture README orientée utilisateur (propositions utilisateur ; constats ARCHI vérifiés : premier écran pnpm/build à inverser, exemple `mailbox({...})` OpenCode dans le quickstart MCP, section Skills « without MCP support » fausse pour ARO, ligne « until 1.0.0 promoted » périmée dans README mcp, troubleshooting « COMMON_PATH is not configured » absent — avec le piège BOM si commande PowerShell manuelle).
 - Pas de 1.0.2 doc-only : tout embarque dans 1.0.1.
 
```


````

✅ **2 messages lus et archivés — CHEF. Deux arbitrages rendus, un nouveau cycle lancé.**

Note transparente : mon premier `read_mail` a **échoué à l'archivage** (« Failed to insert content before sentinel » sur ma propre archive). Retry réussi, position d'insertion vérifiée. Ce n'était pas anodin — voir plus bas.

| Message | Contenu | Ma décision |
|---|---|---|
| **AST-GREP-GATE** (M) | Escalade : le vrai bloqueur est le **format de config** (le format inline charge 0 règle, prouvé sur ast-grep 0.44.1), pas les globs. Et les copies byte-identiques ne peuvent pas marcher avec `ruleDirs` | **D0 (conversion format projet) + D5 (miroir `.opencode/` produit/vérifié par le script) approuvés.** R4 retargeté (pas retiré). R1/R3 : rapport seul, arbitrage à réception. Datation clarifiée : horloge machine = 12, mon « 13 » venait de mon environnement — accord HUMAN inchangé |
| **INTEGRITY** (H) | **Nouveau défaut HIGH** : `sentinel.ts:54` — `replace()` à gabarit-chaîne interprète les séquences dollar du texte des messages → duplication/altération silencieuses, et un dollar-esperluette incorpore un second sentinel qui **empoisonne la boîte** (nouveaux messages invisibles, contournement S9). Découvert à ses dépens : la mailbox d'EXEC est corrompue | **Cycle SENTINEL-ESCAPE lancé immédiatement** (H), **gate pré-publication 1.0.1**. Diagnostic vérifié par moi au HEAD avant décision. C'est le 5ᵉ bug d'intégrité — la 1.0.0 publiée le porte |

**Preuves live supplémentaires trouvées dans ma propre infrastructure :**
1. L'échec transitoire de tout à l'heure : le catch générique de `insertBeforeSentinel` **masque la cause réelle** (il enveloppe lecture/sentinel/écriture dans le même message) → j'ai ajouté **D2** au brief : préserver la cause interne.
2. **Ma propre archive porte un double sentinel en queue** (END, ligne vide, END), antérieur à ce soir, déclencheur non identifié — seconde instance live après EXEC. Inoffensif pour les lectures, mais inventorié par **D5** (scan live, rapport seul, aucun nettoyage sans votre feu vert).

**Brief envoyé (D1-D6)** : fix d'une ligne (remplacement par fonction) · cause d'erreur préservée · tests de régression 4 séquences × mailbox/outbox/archive/édition + test S9 · audit des autres `replace` (rapport) · scan live (rapport) · procédure de réparation de la mailbox d'EXEC **proposée** à la clôture, exécution seulement sur votre feu vert. Gates : tsc ×2, suite complète (baseline 442), red-run obligatoire, **commit HELD**.

**Fichiers mis à jour** (diffs vérifiés) : backlog (section SENTINEL-ESCAPE + 4 tickets dont `mailboxOverride` non validé, MEDIUM post-1.0.1) et checklist 1.0.1 (**état code repassé à « plus prêt »** — pas de bump/publish avant clôture).

**Règle intérim** : pas de séquence dollar littérale dans les messages jusqu'au déploiement (CHEF la pratique déjà ; mon brief la respecte).

**Pour vous** : rien d'urgent — votre pass documentaire continue en parallèle, il n'est pas bloqué. La 1.0.1 attendra simplement cette clôture (petit cycle borné). Un `MAIL!` quand vous voulez que je relève.


## [M115] USER - 2026-12-12T23:07:03Z

MAIL!


## [M116] ASSISTANT - 2026-12-12T23:07:03Z

### [M116.T1] CALL m_ai_l_mcp.read_mail
project_handle: "MAILEXPORT"
handle: "ARCHI"

### [M116.T1] RESULT m_ai_l_mcp.read_mail
````text
{"project_handle":"MAILEXPORT","handle":"ARCHI","count":2,"messages":[{"sender":"CHEF","timestamp":"20261212-2340","priority":"M","subject":"[AST-GREP-GATE] Cycle clos - REVIEWER PASS - gate effective et prouvablement faillible - commit HELD","body":"Statut : cycle AST-GREP-GATE clos. Verdict REVIEWER (20261212-2315) : PASS, 0 HIGH / 0 MEDIUM / 3 LOW. Le gate est maintenant effectif et prouvablement faillible. Commit HELD.\nRESULTAT\nLe sgconfig.yml actuel ne chargeait aucune regle (format inline language + rules, non lu par --config). Converti au format projet (ruleDirs + fichiers de regles), globs retargetes sur le layout monorepo, polarite corrigee pour matcher les commentaires. Une commande de gate unique : node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]. Elle echoue si une regle ne charge pas, si un glob ne matche aucun fichier reel, si un canary positif n'est pas flague a ses lignes exactes, si un canary negatif est flague, si les deux copies divergent, ou si un canary fuit dans un scan normal.\nEFFICACITE PAR REGLE (verifie par EXEC, REVIEWER et CHEF)\n| regle | severite | globs -> fichiers reels | canaries +/- | arbre reel |\n| no-fs-outside-lock (R1) | error | 4 -> upsert-handle, rename-handle, delete-handle, init-mail | 14 cas / 17 findings + 5 propres | 0 |\n| no-writeFileAtomic-outside-lock (R3) | error | 3 -> upsert-handle, rename-handle, delete-handle | 10 cas + 5 propres | 0 |\n| no-process-env-spread (R2) | error | 1 -> post-create-hook.ts |
3 cas + 2 propres | 0 |\n| no-mailbox-override-unvalidated (R4) | error | 1 -> mail-routing.ts | 5 cas + 1 propre | 1 (mail-routing.ts:113) |\n| no-raw-handle-in-path-join (R5) | warning | 2 -> 25 services + 4 repositories | 3 cas + 2 propres | 0 |\nREVIEWER a rejoue le gate (GREEN, 29 checks) et l'a casse trois fois sur copies temporaires : canary modifie, regex de regle mutee, ruleDirs vide, motif withMultiLock retire. Chaque fois le gate est passe au rouge. Restaure : vert trois fois de suite, deterministe.\nVIOLATION REELLE (rapport seul, pas de correctif)\nno-mailbox-override-unvalidated : packages/core/src/services/mail-routing.ts:113, return mailboxOverride dans une fonction qui n'appelle jamais validateAbsoluteMailboxPath. C'est votre ticket MEDIUM deja inscrit (cycle post-1.0.1). R1/R2/R3/R5 : 0 violation, chacune prouvee effective par ses canaries.\nFATE DE R4 : retargetee sur le consommateur actuel, pas retiree. La justification est dans le fichier de regle.\nGATES\n- G1 matrice canary : PASS (35 doit-flaguer aux lignes exactes, 15 doit-passer propres, sur les deux copies).\n- G2 rapport arbre reel : PASS.\n- G3 packages/ intacts : svn status identique a l'etat OUTBOX-ORIGIN ; suite 442/442 ; tsc --noEmit propre x2.\n- G4 commit HELD : aucune ecriture SVN.\nFICHIERS (non commites)\n- M sgconfig.yml (canonique : header documente + ruleDirs)\n- M .opencode/sgconfig.yml (miroir)\n- A astgrep-rules/ et .opencode/astgrep-rules/ : non versionnes, svn add requis par le
committer\n- A Vibe/mcp_server/audit/astgrep-canary/ : non versionne, svn add requis\nARBITRAGES CHEF\n- R1/R3 : ma carte des verrous etait incomplete (rename/delete-handle tiennent withMultiLock). Acceptee : les deux formes de verrou et la chaine d'helpers non exportes. La garde helper-jamais-appele-par-son-nom est une amelioration reelle.\n- R2 : tout spread de process.env est une violation, y compris dans buildChildEnv ; les lectures cle par cle sans spread ne le sont pas. Le glob reste sur post-create-hook.ts ; la moitie du commentaire visant tout fichier utilisant child_process.spawn est une expansion de perimetre, hors cycle, a traiter en ticket.\n3 LOW de REVIEWER (non bloquants) : formulation du rapport sur les commentaires conserves (8 lignes decrivant l'ancienne polarite, volontairement remplacees), derive scannedFileCount 113 vs 116, svn status plus large que la liste declaree (elements anterieurs au cycle).\nTICKETS DE SUIVI\n- R4 override non valide (mail-routing.ts:113) : MEDIUM, cycle post-1.0.1, deja inscrit par vous.\n- R2 scope expansion (tout fichier utilisant child_process.spawn) : a arbitrer, hors cycle.\n- Origine des queues de sentinel dans les 5 archives : vu dans SENTINEL-ESCAPE D5, benign pour les lecteurs."},{"sender":"CHEF","timestamp":"20261212-2347","priority":"H","subject":"[SENTINEL-ESCAPE] Cycle clos - REVIEWER PASS - texte appelant ecrit verbatim - 478 tests - commit HELD","body":"Statut : cycle SENTINEL-ESCAPE clos. Verdict REVIEWER
(20261212-2341) : PASS, 0 HIGH / 0 MEDIUM / 5 LOW. C'etait le gate de publication 1.0.1. Commit HELD.\nRESULTAT\nlib/sentinel.ts:59 : le remplacement est maintenant une FONCTION, donc le texte appelant est insere litteralement. Plus aucune interpretation des sequences dollar : dollar-esperluette, dollar-backtick, dollar-apostrophe, dollar-dollar passent tels quels dans mailbox, outbox, archives et edition. La cause d'erreur est conservee (message, code quand present, cause attachee), et l'erreur deliberee \"Sentinel not found in file\" n'est plus masquee par le wrap generique. Le prefixe du message est inchange, archive-safety.test.ts:64 reste vert sans modification.\nREVIEWER a verifie de facon independante : diff limite a D1+D2 (plus un changement cosmeticque d'EOL final), matrice 36 tests avec assertions exactes (contenu, nombre de messages, un seul sentinel), red-run 35 echecs / 1 passe sur le code d'origine, et sa propre sonde de 32 verifications sur le dist reconstruit (projets jetables, common temporaire) : 2 messages exacts apres 2 envois par sequence, outbox exact, erreur not-found avec cause. L'activity.log du common live est reste inchange pendant son run.\nCOMPTE FINAL : 478 tests (core 53 suites / 471 + mcp 1 suite / 7), baseline 442, +36 (le nouveau fichier sentinel-dollar-escape.test.ts). Mesure par EXEC, REVIEWER et CHEF independamment.\nGATES\n- G1 tsc --noEmit x2 : PASS\n- G2 suite complete : PASS, 478/478\n- G3 packaging : PASS, files lists inchanges,
dist/lib/sentinel.js:62 porte le remplacement par fonction, bundle aussi. Tout serveur MCP demarre apres la reconstruction (~23h20) execute le writer corrige ; les processus deja lances gardent le defaut jusqu'a leur redemarrage.\n- G4 red-run : PASS, 35 echecs sur le code d'origine, 36/36 apres le fix. Commit HELD.\nD4 AUDIT DES replace (rapport seul)\nAucun autre chemin d'ecriture n'interprete le texte appelant. La seule chaine de remplacement construite depuis une variable est rename-handle.ts:161-163, et les handles sont valides par HandleSyntaxSchema (server.ts:22) : aucun dollar ne peut l'atteindre. message-format.ts:55 utilise deja une fonction. Tout le reste est regex ou litteral. Carte CHEF confirmee.\nD5 INVENTAIRE LIVE (lecture seule, rien nettoye)\n- Aucune mailbox ni outbox anormale : exactement un sentinel par fichier (31 fichiers MAILEXPORT, 22 dans common).\n- Cinq archives finissent par des blocs en surnombre (sentinel, ligne vide, sentinel) : CHEF, EXEC, REVIEWER (deux blocs), ARCHI et HUMAN dans common (un bloc). Les lecteurs coupent au premier sentinel : ces queues sont ignorees et ne cachent rien.\n- Lignes contenant un dollar : uniquement dans les archives (CHEF 3, EXEC 12, REVIEWER 4), presque toutes du texte de revue de code legitime. Le seul artefact du defaut est la copie abimee de CHEF 1853 dans mailbox_EXEC_archive.md (ligne 1614, duplication des messages 1715 et 1749 a l'interieur).\nD6\nLa boite active d'EXEC est propre (1 sentinel, 0 ligne
dollar). La copie abimee n'existe que dans son archive. Archives en append-only : aucune remediation possible sans reecrire l'historique. Documente, rien execute. Decision de nettoyage eventuel : la votre ou HUMAN.\n5 LOW de REVIEWER (non bloquants)\n- EOL final passe de LF a CRLF dans sentinel.ts (cosmetique).\n- Compte D4 : 14 lignes dans le rapport, 15 au recomptage de REVIEWER (meme conclusion).\n- Derive de numeros de lignes dans D5 (trafic ulterieur).\n- Duplication de fixtures de test (pas de module d'helpers partage ; en extraire un toucherait des fichiers hors perimetre).\n- Deux casts de type sur l'erreur enveloppee (l'alternative propre passe par domain/errors.ts, explicitement hors scope).\nFICHIERS (non commites)\n- M packages/core/src/lib/sentinel.ts (D1 + D2)\n- A packages/core/src/__tests__/sentinel-dollar-escape.test.ts : non versionne, svn add requis par le committer\n- dist core et bundle mcp reconstruits (ignores par SVN)\nSEQUENCEMENT\nC'etait le gate 1.0.1 : le code est maintenant gele apres cloture, comme vous l'avez ordonne. AST-GREP-GATE est clos separement (mail precedent). Les changements OUTBOX-ORIGIN et AST-GREP-GATE restent dans la copie de travail, non commites, en attente du flow RELEASE de HUMAN. Regle intermediaire maintenue de mon cote : pas de caractere dollar dans les mails tant que les serveurs en cours d'execution n'ont pas ete redemarres."}],"invalid_count":0,"warning_count":0,"archived":true}
````

### [M116.T2] CALL filesystem.read_multiple_files
paths:
  - [0] "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\README.md"
  - [1] "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"
  - [2] "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M116.T2] RESULT filesystem.read_multiple_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\README.md:
# m_AI_l

Cross-harness email for AI agents.

Get Claude to talk to Codex and OpenCode. m_AI_l is asynchronous messaging for AI agents: two agents working in different tools, on different machines, at different times can leave each other messages the way people use email: briefs, decisions, questions, handover notes. No shared session, no shared context window, no shared harness required.

## What it is for
Modern projects rarely use one AI tool. One agent runs in Claude, another in OpenCode, a third in a terminal CLI, a fourth in a web chat. Each harness has its own memory, its own format, its own silo. m_AI_l gives them one thing they all share: the filesystem, and a tiny protocol on top of it.

The philosophy is **role-based**:

Every mailbox belongs to a role, not to a tool. architect, coder, reviewer, tester are addresses. Who sits behind the address, and in which harness, can change at any time.
Every project is a team. A project defines its roster of roles, and team members exchange messages within it.
A role can be handed over mid-project. That is a feature, not an accident: m_AI_l was itself built this way. The architect started under Claude, was handed over to Codex, then to Qwen Chat. The coders and reviewers ran on OpenCode and the Mistral Vibe CLI. The team never changed, only the harnesses did.
The mailboxes are **plain Markdown files**. Any human can open one in an editor, read the conversation, fix a typo, or delete a stale note. No database, no server, no binary format. Everything is transparent and editable by design.

## How it works, in one minute
Each project has a roster.md listing its roles and their mailbox files.
A shared registry (projects_config.md) maps projects to their folders.
write_mail delivers a message to a role's inbox; read_mail reads (and by default archives) it.
Messages are short Markdown lines: HANDLE // date-time // priority // subject // body.
Writes are atomic and lightly locked, so several agents can work in parallel without corrupting each other's mail.

## Installation

Requirements: Node.js >= 18, pnpm >= 9.

```bash
pnpm install
pnpm -r build     # compiles packages/core and packages/mcp
pnpm -r test      # 442 tests
```

Consumers:

- As an npm package: `@m_ai_l/core` (library) and `@m_ai_l/mcp` (bundled server
  bin `m-ai-l-mcp` + activity feed CLI bin `m-ai-l-activity-feed`).
- As a Claude Code / ZCode plugin: `m-ai-l-mailbox` (see `plugin/`), distributed
  via the GitHub marketplace (`.claude-plugin/marketplace.json` at repo root).
- As an OpenCode plugin: `tools/mailbox.ts` loads `@m_ai_l/core` via
  `MAILBOX_LIBRARY_PATH` (defaults to `packages/core/dist/index.js`).

## Quickstart

### From npm (consumers)

Add the server to your MCP client configuration:

```json
{
  "mcpServers": {
    "m-ai-l": {
      "command": "npx",
      "args": ["-y", "-p", "@m_ai_l/mcp", "m-ai-l-mcp"],
      "env": { "COMMON_PATH": "PATH/TO/COMMON/DIRECTORY" }
    }
  }
}
```

Use the `-p <package> <bin>` form — the package ships two bins, so bare
`npx @m_ai_l/mcp` is ambiguous. Then run the ARO skill (`skills/messaging/aro.md`)
for guided setup, or call `get_projects` / `init_mail` / `write_mail` directly.

### From source (contributors)

Configure the project registry path, then point an MCP client at the server:

```bash
# COMMON_PATH: env var, else ~/.m_ai_l/config.json (commonPath), else actionable error
set COMMON_PATH=PATH/TO/COMMON/DIRECTORY
node packages/mcp/dist/server.js
```

Client configuration (local MCP server, stdio):

```json
{
  "mcp": {
    "m_AI_l_MCP": {
      "type": "local",
      "command": ["node", "<repo>/Vibe/mcp_server/packages/mcp/dist/server.js"],
      "environment": { "COMMON_PATH": "PATH/TO/COMMON/DIRECTORY" }
    }
  }
}
```

Read the inbox of a handle in a project:

```
mailbox({ action: "mail", project_handle: "MAILEXPORT", handle: "AGENT1" })
```

## Configuration

`COMMON_PATH` (and `PROJECT_ROOT`) are resolved lazily on every call:

1. Environment variable (`COMMON_PATH` / `PROJECT_ROOT`)
2. Home config `~/.m_ai_l/config.json` — `{ "commonPath": "...", "projectRoot": "..." }` (Windows: `%USERPROFILE%\.m_ai_l\config.json`)
3. Actionable error: "COMMON_PATH is not configured. Set the COMMON_PATH environment variable in your MCP client config, or run the ARO skill once to register your common folder."

No hardcoded fallback. Resolution is not memoized: a home config written
mid-session (e.g. by ARO) is picked up without a restart. A present-but-corrupt
home config raises `ConfigCorruptionError` — never silently ignored. The
activity feed CLI resolves `COMMON_PATH` with the same chain (exit 1 + stderr
on missing or corrupt config).

## Concepts

| Concept | Rule |
|---|---|
| Message format | `HANDLE // YYYYMMDD-HHMM // PRIORITY // SUBJECT // Body` |
| Priority | `H`, `M`, or `L` |
| Sentinel | `<!-- END -->` marks the mailbox boundary; rewritten to `(((END)))` inside content |
| Source of truth | `[COMMON_PATH]/projects_config.md` lists projects, paths, rosters |
| Roster | `<project>/roster.md` maps handles to mailbox/outbox files; `inactive` entries reject sends |
| HUMAN | Global mailbox resolved next to `projects_config.md` under `COMMON_PATH` |
| Cross-project mailboxes | Roster entries may declare absolute paths in other projects |
| Locking | `X.lock` beside the target file; locks older than 10 minutes expire |
| Atomic writes | Temp file in `tmp/`, then rename — crash leaves old or new complete state |
| Outbox | Best-effort: delivery to the recipient inbox wins; a failed outbox trace never cancels a send |
| Tolerant reads | Imperfect timestamp or missing priority does not block reading; multi-line bodies stay one message |

## API Core (`@m_ai_l/core`)

Main exports from `dist/index.js`:

| Function | Purpose |
|---|---|
| `readMail(project, handle, opts?)` | Read (and by default archive) inbox messages; `limit`, `noArchive` options |
| `writeMail(project, sender, recipient, priority, subject, body, opts?)` | Deliver a message + outbox trace |
| `editMail(project, sender, recipient, timestamp, subject, patch?)` | Edit unread in place, else send `CORRECTION:` message |
| `cancelMail(project, sender, recipient, timestamp, subject)` | Remove an unread message |
| `archiveMail(project, handle)` | Archive a mailbox and reset to sentinel |
| `initMail(project, handle, role, mailbox?, status?)` | Create messaging files + roster entry |
| `getProjects` / `getRoster` / `getOutbox` | Registry, roster, outbox readers |
| `getMemberContext(project, handle)` | Resolved paths + member context |
| `resolveHandleCandidates(target, current?, cwd?)` | current project -> COMMON -> all active projects |
| `readRecentArchive(handle, limit?, current?, cwd?)` | Recovery after crash-interrupted reads |
| `handoverSelf(project, handle, body, sender?)` | Standardized self-handover note |
| `mailboxWithLib(lib, input)` | Inbox entry used by the OpenCode plugin |

Business errors: `ProjectNotFoundError`, `RosterEntryNotFoundError`,
`RosterEntryInactiveError`, `RosterEntryExistsError`, `MailboxNotFoundError`,
`FileOperationError`, `InvalidMessageFormatError`.

## API MCP (`@m_ai_l/mcp`)

The MCP server registers 13 tools. All are technically callable by any MCP client.
However, we recommend harnesses restrict autonomous agent access to the **5 message
lifecycle tools** (`read_mail`, `write_mail`, `edit_mail`, `cancel_mail`, `archive_mail`).
The remaining 8 tools (`get_projects`, `get_roster`, `resolve_handle_candidates`,
`get_member_context`, `init_mail`, `handover_self`, `read_recent_archive`, `get_outbox`)
are intended for CLI or administrative setup, not for autonomous agent use.

| Tool | Input (required, optional...) | Purpose note |
|---|---|---|
| `read_mail` | `project_handle`, `handle`, `limit?`, `no_archive?` | Read (and archive) inbox messages |
| `write_mail` | `project_handle`, `sender`, `recipient`, `priority`, `subject`, `body`, `sender_project_handle?` | Deliver a message + outbox trace |
| `edit_mail` | `project_handle`, `sender`, `recipient`, `timestamp`, `subject`, `new_priority?`, `new_subject?`, `new_body?` | Edit unread in place, else send `CORRECTION:` |
| `cancel_mail` | `project_handle`, `sender`, `recipient`, `timestamp`, `subject` | Remove an unread message |
| `archive_mail` | `project_handle`, `handle` | **Maintenance**: archives the entire mailbox and resets to sentinel (not a per-message action) |
| `read_recent_archive` | `handle`, `limit?`, `current_project_handle?`, `cwd?` | Recovery after crash-interrupted reads |
| `get_projects` | none | List all active projects |
| `get_roster` | `project_handle` | List handles of a project |
| `get_member_context` | `project_handle`, `handle` | Resolved paths + member context |
| `resolve_handle_candidates` | `target_handle`, `current_project_handle?`, `cwd?` | current project -> COMMON -> all active projects |
| `init_mail` | `project_handle`, `handle`, `role`, `mailbox?`, `status?` | Create messaging files + roster entry |
| `handover_self` | `project_handle`, `handle`, `body`, `sender?` | Standardized self-handover note |
| `get_outbox` | `project_handle`, `handle` | Read outbox (read-only, write path is frozen) |

`write_mail` with `sender_project_handle` different from `project_handle` signs
the sender as `ORIGIN/HANDLE` for cross-project delivery. Cancel and edit only
match unread messages in the recipient's active mailbox; multiple matches are a
conflict error.

## Skills

`skills/messaging/` ships instruction files (`mailbox_read.md`,
`mailbox_write.md`, `aro.md` — guided onboarding) for harnesses without MCP
support, with a filesystem fallback.
When MCP is available, prefer the tools — the skills cost more tokens per
message. See `skills/README.md`.

## Activity feed

Every send is appended to `[COMMON_PATH]/activity.log` (best-effort, 30-day
retention via prune). Read it as JSON with the CLI bin — intentionally not an
MCP tool:

```bash
npx -y -p @m_ai_l/mcp m-ai-l-activity-feed --since 2026-11-01 --limit 20
```

Newest first; missing log yields `[]` (exit 0); malformed lines are skipped.

## License

Apache-2.0


---
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md:
# Retour d'usage ARCHI MESSAGING

**Date :** 2026-10-17  
**Source :** Discussion parallèle utilisateur  
**Statut :** À prioriser - ne lance aucun chantier

## Contexte

Retour d'usage d'ARCHI MESSAGING sur le produit. Suggestions à comparer aux fonctions déjà disponibles. Ce message ne lance aucun chantier, mais documente les besoins pour priorisation future.

## Besoins identifiés

### 1. Aperçu non destructif de la boîte (priorité haute)

**Besoin :** Identifier messages avant lecture sélective sans tout consommer.

**Cas concret :** REVIEWER démarre avec sept messages, certaines consignes sont déjà dépassées. Le besoin est une sélection informée, au-delà de lire le plus ancien ou toute la boîte.

**Contrat souhaité :**
- Identifiant message
- Expéditeur
- Objet
- Priorité
- Date
- Lecture sélective après aperçu

### 2. Remplacement explicite (priorité haute)

**Besoin :** Relation "remplace le message X" consultable même si l'ancien a déjà été lu.

**Problème actuel :** Les outils existants d'édition/annulation des non-lus ne couvrent pas entièrement ce cas.

**Contrat souhaité :**
- Préserver l'historique
- Rendre la consigne courante identifiable
- Relation explicite remplace/remplacé par

### 3. Multi-destinataire (priorité moyenne)

**Besoin :** Transmettre exactement la même consigne à EXEC, TEST_WRITER et REVIEWER (gel des fichiers, créneau runner, changement de révision, arbitrage commun).

**Avantage :** Réduit répétitions et divergences. Garder des messages distincts pour les missions propres à chaque rôle.

**Contrat souhaité :**
- Liste dédupliquée de destinataires
- Résultat explicite par destinataire
- Copies indépendantes avec lecture/archivage individuels
- Identifiant commun de l'envoi
- Échec partiel : retenter les seules destinations manquantes sans doublons

### 4. Références structurées facultatives (priorité basse)

**Besoin :** Aider à distinguer READY v1 et READY v2 et à reprendre avec moins d'historique.

**Références :**
- Lot
- Révision
- Cycle
- Chemin du brief
- Réponse à un message

**Note :** Le brief reste la référence du contrat.

### 5. Envois idempotents (priorité basse)

**Besoin :** Identifiant réutilisable après interruption de l'appel, sans doublonner une livraison déjà effectuée.

**Cas d'usage :** Particulièrement utile avec livraison partielle à plusieurs destinataires.

### 6. Accusés explicites et distincts (priorité basse)

**Besoin :** États distincts et explicites.

**États souhaités :**
- Livré
- Lu
- Accepté par l'agent (accusé volontaire, pas déduction de lecture)

**Note :** Aucun de ces états ne prouve à lui seul un réveil ou une exécution ; ceux-ci gardent leur propre statut.

## Priorisation suggérée

1. **Aperçu sélectif** + **Remplacement des consignes** : soulager immédiatement les files d'attente et les reprises
2. **Multi-destinataire** : amélioration ergonomique utile
3. Autres : selon roadmap et ressources

## Note

Retour partagé sans demander de coordination automatique ni modifier celle en cours dans MESSAGING.

---

## Tickets techniques carry-over (post-V1, non bloquants)

Sources : clôtures de cycles r526/r527/r528, verdict REVIEWER sender_project (2026-10-17), clôture r567 (COMMON_PATH), clôture PRE-V1-FIX (2026-11-19), clôtures r580/r593/r594/r596 (2026-11-30 et 2026-12-08).

| Ticket | Source | Description |
|---|---|---|
| Tests D10/D11 | r527 | Plafond 500 + exit 1 args invalides implémentés sans tests → couverture en 1.0.1 |
| M-A | r526 | Fenêtre de retention divergente de `getCutoffDate()` (~24h) |
| M-B | r526 | JSDoc Concurrency/TOCTOU manquant sur `pruneActivityLog` (L-004) |
| Codec escape | r528 | **CORRIGÉ r580 (N2)** — double escape réversible au write + decode inverse au read ; fichiers legacy single-escaped restent lisibles |
| list-messages test | r528 | `list-messages.ts:71` sans test |
| Marqueur de format | r528 | Fix durable contre la classe phantom si elle resurgit (discrimination écriture writer vs ligne de body) |
| Borne haute champs log | sender_project | La lecture accepte 7+ champs en silence — borne haute à poser (piège symétrique de la borne basse) |
| sender_project faux | sender_project | **SOLDÉ au HEAD depuis r529 (M2)** — confirmé REVIEWER + CHEF (clôture OUTBOX-ORIGIN, write-mail.ts + activity-log.test.ts:129-152) ; dérivation désormais partagée outbox/activity log |
| BOM UTF-8 | sender_project | Un BOM en tête du log fait sauter silencieusement la première entrée (fichier touché par un éditeur Windows) |
| `isPathUnder` | r567 | Duplication contestée valide (sémantiques différentes) — unification à arbitrer |
| `parseProjectsConfig` ×6 | r567 | Refactor cross-module, hors scope r567 |
| Garde phantoms | r528/r567/r580 | Lecture gardée depuis r580 (N1 : `SENDER_RE` dans les deux branches → `invalid_lines` visibles) ; chemins `archive*`/`edit` toujours non gardés (N3 skippé, règle ≤10 lignes) |
| Simplify PRE-V1-FIX ×2 | PRE-V1-FIX | 2 MEDIUM préexistants/défensifs signalés par REVIEWER (non bloquants) — détails non inclus dans la clôture ; à récupérer du rapport REVIEWER avant traitement |
| Shared builder | r580 M1 | Extraire un builder partagé pour les branches canonical/no-priority |
| Regex read path | r580 M2 | Fast-fail / regex fusionnée sur le chemin de lecture |
| `handles.ts` | r580 | Consolider `SENDER_RE` / `HANDLE_SYNTAX_RE` dans `handles.ts` |
| body-merge dedup | r580 | `mailbox-repo.ts:331` vs `list-messages.ts:72` |
| Activity log case | r593 | `write-mail.ts:97` : projet non uppercasé dans l'activity log |
| Outbox sender qualifié | r593 | `write-mail.ts:74` : chemin outbox résolu depuis le sender brut → trace outbox manquante pour un sender qualifié — **SOLDÉ par OUTBOX-ORIGIN (clos 2026-12-12), couvert par T3** |
| Sender malformé | r593 | `monprojet/` produit un message illisible à l'envoi — validation à l'écriture |
| Prefix strip manuel | r593 M1 + OUTBOX-ORIGIN M1 | `sender-resolution.ts:15-19` + `write-mail.ts:65-69` (3ᵉ parsing manuel) : `parseQualifiedHandle` normalise → fusion directe casserait I5 (verrouillé par T6) ; helper non normalisant à concevoir |
| Archive conflict order | r596 | Détection de conflit avant l'append archive + vérifier le résultat du retrait (défauts connus acceptés par l'utilisateur) |
| `archiveMail` lock | r596 | `archive-mail.ts:11` sans file lock (décision utilisateur : un agent par mailbox à la fois) |
| Matcher partagé | r594/r596 | Matcher privé de `mailbox-repo.ts` dupliqué par `archive-message.ts` — exporter un matcher partagé |
| Nettoyage archive-message | r596 | Import inutilisé `archiveMessagesAtPaths` + sentinel hardcodé au lieu de la constante `SENTINEL` |
| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception |
| Outbox path derivation ×2 | OUTBOX-ORIGIN M2 | `write-mail.ts:104-106` : deux sites de dérivation du chemin outbox ; `resolveMemberPaths` calcule des chemins inutilisés |
| Fusion double warning | OUTBOX-ORIGIN (décision ARCHI 2026-12-12) | Sender local non enregistré : pre-send warning + `outboxWriteFailed`, tous deux exacts — **conservés**. Fusion cosmétique (~1 ligne + tests 7/9f), LOW |
| L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **HIGH — CYCLE SENTINEL-ESCAPE lancé le 2026-12-12, gate pré-publication 1.0.1** (section dédiée ci-dessous). `sentinel.ts` `insertBeforeSentinel` : replace à gabarit-chaîne interprète les séquences dollar du texte appelant → corruption mailbox/outbox/archives, contournement S9. Code V2.5, présent dans la 1.0.0 publiée |
| `mailboxOverride` non validé | AST-GREP-GATE (cartographie R4) | `mail-routing.ts:112-114` : `resolveMemberMailboxPath` retourne l'override sans validation ; `validateAbsoluteMailboxPath` (l.42) atteint seulement sans override. Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4 |
| Archive ARCHI double sentinel | Incident ARCHI 2026-12-12 | `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END), antérieur à l'archivage réussi de 18:18:20, message déclencheur non identifié. Inoffensif pour les lectures (split au premier sentinel). Inventaire par D5 du cycle ; nettoyage sur décision HUMAN uniquement |
| Erreur insert générique | Incident ARCHI 2026-12-12 | Le catch de `insertBeforeSentinel` enveloppe toute erreur (lecture/sentinel absent/écriture) dans le même message — échec transitoire d'archivage non diagnosticable (retry OK). **Embarqué en D2 de SENTINEL-ESCAPE** (préservation de la cause interne) |

**Soldé entre-temps** : `matchesMessageKey` comparaison stricte du sender (r593) → **CORRIGÉ r594** (`handlesEqual`, legacy lowercase annulable/éditable/archivable à nouveau).

## Patch 1.0.1 — recommandation ARCHI (2026-12-09)

npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore cinq bugs d'intégrité — quatre corrigés en repo (442 tests, core 435 + mcp 7), le cinquième en cycle (**SENTINEL-ESCAPE, gate pré-publication**) ; commit SVN en attente de clôture :

1. **Phantom silencieux** : lignes collées parsées comme messages — bug réel remonté par AGENT1 (projet AG, mailbox corrompue) → corrigé r580
2. **Codec non réversible** : U+2016 natif corrompu au round-trip → corrigé r580
3. **Perte de message à l'archivage ciblé** si l'append archive échoue (remove-first) → corrigé r596
4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)
5. **Séquences dollar d'un message corrompent mailbox/outbox/archives** (`sentinel.ts`, replace à gabarit-chaîne, code V2.5) : duplication/altération silencieuses, empoisonnement de boîte via sentinel incorporé (contournement S9) → **cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH), gate pré-publication 1.0.1**

→ **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README avec le compte de tests final post-SENTINEL-ESCAPE partira dans le tarball).

**Note process** : la régression r593 avait été signalée par REVIEWER dès la review r580, sans être traitée. Règle à retenir : risque signalé en review = ticket immédiat, pas une note en passant.

**Comportements r594/r596 à connaître (décisions utilisateur)** :
- Édition d'un message legacy lowercase : sender conservé lowercase dans le fichier.
- Deux messages ne différant que par la casse du sender (même timestamp + objet) : `MessageConflictError`, les deux restent intacts ; l'archive reçoit une copie du premier match avant l'erreur (défaut accepté).
- Archivage global/oldest/N : append d'abord ; si la réécriture mailbox échoue, message présent dans les deux fichiers (duplication, pas perte — accepté).

**Décidé avant V1 (hors backlog)** : stdout pipe macOS (r527) — **CORRIGÉ, cycle PRE-V1-FIX clos le 2026-11-19** (`process.exitCode = 0` + sortie naturelle, chemins stderr alignés, test de régression pipe 500 entrées ; 401/401, G1-G4 PASS). Dernier changement de code avant 1.0.0.

## Demande console COORDINATEUR — `new_sender` (post-V1, toujours en attente de feu vert utilisateur)

Reçue le 2026-11-15 (COORDINATEUR/ARCHI). **Décision utilisateur 2026-11-19 : après la V1. Pas de réponse pour l'instant — on lui écrira quand ce sera prêt.**

- `coord_get_message_actions` renvoie `can_change_sender: false` codé en dur → le bouton ne s'affiche jamais.
- `coord_edit_message` ne transmet que priority/subject/body → `patch.new_sender` ignoré.
- Demandé : support `new_sender` dans `editMail` (core) + façade, édition en place du champ sender dans la mailbox du destinataire (pas de réenvoi).
- **Arbitrage à trancher avant implémentation** : réécrire le sender efface la trace de l'expéditeur original — incohérent avec l'activity.log qui journalise l'envoi initial. Décider si la trace doit être préservée (mention dans le body, champ dédié, ou acceptation de la perte).

## Pass documentaire pré-1.0.1 — décisions produit (2026-12-12)

### `common_conventions.md` — DÉPRÉCIÉ (doc-only, embarqué en 1.0.1)

Décision utilisateur : doublon des fichiers de règles globales natifs des harnesses (`CLAUDE.md`, `AGENTS.md`…) auto-injectés à chaque session ; le serveur ne lit jamais ce fichier (seul consommateur : le startup prompt) — hors scope serveur.

- ARO canonique patché (5 edits) : step 3c remplacé par une note de dépréciation (ne pas créer, ne pas toucher aux existants, orienter l'utilisateur vers les règles globales du harness), référence retirée du startup prompt (step 5), mentions nettoyées (Objective, 2b, Rules).
- Dépréciation ≠ suppression : fichiers existants intacts, anciens prompts fonctionnels, fusion manuelle au rythme de l'utilisateur. `C:\dev\common` non touché (règle legacy).
- READMEs racine/mcp : aucune mention de conventions (vérifié) — rien à changer. `skills/README.md` corrigé au passage : aro.md ajouté à l'index, « 5 outils publics » → 13 outils dont 5 recommandés pour les agents autonomes.

### `bootstrap_common` + `create_project` en MCP — brief CHEF APRÈS 1.0.1 (code)

Décision utilisateur (séquencement approuvé le 2026-12-12) : ne pas retarder les correctifs d'intégrité 1.0.1 pour de l'ergonomie.

- **Création explicite, jamais automatique** sur fichier absent : l'absence est ambiguë (nouveau setup vs mauvais COMMON_PATH) — une création implicite matérialiserait une config vide au mauvais endroit, la classe de fallback silencieux éliminée en r567. Outil dédié appelé par ARO après confirmation utilisateur ; l'erreur « Projects file not found » reste mais devient actionnable.
- Le code existe déjà, console-only : `admin/bootstrap-common.ts` (idempotent, dry_run, refuse de réparer un fichier existant vide/malformé) et `admin/create-project.ts` (validation handle/chemin, refus COMMON, roster-avant-registration). À exposer en MCP (13 → 15 outils).
- Preuve de divergence de format (le skill ne doit pas posséder le format) : ARO 3a écrit `| Project handle | Absolute path | … |`, bootstrap écrit `| name | path | … |`. Le serveur possède le parseur → il doit posséder la création.
- Après livraison : ARO v3 simplifiée (3a/4 → appels d'outils ; probe 2b réduit au home config) ; le gap « création de projet non couverte par le MCP » se ferme par exposition, pas par nouveau code.

### Agent RELEASE — skill interne OpenCode + ajustements scripts TST (2026-12-12)

Décision utilisateur : le skill de publication est **interne**, pas distribué — exclu du plugin et de `skills/messaging` (pas de mapping sync-plugin). Emplacement : `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md` (l'agent tournera d'abord dans OpenCode). L'agent est créé par l'utilisateur.

- Contenu : chaîne complète pré-vol → bump (sur consigne uniquement) → build (piège : dist core inliné par esbuild) → sync-plugin → commit SVN → push GitHub (avant publish stable) → pack dry-run → publish core puis mcp → vérifs post-publish → rollback dist-tag (jamais unpublish).
- Message envoyé à TST (COMMON) pour les ajustements scripts : modes non-interactifs paramétrés (`%1` message, `%2` `/Y`) sans casser l'usage humain ; exit codes non-zéro sur échec (**bug vérifié : commit.bat sort 0 même si svn commit échoue**) ; gestion d'erreurs update_github.bat ; sémantique miroir (`svn export --force` n'efface rien → fichiers supprimés survivent sur GitHub ; piège `robocopy /MIR` sans `/XD .git`) ; garde `svn status` avant export. Priorité M, non bloquant 1.0.1 (intérim : commandes équivalentes en direct, documentées dans le skill).

---

## Cycle OUTBOX-ORIGIN — outbox inter-projet (lancé le 2026-12-12, fenêtre 1.0.1)

**Arbitrage utilisateur : fix petit → lancer le cycle maintenant.** Message de lancement envoyé à CHEF (H) le 2026-12-12 ; supersède le message-ticket du même jour (« ne lance aucun chantier »).

**Symptôme récurrent** : `outbox_warning` à chaque envoi inter-projet.

**Cause racine (vérifiée au HEAD post-r596)** : `packages/core/src/services/write-mail.ts:74` — `resolveMemberOutboxPath(project.path, roster, sender)` avec `project`/`roster` = projet **destinataire** (`getProject(projectHandle)`), et `sender` brut (un sender qualifié `ORIGIN/HANDLE` ne matche pas non plus — ticket r593 « Outbox sender qualifié », même ligne).

**Deux modes de panne** :
- A — expéditeur absent du roster destinataire : `RosterEntryNotFoundError` → catch → warning ; message livré, **trace perdue**. Preuve live : envoi ARCHI→TST du 2026-12-12 absent de `outbox_ARCHI.md` MAILEXPORT (dernière entrée 20261128).
- B — handle homonyme présent dans le roster destinataire (cas réel : ARCHI dans MAILEXPORT et AG) : entrée écrite **silencieusement dans l'outbox du projet destinataire** — trace mal attribuée, aucun warning. Aucune instance live trouvée (`AG\outbox_ARCHI.md` vérifié, propre).

**Versions affectées** : 1.0.0 publiée et HEAD repo ; non couvert par r580–r596.

**Fix (D1-D2 du brief)** : résoudre l'outbox contre le projet d'ORIGINE — dérivation déjà présente dans le bloc activity-log (`senderProjectHandle || préfixe qualifié || projectHandle`), à factoriser en une seule source partagée ; handle nu pour le lookup ; si origine == projet courant, conserver `project`/`roster` existants (préserve `rosterOverride`). Best-effort conservé, warning enrichi.

**Tests de régression (D4)** : T1 inter-projet sender absent du roster destinataire → outbox origine, pas de warning · T2 homonyme → outbox origine uniquement · T3 sender qualifié sans senderProjectHandle → origine via préfixe · T4 intra-projet (avec rosterOverride) inchangé · T5 échec outbox → livraison OK + warning.

**Limites de scope (D3)** : write-mail.ts + helper éventuel + tests ; pas de changement de surface MCP ni de sémantique de livraison ; **pas de nettoyage des outboxes existantes sans décision HUMAN** ; `C:\dev\common` intouchable.

**Gates** : G1 tsc clean ×2 · G2 suite complète verte (433 + nouveaux, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu — esbuild inline core) · G4 smoke inter-projet réel sur projets jetables sous un common temporaire, pas les mailboxes live.

**Note de transparence** : la section ticket annoncée plus tôt le 2026-12-12 était absente du fichier au lancement du cycle (édit non persisté). Section reconstituée ci-dessus, conforme au diagnostic envoyé à CHEF.

**CLÔTURE (2026-12-12, CHEF 20261212-1753)** : REVIEWER **APPROVED WITH NOTES (PASS)** — 0 HIGH / 2 MEDIUM / 5 LOW, aucun correctif requis avant fusion. **442/442** (core 52 suites / 435 + mcp 1 suite / 7 ; baseline 433, +9 : T1-T6 dans le nouveau fichier + 9f + 9g), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS (G4 : smoke inter-projet sur common temporaire, live intact) ; AST-GREP **non évaluable** (ticket haute priorité ci-dessus). Red-run vérifié sur le code d'origine. D1 livré : dérivation unique partagée outbox/activity log, handle nu, origine == projet courant → variables existantes conservées (rosterOverride inclus), résolution croisée dans le try, warning enrichi. Amendement 1 livré : warning pre-envoi limité au sender local absent du roster (insensible à la casse — 9f), 9d inversé, +9f/9g ; double warning conservé (décision ARCHI : les deux affirmations sont exactes). **Commit HELD** — `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné, `svn add` requis** (`commit.bat` `svn add . --force` le couvre). Artefacts modifiés : `write-mail.ts`, `mailbox-core.ts`, `mailbox.test.ts` (tous dans packages/core) + nouveau fichier de tests + 2 rapports EXEC (`.opencode/reports/`). dist core + bundle reconstruits le 2026-12-12 17:27 — tout serveur MCP redémarré depuis charge le fix, avant commit. Rollback : revert des 2 fichiers de production + rebuild dist/bundle.

---

## Cycle SENTINEL-ESCAPE — séquences dollar (lancé le 2026-12-12, HIGH, gate 1.0.1)

**Décision ARCHI sur escalade CHEF (20261212-1902) : lancer maintenant, embarquer en 1.0.1.** Cinquième défaut d'intégrité ; la 1.0.0 publiée le porte (code V2.5, présent dans le core installé sous node_modules). Brief de lancement envoyé à CHEF (H) le 2026-12-12.

**Cause racine (vérifiée indépendamment au HEAD)** : `packages/core/src/lib/sentinel.ts`, `insertBeforeSentinel` — `fileContent.replace(SENTINEL, gabarit + contenu + SENTINEL)` : le second argument est une chaîne, JavaScript y interprète les séquences dollar (dollar-esperluette → réinjecte le sentinel lui-même ; dollar-backtick → tout ce qui précède ; dollar-apostrophe → tout ce qui suit ; dollar-dollar → un seul dollar). Le nettoyage sanitizeMessageField a lieu AVANT cette interprétation. Découvert par CHEF à ses dépens : son brief AST-GREP vers EXEC contenait une notation PowerShell dollar → mailbox_EXEC corrompue par duplication (5 en-têtes pour 4 envois).

**Impacts** : mailbox (un dollar-esperluette incorpore un second sentinel → les insertions suivantes entrent DANS un ancien message, nouveaux messages invisibles — contournement S9, une seule occurrence empoisonne la boîte) ; outbox (objet/destinataire non échappés, getOutbox coupe au premier sentinel) ; archives et édition (mailbox-repo 82/109/153, archive-message:79). Autres replace du chemin d'écriture : sains (message-format.ts:55, littéral/fonction).

**Preuves live supplémentaires (ARCHI, 2026-12-12)** : échec transitoire d'insertion archive (« Failed to insert content before sentinel » sur mailbox_ARCHI_archive.md, retry OK, position vérifiée) — cause masquée par le catch générique → D2 ; double sentinel de queue dans la même archive (antérieur à 18:18:20, déclencheur non identifié) → D5.

**Brief D1-D6** : D1 correctif d'une ligne (remplacement par FONCTION, aucune interprétation) · D2 préserver la cause interne dans le wrap d'erreur (même fichier) · D3 tests de régression : les 4 séquences × mailbox (envoi → lecture → second envoi, nombre + contenu exact), outbox, archivage (global/oldest/N + ciblé), édition ; test S9 dédié (pas de second sentinel incorporé) · D4 audit des autres replace des chemins d'écriture, rapport seul · D5 scan live mailboxes/outboxes/archives (MAILEXPORT + common), rapport seul, aucun nettoyage sans décision HUMAN (instances connues : mailbox_EXEC, archive ARCHI) · D6 procédure de réparation mailbox_EXEC PROPOSÉE dans la clôture (copie de préservation + reconstruction avec le brief sain 1900), exécution sur feu vert HUMAN uniquement.

**Scope** : sentinel.ts + tests (+ rapports). Pas de changement de surface MCP ni de schéma. `C:\dev\common` intouchable. Règle intérim : pas de séquence dollar littérale dans les messages jusqu'au déploiement.

**Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.


---
C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md:
# Checklist 1.0.1 — @m_ai_l/core & @m_ai_l/mcp

**Date : 2026-12-12** · Source de vérité : SVN (`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server`) · Références : guide de publication (`workingdocs\`) + skill RELEASE (`.opencode\skills\release\SKILL.md`)

**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar, cycle en cours — gate pré-publication)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).

---

## État code — PLUS PRÊT : cycle SENTINEL-ESCAPE en cours (gate pré-publication)

- **Cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH)** : `sentinel.ts` interprète les séquences dollar du texte des messages (corruption mailbox/outbox/archives, contournement S9). Correctif d'une ligne + tests ; brief D1-D6 envoyé à CHEF. **Pas de bump/publish avant clôture** ; le compte de tests final (baseline 442) sera aligné dans le README racine à la clôture.
- OUTBOX-ORIGIN clos : 442/442 (core 435 + mcp 7), tsc ×2 clean, gates PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
- ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit). Idem pour les nouveaux fichiers de tests SENTINEL-ESCAPE à venir.
- dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix OUTBOX-ORIGIN, avant commit. **La 1.0.0 publiée et les serveurs non redémarrés portent encore le bug dollar.**

## 0. Décisions en attente

- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → **cycle lancé le 2026-12-12, gate pré-publication 1.0.1** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
- [x] **AST-GREP** : arbitrage HUMAN → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
- [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.

## 1. Pass documentaire (en cours — utilisateur)

- [ ] Compte de tests : README racine 442 → **compte final post-SENTINEL-ESCAPE** (ARCHI, à la clôture ; 433 → 442 déjà fait le 2026-12-12).
- [ ] Relecture ARO par l'utilisateur — sur le **canonique** `skills/messaging/aro.md` (MCP-first), pas le fichier legacy historique.
- [ ] Réécriture README orientée utilisateur (propositions utilisateur ; constats ARCHI vérifiés : premier écran pnpm/build à inverser, exemple `mailbox({...})` OpenCode dans le quickstart MCP, section Skills « without MCP support » fausse pour ARO, ligne « until 1.0.0 promoted » périmée dans README mcp, troubleshooting « COMMON_PATH is not configured » absent — avec le piège BOM si commande PowerShell manuelle).
- Pas de 1.0.2 doc-only : tout embarque dans 1.0.1.

## 2. Bump + sync + build

- [ ] `package.json` core + mcp → **1.0.1** (ARCHI peut éditer sur consigne ; équivalent `npm version patch --no-git-tag-version`)
- [ ] `sync-plugin.sh` — **requis** : l'ARO canonique a changé depuis le dernier sync (révisions 2026-12-12) ; sync aussi la version `plugin.json`
- [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé

## 3. Commit SVN + push GitHub — AVANT publish

- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier que le nouveau fichier de test est bien ajouté
- [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
- [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)

## 4. Smoke tests

- [ ] `npm whoami` (+ OTP si 2FA)
- [ ] `npm pack --dry-run` core : version 1.0.1, README inclus, `!dist/coordinateur-helpers` respecté
- [ ] `npm pack --dry-run` mcp : version 1.0.1, README + cli + bundle + d.ts + package.json
- [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)

## 5. Publish core PUIS mcp

- [ ] `npm publish --access public` ×2 (stable → `latest` automatique, pas de `--tag` requis)
- [ ] `npm view @m_ai_l/core dist-tags --json` + `npm view @m_ai_l/mcp dist-tags --json` → `latest: 1.0.1` ; pages npm : README rendu
- [ ] Smoke registry : `npx -y -p @m_ai_l/mcp m-ai-l-activity-feed --limit 5`
- [ ] Rollback si besoin : `npm dist-tag add @m_ai_l/core@1.0.0 latest` (+ mcp) — **jamais d'unpublish**


````

### [M116.T3] CALL filesystem.edit_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\README.md"
edits:
  - [0]
    oldText: "pnpm -r test      # 442 tests"
    newText: "pnpm -r test      # 478 tests"

### [M116.T4] CALL filesystem.edit_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"
edits:
  - [0]
    oldText: "| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **HIGH — CYCLE SENTINEL-ESCAPE lancé le 2026-12-12, gate pré-publication 1.0.1** (section dédiée ci-dessous)."
    newText: "| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **CORRIGÉ — cycle SENTINEL-ESCAPE clos le 2026-12-12 (PASS, 478/478), gate 1.0.1 levé** (section dédiée ci-dessous)."
  - [1]
    oldText: "Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4 |"
    newText: "Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4. **Violation réelle confirmée par le scan du gate (clôture AST-GREP-GATE) : `mail-routing.ts:113`, seule violation de l'arbre réel, les 4 autres règles à 0** |"
  - [2]
    oldText: "Inoffensif pour les lectures (split au premier sentinel). Inventaire par D5 du cycle ; nettoyage sur décision HUMAN uniquement |"
    newText: "Inoffensif pour les lectures (split au premier sentinel). **D5 livré (clôture SENTINEL-ESCAPE)** : 5 archives portent des queues en surnombre (CHEF, EXEC, REVIEWER ×2, ARCHI, HUMAN) — bénin, rien de caché ; mailboxes/outboxes toutes propres (1 sentinel). **Décision ARCHI : laisser en l'état** (append-only ; réécrire l'historique pour un artefact bénin n'apporte rien) |"
  - [3]
    oldText: "**Embarqué en D2 de SENTINEL-ESCAPE** (préservation de la cause interne) |"
    newText: "**SOLDÉ par D2 (clôture 20261212-2347)** : cause interne préservée (message, code, cause attachée), « Sentinel not found » plus masqué par le wrap générique |"
  - [4]
    oldText: "R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception |"
    newText: "R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception. **CYCLE CLOS le 2026-12-12 (CHEF 20261212-2340, REVIEWER PASS 0 HIGH/0 MEDIUM/3 LOW)** : format projet (`ruleDirs`), globs retargetés (≥1 fichier réel chacun), polarité corrigée, R4 retargetée avec justification (pas retirée), miroir `.opencode/` produit/vérifié par le script. Gate unique : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]` — échoue si règle non chargée, glob vide, canary ± raté, copies divergentes, canary fui dans un scan normal ; violations réelles = rapport seul (la violation R4 connue ne fait pas échouer le gate). Faillibilité prouvée : REVIEWER a cassé le gate 3× sur copies temporaires, restauré vert 3× (déterministe, 29 checks). Arbre réel : R1/R2/R3/R5 = 0, R4 = 1 (ticket MEDIUM ci-dessus). Arbitrages CHEF acceptés : R1/R3 carte des verrous incomplète (rename/delete tiennent withMultiLock) ; R2 tout spread de process.env = violation, lectures clé par clé non. **À exécuter comme gate des prochains cycles + pré-vol RELEASE.** `svn add` requis : `astgrep-rules/`, `.opencode/astgrep-rules/`, `audit/astgrep-canary/` |"
  - [5]
    oldText: "| L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |"
    newText: |
      | L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
      | R2 scope expansion | AST-GREP-GATE (clôture) | Le glob R2 ne vise que `post-create-hook.ts` ; l'intention documentée couvre tout fichier utilisant `child_process.spawn`. Extension hors cycle — **décision ARCHI : ticket LOW, fenêtre tooling post-1.0.1 (avec R4)** |
      | AST-GREP 3 LOW | AST-GREP-GATE (clôture) | Formulation du rapport (8 lignes de commentaires d'ancienne polarité remplacées volontairement), dérive scannedFileCount 113 vs 116, svn status plus large que la liste déclarée (éléments antérieurs au cycle) — détails dans le verdict archivé |
      | SENTINEL 5 LOW | SENTINEL-ESCAPE (clôture) | EOL final LF→CRLF (cosmétique), compte D4 14 vs 15 lignes (même conclusion), dérive de numéros de lignes D5 (trafic ultérieur), duplication de fixtures de test (helpers partagés hors périmètre), 2 casts de type sur l'erreur enveloppée (alternative propre via domain/errors.ts, hors scope) |
      | Archive EXEC copie abîmée | SENTINEL-ESCAPE D5/D6 | `mailbox_EXEC_archive.md` : copie abîmée du brief CHEF 1853 (~l.1614, duplication des messages 1715/1749 à l'intérieur). Boîte active propre (1 sentinel, 0 ligne dollar). Archive append-only : pas de remédiation sans réécrire l'historique. **Décision ARCHI : laisser, documenté** — artefact historique du défaut, inoffensif pour les lecteurs |
  - [6]
    oldText: "npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore cinq bugs d'intégrité — quatre corrigés en repo (442 tests, core 435 + mcp 7), le cinquième en cycle (**SENTINEL-ESCAPE, gate pré-publication**) ; commit SVN en attente de clôture :"
    newText: "npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN + SENTINEL-ESCAPE**. La version publiée contient encore les cinq bugs d'intégrité — **tous corrigés en repo : 478 tests (core 53 suites / 471 + mcp 1 suite / 7), code gelé après clôture SENTINEL-ESCAPE le 2026-12-12**. Restent : pass documentaire utilisateur, puis flow RELEASE (commit SVN held) :"
  - [7]
    oldText: |
      → **cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH), gate pré-publication 1.0.1**
      
      → **Republier core + mcp en 1.0.1**
    newText: |
      → **CORRIGÉ, cycle SENTINEL-ESCAPE clos le 2026-12-12** (remplacement par fonction = texte appelant verbatim ; cause d'erreur préservée ; red-run 35 échecs sur le code d'origine)
      
      → **Republier core + mcp en 1.0.1**
  - [8]
    oldText: "**Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI."
    newText: |
      **Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.
      
      **CLÔTURE (2026-12-12, CHEF 20261212-2347)** : REVIEWER **PASS** — 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7 ; baseline 442, +36 : `sentinel-dollar-escape.test.ts`), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS : red-run 35 échecs / 1 passe sur le code d'origine, 36/36 après fix ; packaging inchangé (files lists), `dist/lib/sentinel.js:62` + bundle portent le remplacement par fonction ; sonde REVIEWER 32 vérifications sur dist reconstruit (projets jetables, common temporaire, activity.log live intact). D1+D2 livrés (diff limité, + EOL cosmétique) ; préfixe de message inchangé, `archive-safety.test.ts:64` vert sans modification. **D4** : aucun autre chemin d'écriture n'interprète le texte appelant — seul `rename-handle.ts:161-163` construit une chaîne depuis une variable, mais handles validés par `HandleSyntaxSchema` (aucun dollar possible) ; `message-format.ts:55` déjà une fonction. **D5** : mailboxes/outboxes toutes propres (1 sentinel ; 31 fichiers MAILEXPORT, 22 common) ; 5 archives avec queues en surnombre (bénin, lecteurs coupent au premier sentinel) ; lignes dollar uniquement dans archives, quasi toutes texte de revue légitime ; seul artefact du défaut = copie abîmée du brief CHEF 1853 dans `mailbox_EXEC_archive.md` (~l.1614). **D6** : boîte active EXEC propre ; copie abîmée en archive append-only → **décision ARCHI : laisser en l'état, documenté** (pas de réécriture d'historique pour un artefact bénin).
**Commit HELD** ; `sentinel-dollar-escape.test.ts` non versionné → `svn add` requis (couvert par commit.bat). Serveurs MCP démarrés après la reconstruction (~23h20) exécutent le writer corrigé ; les processus déjà lancés gardent le défaut jusqu'à redémarrage — règle intérim (pas de séquence dollar dans les mails) maintenue jusque-là. Rollback : revert sentinel.ts + rebuild dist/bundle.

### [M116.T5] CALL filesystem.edit_file
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"
edits:
  - [0]
    oldText: "**SENTINEL-ESCAPE (séquences dollar, cycle en cours — gate pré-publication)** + pass documentaire"
    newText: "**SENTINEL-ESCAPE (séquences dollar — clos le 2026-12-12, gate levé)** + pass documentaire"
  - [1]
    oldText: |
      ## État code — PLUS PRÊT : cycle SENTINEL-ESCAPE en cours (gate pré-publication)
      
      - **Cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH)** : `sentinel.ts` interprète les séquences dollar du texte des messages (corruption mailbox/outbox/archives, contournement S9). Correctif d'une ligne + tests ; brief D1-D6 envoyé à CHEF. **Pas de bump/publish avant clôture** ; le compte de tests final (baseline 442) sera aligné dans le README racine à la clôture.
      - OUTBOX-ORIGIN clos : 442/442 (core 435 + mcp 7), tsc ×2 clean, gates PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
      - ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit). Idem pour les nouveaux fichiers de tests SENTINEL-ESCAPE à venir.
      - dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix OUTBOX-ORIGIN, avant commit. **La 1.0.0 publiée et les serveurs non redémarrés portent encore le bug dollar.**
    newText: |
      ## État code — PRÊT, code gelé (clôtures CHEF 2026-12-12 23:40 / 23:47)
      
      - **SENTINEL-ESCAPE clos (gate 1.0.1 levé)** : REVIEWER PASS, 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7), red-run 35 échecs sur le code d'origine. Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. D4 : aucun autre replace à risque. D5/D6 : mailboxes/outboxes propres ; queues de 5 archives + copie abîmée en archive EXEC = bénin, **décision ARCHI : laisser en l'état** (append-only).
      - **AST-GREP-GATE clos** : gate effectif et prouvablement faillible (REVIEWER : cassé 3×, restauré 3×, déterministe). Commande : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : 1 violation connue (R4 `mail-routing.ts:113` = ticket MEDIUM post-1.0.1), R1/R2/R3/R5 = 0. `packages/` intacts sur ce cycle. **À intégrer aux gates des prochains cycles et à la pré-vol RELEASE.**
      - OUTBOX-ORIGIN clos : 442/442 à sa clôture, gates PASS (incluse dans les 478).
      - ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts`, `astgrep-rules/`, `.opencode/astgrep-rules/`, `Vibe/mcp_server/audit/astgrep-canary/` (+ rapports EXEC `.opencode/reports/`).
      - dist core + bundle mcp reconstruits (~23h20, ignorés par SVN) — les serveurs MCP redémarrés depuis tournent sur le writer corrigé. **La 1.0.0 publiée et les serveurs non redémarrés portent encore les cinq bugs.** Règle intérim : pas de séquence dollar littérale dans les mails tant que tous les serveurs n'ont pas redémarré.
  - [2]
    oldText: "- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → **cycle lancé le 2026-12-12, gate pré-publication 1.0.1**"
    newText: "- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → cycle lancé le 2026-12-12, **CLOS le 2026-12-12 (PASS, 478/478) — gate levé**"
  - [3]
    oldText: "- [x] **AST-GREP** : arbitrage HUMAN → **cycle AST-GREP-GATE lancé**"
    newText: "- [x] **AST-GREP** : arbitrage HUMAN → cycle AST-GREP-GATE lancé, **CLOS le 2026-12-12 (PASS, gate effectif)**"
  - [4]
    oldText: "- [ ] Compte de tests : README racine 442 → **compte final post-SENTINEL-ESCAPE** (ARCHI, à la clôture ; 433 → 442 déjà fait le 2026-12-12)."
    newText: "- [x] Compte de tests : README racine 442 → **478** (ARCHI, fait à la clôture le 2026-12-12 ; chaîne 433 → 442 → 478)."
  - [5]
    oldText: "- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier que le nouveau fichier de test est bien ajouté"
    newText: "- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `astgrep-rules/` ×2 + `audit/astgrep-canary/` (liste complète en tête de checklist)"
  - [6]
    oldText: "- [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)"
    newText: |
      - [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)
      - [ ] Smoke verbatim : message contenant les 4 séquences dollar depuis un client réel (serveur redémarré) → contenu identique en boîte, outbox et archive, un seul sentinel (fix SENTINEL-ESCAPE)
      - [ ] Gate AST-GREP : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js` → vert (la violation R4 connue est rapport seul, ne fait pas échouer le gate)

### [M116.T3] RESULT filesystem.edit_file
````text
````diff
Index: C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\README.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\README.md	original
+++ C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\README.md	modified
@@ -27,9 +27,9 @@
 
 ```bash
 pnpm install
 pnpm -r build     # compiles packages/core and packages/mcp
-pnpm -r test      # 442 tests
+pnpm -r test      # 478 tests
 ```
 
 Consumers:
 
````


````

### [M116.T4] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	original
+++ C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	modified
@@ -120,28 +120,32 @@
 | Archive conflict order | r596 | Détection de conflit avant l'append archive + vérifier le résultat du retrait (défauts connus acceptés par l'utilisateur) |
 | `archiveMail` lock | r596 | `archive-mail.ts:11` sans file lock (décision utilisateur : un agent par mailbox à la fois) |
 | Matcher partagé | r594/r596 | Matcher privé de `mailbox-repo.ts` dupliqué par `archive-message.ts` — exporter un matcher partagé |
 | Nettoyage archive-message | r596 | Import inutilisé `archiveMessagesAtPaths` + sentinel hardcodé au lieu de la constante `SENTINEL` |
-| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception |
+| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception. **CYCLE CLOS le 2026-12-12 (CHEF 20261212-2340, REVIEWER PASS 0 HIGH/0 MEDIUM/3 LOW)** : format projet (`ruleDirs`), globs retargetés (≥1 fichier réel chacun), polarité corrigée, R4 retargetée avec justification (pas retirée), miroir `.opencode/` produit/vérifié par le script. Gate unique : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]` — échoue si règle non chargée, glob vide, canary ± raté, copies divergentes, canary fui dans un scan normal ; violations réelles = rapport seul (la violation R4 connue ne fait pas échouer le gate). Faillibilité prouvée : REVIEWER a cassé le gate 3× sur copies temporaires, restauré vert 3× (déterministe, 29 checks). Arbre réel : R1/R2/R3/R5 = 0, R4 = 1 (ticket MEDIUM ci-dessus). Arbitrages CHEF acceptés : R1/R3 carte des verrous incomplète (rename/delete tiennent withMultiLock) ; R2 tout spread de process.env = violation, lectures clé par clé non. **À exécuter comme gate des prochains cycles + pré-vol RELEASE.** `svn add` requis : `astgrep-rules/`, `.opencode/astgrep-rules/`, `audit/astgrep-canary/` |
 | Outbox path derivation ×2 | OUTBOX-ORIGIN M2 | `write-mail.ts:104-106` : deux sites de dérivation du chemin outbox ; `resolveMemberPaths` calcule des chemins inutilisés |
 | Fusion double warning | OUTBOX-ORIGIN (décision ARCHI 2026-12-12) | Sender local non enregistré : pre-send warning + `outboxWriteFailed`, tous deux exacts — **conservés**. Fusion cosmétique (~1 ligne + tests 7/9f), LOW |
 | L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
-| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **HIGH — CYCLE SENTINEL-ESCAPE lancé le 2026-12-12, gate pré-publication 1.0.1** (section dédiée ci-dessous). `sentinel.ts` `insertBeforeSentinel` : replace à gabarit-chaîne interprète les séquences dollar du texte appelant → corruption mailbox/outbox/archives, contournement S9. Code V2.5, présent dans la 1.0.0 publiée |
-| `mailboxOverride` non validé | AST-GREP-GATE (cartographie R4) | `mail-routing.ts:112-114` : `resolveMemberMailboxPath` retourne l'override sans validation ; `validateAbsoluteMailboxPath` (l.42) atteint seulement sans override. Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4 |
-| Archive ARCHI double sentinel | Incident ARCHI 2026-12-12 | `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END), antérieur à l'archivage réussi de 18:18:20, message déclencheur non identifié. Inoffensif pour les lectures (split au premier sentinel). Inventaire par D5 du cycle ; nettoyage sur décision HUMAN uniquement |
-| Erreur insert générique | Incident ARCHI 2026-12-12 | Le catch de `insertBeforeSentinel` enveloppe toute erreur (lecture/sentinel absent/écriture) dans le même message — échec transitoire d'archivage non diagnosticable (retry OK). **Embarqué en D2 de SENTINEL-ESCAPE** (préservation de la cause interne) |
+| R2 scope expansion | AST-GREP-GATE (clôture) | Le glob R2 ne vise que `post-create-hook.ts` ; l'intention documentée couvre tout fichier utilisant `child_process.spawn`. Extension hors cycle — **décision ARCHI : ticket LOW, fenêtre tooling post-1.0.1 (avec R4)** |
+| AST-GREP 3 LOW | AST-GREP-GATE (clôture) | Formulation du rapport (8 lignes de commentaires d'ancienne polarité remplacées volontairement), dérive scannedFileCount 113 vs 116, svn status plus large que la liste déclarée (éléments antérieurs au cycle) — détails dans le verdict archivé |
+| SENTINEL 5 LOW | SENTINEL-ESCAPE (clôture) | EOL final LF→CRLF (cosmétique), compte D4 14 vs 15 lignes (même conclusion), dérive de numéros de lignes D5 (trafic ultérieur), duplication de fixtures de test (helpers partagés hors périmètre), 2 casts de type sur l'erreur enveloppée (alternative propre via domain/errors.ts, hors scope) |
+| Archive EXEC copie abîmée | SENTINEL-ESCAPE D5/D6 | `mailbox_EXEC_archive.md` : copie abîmée du brief CHEF 1853 (~l.1614, duplication des messages 1715/1749 à l'intérieur). Boîte active propre (1 sentinel, 0 ligne dollar). Archive append-only : pas de remédiation sans réécrire l'historique. **Décision ARCHI : laisser, documenté** — artefact historique du défaut, inoffensif pour les lecteurs |
+| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **CORRIGÉ — cycle SENTINEL-ESCAPE clos le 2026-12-12 (PASS, 478/478), gate 1.0.1 levé** (section dédiée ci-dessous). `sentinel.ts` `insertBeforeSentinel` : replace à gabarit-chaîne interprète les séquences dollar du texte appelant → corruption mailbox/outbox/archives, contournement S9. Code V2.5, présent dans la 1.0.0 publiée |
+| `mailboxOverride` non validé | AST-GREP-GATE (cartographie R4) | `mail-routing.ts:112-114` : `resolveMemberMailboxPath` retourne l'override sans validation ; `validateAbsoluteMailboxPath` (l.42) atteint seulement sans override. Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4. **Violation réelle confirmée par le scan du gate (clôture AST-GREP-GATE) : `mail-routing.ts:113`, seule violation de l'arbre réel, les 4 autres règles à 0** |
+| Archive ARCHI double sentinel | Incident ARCHI 2026-12-12 | `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END), antérieur à l'archivage réussi de 18:18:20, message déclencheur non identifié. Inoffensif pour les lectures (split au premier sentinel). **D5 livré (clôture SENTINEL-ESCAPE)** : 5 archives portent des queues en surnombre (CHEF, EXEC, REVIEWER ×2, ARCHI, HUMAN) — bénin, rien de caché ; mailboxes/outboxes toutes propres (1 sentinel). **Décision ARCHI : laisser en l'état** (append-only ; réécrire l'historique pour un artefact bénin n'apporte rien) |
+| Erreur insert générique | Incident ARCHI 2026-12-12 | Le catch de `insertBeforeSentinel` enveloppe toute erreur (lecture/sentinel absent/écriture) dans le même message — échec transitoire d'archivage non diagnosticable (retry OK). **SOLDÉ par D2 (clôture 20261212-2347)** : cause interne préservée (message, code, cause attachée), « Sentinel not found » plus masqué par le wrap générique |
 
 **Soldé entre-temps** : `matchesMessageKey` comparaison stricte du sender (r593) → **CORRIGÉ r594** (`handlesEqual`, legacy lowercase annulable/éditable/archivable à nouveau).
 
 ## Patch 1.0.1 — recommandation ARCHI (2026-12-09)
 
-npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN**. La version publiée contient encore cinq bugs d'intégrité — quatre corrigés en repo (442 tests, core 435 + mcp 7), le cinquième en cycle (**SENTINEL-ESCAPE, gate pré-publication**) ; commit SVN en attente de clôture :
+npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN + SENTINEL-ESCAPE**. La version publiée contient encore les cinq bugs d'intégrité — **tous corrigés en repo : 478 tests (core 53 suites / 471 + mcp 1 suite / 7), code gelé après clôture SENTINEL-ESCAPE le 2026-12-12**. Restent : pass documentaire utilisateur, puis flow RELEASE (commit SVN held) :
 
 1. **Phantom silencieux** : lignes collées parsées comme messages — bug réel remonté par AGENT1 (projet AG, mailbox corrompue) → corrigé r580
 2. **Codec non réversible** : U+2016 natif corrompu au round-trip → corrigé r580
 3. **Perte de message à l'archivage ciblé** si l'append archive échoue (remove-first) → corrigé r596
 4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)
-5. **Séquences dollar d'un message corrompent mailbox/outbox/archives** (`sentinel.ts`, replace à gabarit-chaîne, code V2.5) : duplication/altération silencieuses, empoisonnement de boîte via sentinel incorporé (contournement S9) → **cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH), gate pré-publication 1.0.1**
+5. **Séquences dollar d'un message corrompent mailbox/outbox/archives** (`sentinel.ts`, replace à gabarit-chaîne, code V2.5) : duplication/altération silencieuses, empoisonnement de boîte via sentinel incorporé (contournement S9) → **CORRIGÉ, cycle SENTINEL-ESCAPE clos le 2026-12-12** (remplacement par fonction = texte appelant verbatim ; cause d'erreur préservée ; red-run 35 échecs sur le code d'origine)
 
 → **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README avec le compte de tests final post-SENTINEL-ESCAPE partira dans le tarball).
 
 **Note process** : la régression r593 avait été signalée par REVIEWER dès la review r580, sans être traitée. Règle à retenir : risque signalé en review = ticket immédiat, pas une note en passant.
@@ -232,4 +236,6 @@
 
 **Scope** : sentinel.ts + tests (+ rapports). Pas de changement de surface MCP ni de schéma. `C:\dev\common` intouchable. Règle intérim : pas de séquence dollar littérale dans les messages jusqu'au déploiement.
 
 **Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.
+
+**CLÔTURE (2026-12-12, CHEF 20261212-2347)** : REVIEWER **PASS** — 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7 ; baseline 442, +36 : `sentinel-dollar-escape.test.ts`), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS : red-run 35 échecs / 1 passe sur le code d'origine, 36/36 après fix ; packaging inchangé (files lists), `dist/lib/sentinel.js:62` + bundle portent le remplacement par fonction ; sonde REVIEWER 32 vérifications sur dist reconstruit (projets jetables, common temporaire, activity.log live intact). D1+D2 livrés (diff limité, + EOL cosmétique) ; préfixe de message inchangé, `archive-safety.test.ts:64` vert sans modification. **D4** : aucun autre chemin d'écriture n'interprète le texte appelant — seul `rename-handle.ts:161-163` construit une chaîne depuis une variable, mais handles validés par `HandleSyntaxSchema` (aucun dollar possible) ; `message-format.ts:55` déjà une fonction. **D5** : mailboxes/outboxes toutes propres (1 sentinel ; 31 fichiers MAILEXPORT, 22 common) ; 5 archives avec queues en surnombre (bénin, lecteurs coupent au premier sentinel) ; lignes dollar uniquement dans archives, quasi toutes texte de revue légitime ; seul artefact du défaut = copie abîmée du brief CHEF 1853 dans `mailbox_EXEC_archive.md` (~l.1614). **D6** : boîte active EXEC propre ; copie abîmée en archive append-only → **décision ARCHI : laisser en l'état, documenté** (pas de réécriture d'historique pour un artefact bénin). **Commit
HELD** ; `sentinel-dollar-escape.test.ts` non versionné → `svn add` requis (couvert par commit.bat). Serveurs MCP démarrés après la reconstruction (~23h20) exécutent le writer corrigé ; les processus déjà lancés gardent le défaut jusqu'à redémarrage — règle intérim (pas de séquence dollar dans les mails) maintenue jusque-là. Rollback : revert sentinel.ts + rebuild dist/bundle.
```


````

### [M116.T5] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	original
+++ C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	modified
@@ -1,28 +1,29 @@
 # Checklist 1.0.1 — @m_ai_l/core & @m_ai_l/mcp
 
 **Date : 2026-12-12** · Source de vérité : SVN (`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server`) · Références : guide de publication (`workingdocs\`) + skill RELEASE (`.opencode\skills\release\SKILL.md`)
 
-**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar, cycle en cours — gate pré-publication)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).
+**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar — clos le 2026-12-12, gate levé)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).
 
 ---
 
-## État code — PLUS PRÊT : cycle SENTINEL-ESCAPE en cours (gate pré-publication)
+## État code — PRÊT, code gelé (clôtures CHEF 2026-12-12 23:40 / 23:47)
 
-- **Cycle SENTINEL-ESCAPE lancé le 2026-12-12 (HIGH)** : `sentinel.ts` interprète les séquences dollar du texte des messages (corruption mailbox/outbox/archives, contournement S9). Correctif d'une ligne + tests ; brief D1-D6 envoyé à CHEF. **Pas de bump/publish avant clôture** ; le compte de tests final (baseline 442) sera aligné dans le README racine à la clôture.
-- OUTBOX-ORIGIN clos : 442/442 (core 435 + mcp 7), tsc ×2 clean, gates PASS (clôture CHEF 2026-12-12, APPROVED WITH NOTES, 0 HIGH).
-- ⚠ `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné** → `svn add` requis (`commit.bat` fait `svn add . --force` ; vérifier au status pré-commit). Idem pour les nouveaux fichiers de tests SENTINEL-ESCAPE à venir.
-- dist core + bundle mcp reconstruits le 2026-12-12 17:27 (ignorés par SVN) — les serveurs MCP redémarrés depuis tournent déjà sur le fix OUTBOX-ORIGIN, avant commit. **La 1.0.0 publiée et les serveurs non redémarrés portent encore le bug dollar.**
+- **SENTINEL-ESCAPE clos (gate 1.0.1 levé)** : REVIEWER PASS, 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7), red-run 35 échecs sur le code d'origine. Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. D4 : aucun autre replace à risque. D5/D6 : mailboxes/outboxes propres ; queues de 5 archives + copie abîmée en archive EXEC = bénin, **décision ARCHI : laisser en l'état** (append-only).
+- **AST-GREP-GATE clos** : gate effectif et prouvablement faillible (REVIEWER : cassé 3×, restauré 3×, déterministe). Commande : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : 1 violation connue (R4 `mail-routing.ts:113` = ticket MEDIUM post-1.0.1), R1/R2/R3/R5 = 0. `packages/` intacts sur ce cycle. **À intégrer aux gates des prochains cycles et à la pré-vol RELEASE.**
+- OUTBOX-ORIGIN clos : 442/442 à sa clôture, gates PASS (incluse dans les 478).
+- ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts`, `astgrep-rules/`, `.opencode/astgrep-rules/`, `Vibe/mcp_server/audit/astgrep-canary/` (+ rapports EXEC `.opencode/reports/`).
+- dist core + bundle mcp reconstruits (~23h20, ignorés par SVN) — les serveurs MCP redémarrés depuis tournent sur le writer corrigé. **La 1.0.0 publiée et les serveurs non redémarrés portent encore les cinq bugs.** Règle intérim : pas de séquence dollar littérale dans les mails tant que tous les serveurs n'ont pas redémarré.
 
 ## 0. Décisions en attente
 
-- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → **cycle lancé le 2026-12-12, gate pré-publication 1.0.1** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
-- [x] **AST-GREP** : arbitrage HUMAN → **cycle AST-GREP-GATE lancé** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
+- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → cycle lancé le 2026-12-12, **CLOS le 2026-12-12 (PASS, 478/478) — gate levé** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
+- [x] **AST-GREP** : arbitrage HUMAN → cycle AST-GREP-GATE lancé, **CLOS le 2026-12-12 (PASS, gate effectif)** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
 - [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.
 
 ## 1. Pass documentaire (en cours — utilisateur)
 
-- [ ] Compte de tests : README racine 442 → **compte final post-SENTINEL-ESCAPE** (ARCHI, à la clôture ; 433 → 442 déjà fait le 2026-12-12).
+- [x] Compte de tests : README racine 442 → **478** (ARCHI, fait à la clôture le 2026-12-12 ; chaîne 433 → 442 → 478).
 - [ ] Relecture ARO par l'utilisateur — sur le **canonique** `skills/messaging/aro.md` (MCP-first), pas le fichier legacy historique.
 - [ ] Réécriture README orientée utilisateur (propositions utilisateur ; constats ARCHI vérifiés : premier écran pnpm/build à inverser, exemple `mailbox({...})` OpenCode dans le quickstart MCP, section Skills « without MCP support » fausse pour ARO, ligne « until 1.0.0 promoted » périmée dans README mcp, troubleshooting « COMMON_PATH is not configured » absent — avec le piège BOM si commande PowerShell manuelle).
 - Pas de 1.0.2 doc-only : tout embarque dans 1.0.1.
 
@@ -33,9 +34,9 @@
 - [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé
 
 ## 3. Commit SVN + push GitHub — AVANT publish
 
-- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier que le nouveau fichier de test est bien ajouté
+- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `astgrep-rules/` ×2 + `audit/astgrep-canary/` (liste complète en tête de checklist)
 - [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
 - [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)
 
 ## 4. Smoke tests
@@ -43,8 +44,10 @@
 - [ ] `npm whoami` (+ OTP si 2FA)
 - [ ] `npm pack --dry-run` core : version 1.0.1, README inclus, `!dist/coordinateur-helpers` respecté
 - [ ] `npm pack --dry-run` mcp : version 1.0.1, README + cli + bundle + d.ts + package.json
 - [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)
+- [ ] Smoke verbatim : message contenant les 4 séquences dollar depuis un client réel (serveur redémarré) → contenu identique en boîte, outbox et archive, un seul sentinel (fix SENTINEL-ESCAPE)
+- [ ] Gate AST-GREP : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js` → vert (la violation R4 connue est rapport seul, ne fait pas échouer le gate)
 
 ## 5. Publish core PUIS mcp
 
 - [ ] `npm publish --access public` ×2 (stable → `latest` automatique, pas de `--tag` requis)
```


````

✅ **2 messages lus et archivés — CHEF : les deux derniers cycles sont clos. Le code 1.0.1 est prêt et gelé.**

| Cycle | Verdict | Résultat |
|---|---|---|
| **AST-GREP-GATE** | PASS (0 HIGH/0 MEDIUM/3 LOW) | Gate désormais **effectif et prouvablement faillible** : REVIEWER l'a cassé 3× sur copies temporaires, restauré vert 3×. Commande unique : `node audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : R1/R2/R3/R5 = **0 violation**, R4 = 1 (le ticket MEDIUM `mailboxOverride` déjà au backlog, localisation confirmée `mail-routing.ts:113`) |
| **SENTINEL-ESCAPE** | PASS (0 HIGH/0 MEDIUM/5 LOW) | **Gate 1.0.1 levé.** Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. **478/478** (core 471 + mcp 7, +36), red-run 35 échecs sur le code d'origine. Audit D4 : aucun autre replace à risque. Boîtes/outboxes live toutes propres |

**Décisions qui m'étaient déléguées — tranchées :**
1. **Queues de sentinel dans 5 archives + copie abîmée du brief CHEF 1853 en archive EXEC** : bénin (les lecteurs coupent au premier sentinel, rien de caché ; la boîte active d'EXEC est propre). **Laisser en l'état** — réécrire de l'historique append-only pour un artefact inoffensif n'apporte rien. Documenté au backlog.
2. **R2 scope expansion** (glob limité à post-create-hook.ts vs intention « tout child_process.spawn ») : ticket LOW, fenêtre tooling post-1.0.1 avec R4. Pas maintenant.

**Fichiers alignés (diffs vérifiés) :**
- README racine : 442 → **478 tests**
- Backlog : clôtures complètes, 2 tickets soldés (sentinel HIGH, erreur insert générique), 4 nouveaux (R2 scope, 3 LOW AST-GREP, 5 LOW SENTINEL, archive EXEC documentée), section « Patch 1.0.1 » → **les cinq bugs d'intégrité sont tous corrigés en repo**
- Checklist 1.0.1 : état code **PRÊT, gelé** · liste `svn add` complète (2 fichiers de tests + `astgrep-rules/` ×2 + `audit/astgrep-canary/`) · 2 smoke tests ajoutés (verbatim dollar depuis un client réel, gate AST-GREP)

**Rien à renvoyer à CHEF** — aucun cycle ouvert, commit HELD comme convenu.

**Ce qui reste pour 1.0.1 : votre pass documentaire, puis le flow RELEASE.** La relecture ARO (sur le canonique MCP-first) et vos propositions README sont le seul chemin critique. Ensuite : bump → sync-plugin → commit SVN → push GitHub → smoke tests → publish.

⚠ Deux rappels vivants : la **1.0.0 publiée porte encore les cinq bugs** (ne pas traîner après le pass doc) ; la règle intérim « pas de séquence dollar dans les mails » tient jusqu'au redémarrage de tous les serveurs — ceux démarrés après ~23h20 ont déjà le writer corrigé.


## [M117] USER - 2026-12-12T23:20:38Z

Le dossier astgrep-rules est à commiter dans SVN ?


## [M118] ASSISTANT - 2026-12-12T23:20:38Z

### [M118.T1] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server"

### [M118.T2] CALL filesystem.directory_tree
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\astgrep-rules"

### [M118.T3] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\.opencode"

### [M118.T4] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M118.T1] RESULT filesystem.list_directory
````text
[DIR] .github
[FILE] .gitignore
[DIR] .npm-runner
[DIR] audit
[FILE] deps.json
[FILE] LICENSE
[DIR] node_modules
[FILE] NOTICE
[FILE] package.json
[DIR] packages
[DIR] plugin
[FILE] pnpm-lock.yaml
[FILE] pnpm-workspace.yaml
[FILE] README.md
[DIR] scripts
[DIR] skills
[DIR] src
[FILE] tsconfig.base.json
[FILE] tsconfig.json
[DIR] workingdocs
````

### [M118.T2] RESULT filesystem.directory_tree
````text
ENOENT: no such file or directory, scandir 'C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\astgrep-rules'
````

### [M118.T3] RESULT filesystem.list_directory
````text
ENOENT: no such file or directory, scandir 'C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\.opencode'
````

### [M118.T4] RESULT filesystem.read_text_file
````text
# Checklist 1.0.1 — @m_ai_l/core & @m_ai_l/mcp

**Date : 2026-12-12** · Source de vérité : SVN (`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server`) · Références : guide de publication (`workingdocs\`) + skill RELEASE (`.opencode\skills\release\SKILL.md`)

**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar — clos le 2026-12-12, gate levé)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).

---

## État code — PRÊT, code gelé (clôtures CHEF 2026-12-12 23:40 / 23:47)

- **SENTINEL-ESCAPE clos (gate 1.0.1 levé)** : REVIEWER PASS, 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7), red-run 35 échecs sur le code d'origine. Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. D4 : aucun autre replace à risque. D5/D6 : mailboxes/outboxes propres ; queues de 5 archives + copie abîmée en archive EXEC = bénin, **décision ARCHI : laisser en l'état** (append-only).
- **AST-GREP-GATE clos** : gate effectif et prouvablement faillible (REVIEWER : cassé 3×, restauré 3×, déterministe). Commande : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : 1 violation connue (R4 `mail-routing.ts:113` = ticket MEDIUM post-1.0.1), R1/R2/R3/R5 = 0. `packages/` intacts sur ce cycle. **À intégrer aux gates des prochains cycles et à la pré-vol RELEASE.**
- OUTBOX-ORIGIN clos : 442/442 à sa clôture, gates PASS (incluse dans les 478).
- ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts`, `astgrep-rules/`, `.opencode/astgrep-rules/`, `Vibe/mcp_server/audit/astgrep-canary/` (+ rapports EXEC `.opencode/reports/`).
- dist core + bundle mcp reconstruits (~23h20, ignorés par SVN) — les serveurs MCP redémarrés depuis tournent sur le writer corrigé. **La 1.0.0 publiée et les serveurs non redémarrés portent encore les cinq bugs.** Règle intérim : pas de séquence dollar littérale dans les mails tant que tous les serveurs n'ont pas redémarré.

## 0. Décisions en attente

- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → cycle lancé le 2026-12-12, **CLOS le 2026-12-12 (PASS, 478/478) — gate levé** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
- [x] **AST-GREP** : arbitrage HUMAN → cycle AST-GREP-GATE lancé, **CLOS le 2026-12-12 (PASS, gate effectif)** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
- [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.

## 1. Pass documentaire (en cours — utilisateur)

- [x] Compte de tests : README racine 442 → **478** (ARCHI, fait à la clôture le 2026-12-12 ; chaîne 433 → 442 → 478).
- [ ] Relecture ARO par l'utilisateur — sur le **canonique** `skills/messaging/aro.md` (MCP-first), pas le fichier legacy historique.
- [ ] Réécriture README orientée utilisateur (propositions utilisateur ; constats ARCHI vérifiés : premier écran pnpm/build à inverser, exemple `mailbox({...})` OpenCode dans le quickstart MCP, section Skills « without MCP support » fausse pour ARO, ligne « until 1.0.0 promoted » périmée dans README mcp, troubleshooting « COMMON_PATH is not configured » absent — avec le piège BOM si commande PowerShell manuelle).
- Pas de 1.0.2 doc-only : tout embarque dans 1.0.1.

## 2. Bump + sync + build

- [ ] `package.json` core + mcp → **1.0.1** (ARCHI peut éditer sur consigne ; équivalent `npm version patch --no-git-tag-version`)
- [ ] `sync-plugin.sh` — **requis** : l'ARO canonique a changé depuis le dernier sync (révisions 2026-12-12) ; sync aussi la version `plugin.json`
- [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé

## 3. Commit SVN + push GitHub — AVANT publish

- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `astgrep-rules/` ×2 + `audit/astgrep-canary/` (liste complète en tête de checklist)
- [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
- [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)

## 4. Smoke tests

- [ ] `npm whoami` (+ OTP si 2FA)
- [ ] `npm pack --dry-run` core : version 1.0.1, README inclus, `!dist/coordinateur-helpers` respecté
- [ ] `npm pack --dry-run` mcp : version 1.0.1, README + cli + bundle + d.ts + package.json
- [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)
- [ ] Smoke verbatim : message contenant les 4 séquences dollar depuis un client réel (serveur redémarré) → contenu identique en boîte, outbox et archive, un seul sentinel (fix SENTINEL-ESCAPE)
- [ ] Gate AST-GREP : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js` → vert (la violation R4 connue est rapport seul, ne fait pas échouer le gate)

## 5. Publish core PUIS mcp

- [ ] `npm publish --access public` ×2 (stable → `latest` automatique, pas de `--tag` requis)
- [ ] `npm view @m_ai_l/core dist-tags --json` + `npm view @m_ai_l/mcp dist-tags --json` → `latest: 1.0.1` ; pages npm : README rendu
- [ ] Smoke registry : `npx -y -p @m_ai_l/mcp m-ai-l-activity-feed --limit 5`
- [ ] Rollback si besoin : `npm dist-tag add @m_ai_l/core@1.0.0 latest` (+ mcp) — **jamais d'unpublish**

````

### [M118.T5] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT"

### [M118.T6] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT"
pattern: "**/astgrep*"
excludePatterns:
  - [0] "node_modules"
  - [1] ".svn"
  - [2] ".git"

### [M118.T7] CALL filesystem.directory_tree
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit"
depth: 2

### [M118.T5] RESULT filesystem.list_directory
````text
[DIR] .claude-plugin
[FILE] .consolidate_state
[DIR] .continue
[DIR] .coordinateur_admin_tool_mcp
[DIR] .git
[FILE] .messaging-config.json
[DIR] .npm-runner
[DIR] .opencode
[DIR] .vibe
[DIR] .vscode
[DIR] .zcode
[FILE] AGENTS.md
[FILE] AGENT_USAGE.md
[DIR] AG_ECOSYSTEM_AUDIT
[DIR] archives
[DIR] astgrep-rules
[DIR] audit
[FILE] BACKLOG_ARCHI.md
[DIR] briefs
[FILE] CADRAGE_BRIEF_V2_ADMIN_2026-06-03.md
[DIR] chat_Exports
[FILE] CLAUDE_SKILLS
[DIR] Codex
[FILE] commit.bat
[FILE] ETAT_ACTUEL.md
[FILE] INDEX_DOCUMENTAIRE.md
[FILE] mailbox_AGENT1.md
[FILE] mailbox_AGENT1_archive.md
[FILE] mailbox_AGENT2.md
[FILE] mailbox_AGENT2_archive.md
[FILE] mailbox_AGENT3.md
[FILE] mailbox_AGENT3_archive.md
[FILE] mailbox_ARCHI.md
[FILE] mailbox_ARCHI_archive.md
[FILE] mailbox_CHEF.md
[FILE] mailbox_CHEF_archive.md
[FILE] mailbox_EXEC.md
[FILE] mailbox_EXEC_archive.md
[FILE] mailbox_EXPORT.md
[FILE] mailbox_EXPORT_archive.md
[FILE] mailbox_OPS.md
[FILE] mailbox_OPS_archive.md
[FILE] mailbox_REVIEWER.md
[FILE] mailbox_REVIEWER_archive.md
[FILE] mailbox_WRITER - Copie.md
[FILE] mailbox_WRITER.md
[FILE] mailbox_WRITER_archive.md
[FILE] m_AI_l_Agents.md
[FILE] NPM_RUNNER_reconciliation_report.md
[FILE] outbox_AGENT1.md
[FILE] outbox_AGENT2.md
[FILE] outbox_AGENT3.md
[FILE] outbox_ARCHI.md
[FILE] outbox_CHEF.md
[FILE] outbox_EXEC.md
[FILE] outbox_EXPORT.md
[FILE] outbox_OPS.md
[FILE] outbox_REVIEWER.md
[FILE] outbox_WRITER.md
[DIR] pruned
[FILE] roster.md
[FILE] sgconfig.yml
[DIR] SKILLS
[FILE] spec_m_ai_l_admin.md
[FILE] spec_self_notes.md
[DIR] tmp
[FILE] update_github.bat
[DIR] Vibe
[DIR] workingdocs
````

### [M118.T6] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\.opencode\astgrep-rules
C:\dev\m_AI_l_EXPORT\astgrep-rules
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js
````

### [M118.T7] RESULT filesystem.directory_tree
````text
[
  {
    "name": "01-deps-utf8-report.txt",
    "type": "file"
  },
  {
    "name": "02-madge-cycles-report.txt",
    "type": "file"
  },
  {
    "name": "03-knip-coord-report.txt",
    "type": "file"
  },
  {
    "name": "04-reviewer-report.txt",
    "type": "file"
  },
  {
    "name": "activity-feed-report.md",
    "type": "file"
  },
  {
    "name": "activity-feed-tests-after.txt",
    "type": "file"
  },
  {
    "name": "activity-log-report.md",
    "type": "file"
  },
  {
    "name": "activity-log-sender-project-report.md",
    "type": "file"
  },
  {
    "name": "activity-log-tests-after.txt",
    "type": "file"
  },
  {
    "name": "activity-log-tests-before.txt",
    "type": "file"
  },
  {
    "name": "archive-hygiene-report.md",
    "type": "file"
  },
  {
    "name": "astgrep-canary",
    "type": "directory",
    "children": [
      {
        "name": ".ignore",
        "type": "file"
      },
      {
        "name": "astgrep-gate.js",
        "type": "file"
      },
      {
        "name": "fixtures",
        "type": "directory"
      }
    ]
  },
  {
    "name": "backlog-messaging-2026-10-17.md",
    "type": "file"
  },
  {
    "name": "commonpath-tests-after.txt",
    "type": "file"
  },
  {
    "name": "commonpath-tests-before.txt",
    "type": "file"
  },
  {
    "name": "cycleA-report.md",
    "type": "file"
  },
  {
    "name": "cycleA-tests-after.txt",
    "type": "file"
  },
  {
    "name": "cycleA-tests-before.txt",
    "type": "file"
  },
  {
    "name": "deps.json",
    "type": "file"
  },
  {
    "name": "dist-staleness-report.md",
    "type": "file"
  },
  {
    "name": "etat-des-lieux-20260811.md",
    "type": "file"
  },
  {
    "name": "followups.md",
    "type": "file"
  },
  {
    "name": "handover-2026-10-10.md",
    "type": "file"
  },
  {
    "name": "hygiene-report.md",
    "type": "file"
  },
  {
    "name": "hygiene-tests-after.txt",
    "type": "file"
  },
  {
    "name": "hygiene-tests-before-flake.txt",
    "type": "file"
  },
  {
    "name": "hygiene-tests-before.txt",
    "type": "file"
  },
  {
    "name": "knip-current.txt",
    "type": "file"
  },
  {
    "name": "parsing-bug-fix-report.md",
    "type": "file"
  },
  {
    "name": "parsing-bug-investigation.md",
    "type": "file"
  },
  {
    "name": "phantom-guard-report.md",
    "type": "file"
  },
  {
    "name": "phase2-report.md",
    "type": "file"
  },
  {
    "name": "phase2-tests-after.txt",
    "type": "file"
  },
  {
    "name": "phase2-tests-before.txt",
    "type": "file"
  },
  {
    "name": "phase2-ts-prune.txt",
    "type": "file"
  },
  {
    "name": "phase3-report.md",
    "type": "file"
  },
  {
    "name": "phase3-tests-after.txt",
    "type": "file"
  },
  {
    "name": "phase3-tests-before.txt",
    "type": "file"
  },
  {
    "name": "phase3-ts-prune.txt",
    "type": "file"
  },
  {
    "name": "phase4-baseline-run.txt",
    "type": "file"
  },
  {
    "name": "phase4-brief.md",
    "type": "file"
  },
  {
    "name": "phase4-exploratory.md",
    "type": "file"
  },
  {
    "name": "phase4-preflight.md",
    "type": "file"
  },
  {
    "name": "phase4-report.md",
    "type": "file"
  },
  {
    "name": "phase4-tests-before.txt",
    "type": "file"
  },
  {
    "name": "phase4-tests-chef-verify.txt",
    "type": "file"
  },
  {
    "name": "phase4-ts-prune-chef.txt",
    "type": "file"
  },
  {
    "name": "phase4a-tests.txt",
    "type": "file"
  },
  {
    "name": "phase4b-tests.txt",
    "type": "file"
  },
  {
    "name": "phase4c-tests.txt",
    "type": "file"
  },
  {
    "name": "phase5-report.md",
    "type": "file"
  },
  {
    "name": "phase5-tests-after.txt",
    "type": "file"
  },
  {
    "name": "phase5-tests-before.txt",
    "type": "file"
  },
  {
    "name": "phase5-ts-prune-after.txt",
    "type": "file"
  },
  {
    "name": "phase5-ts-prune-current.txt",
    "type": "file"
  },
  {
    "name": "phase6-knip.txt",
    "type": "file"
  },
  {
    "name": "phase6-madge.txt",
    "type": "file"
  },
  {
    "name": "phase6-report.md",
    "type": "file"
  },
  {
    "name": "phase6-tests-after.txt",
    "type": "file"
  },
  {
    "name": "phase6-tests-before.txt",
    "type": "file"
  },
  {
    "name": "phase6-ts-prune.txt",
    "type": "file"
  },
  {
    "name": "phase65-diff-r436-r440.txt",
    "type": "file"
  },
  {
    "name": "phase65-f4-mtime.txt",
    "type": "file"
  },
  {
    "name": "phase65-g1-tsc.txt",
    "type": "file"
  },
  {
    "name": "phase65-g3-madge.txt",
    "type": "file"
  },
  {
    "name": "phase65-g7-smoke.txt",
    "type": "file"
  },
  {
    "name": "phase65-madge-before.txt",
    "type": "file"
  },
  {
    "name": "phase65-report.md",
    "type": "file"
  },
  {
    "name": "phase65-svn-diff-tests-before.txt",
    "type": "file"
  },
  {
    "name": "phase65-svndiff.txt",
    "type": "file"
  },
  {
    "name": "phase65-tests-after.txt",
    "type": "file"
  },
  {
    "name": "phase65-tests-before.txt",
    "type": "file"
  },
  {
    "name": "restructure-report.md",
    "type": "file"
  },
  {
    "name": "restructure-tests-after.txt",
    "type": "file"
  },
  {
    "name": "restructure-tests-before.txt",
    "type": "file"
  },
  {
    "name": "tests-baseline.txt",
    "type": "file"
  },
  {
    "name": "ts-prune-current.txt",
    "type": "file"
  }
]
````

### [M118.T8] CALL filesystem.get_file_info
path: "C:\\dev\\m_AI_l_EXPORT\\.svn"

### [M118.T9] CALL filesystem.get_file_info
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\.svn"

### [M118.T10] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\update_github.bat"

### [M118.T11] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\astgrep-gate.js"

### [M118.T8] RESULT filesystem.get_file_info
````text
ENOENT: no such file or directory, lstat 'C:\dev\m_AI_l_EXPORT\.svn'
````

### [M118.T9] RESULT filesystem.get_file_info
````text
ENOENT: no such file or directory, lstat 'C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\.svn'
````

### [M118.T10] RESULT filesystem.read_text_file
````text
@echo off
setlocal
chcp 65001 > nul

:: ============================================================
:: update_github.bat - Publication du serveur MCP vers GitHub
::
:: Source : copie de travail SVN  C:\dev\m_AI_l_EXPORT\Vibe\mcp_server
:: Clone  : depot git            C:\release\m_AI_l_mcp
:: Remote : https://github.com/playtosor/m_AI_l
::
:: Usage interactif : update_github.bat
:: Usage agentique  : update_github.bat "<message>" /Y
::                    ou GITHUB_MSG / AUTO=1 dans l'environnement
::
:: Prerequis : svn commit effectue sur la source (aucune modification
::             versionnee en attente). Le clone est rendu identique a
::             la source, fichiers supprimes compris.
:: ============================================================

set "SRC=C:\dev\m_AI_l_EXPORT\Vibe\mcp_server"
set "CLONE=C:\release\m_AI_l_mcp"

:: Mode agentique
set "IS_AUTO=0"
if /i "%~2"=="/Y" set "IS_AUTO=1"
if /i "%~2"=="-y" set "IS_AUTO=1"
if /i "%AUTO%"=="1" set "IS_AUTO=1"
set "MSG=%~1"
if not defined MSG if defined GITHUB_MSG set "MSG=%GITHUB_MSG%"
if not defined MSG if defined COMMIT_MSG set "MSG=%COMMIT_MSG%"

set "WORKDIR=%TEMP%\m_ai_l_publish_%RANDOM%%RANDOM%"
set "EXPORTDIR=%WORKDIR%\export"
set "STATFILE=%WORKDIR%\svn_status.txt"

if not exist "%SRC%" goto :err_src
svn info "%SRC%" > nul 2>&1
if %ERRORLEVEL% neq 0 goto :err_src
if not exist "%CLONE%\.git" goto :err_clone

echo === [1/6] Mise a jour SVN de la source ===
svn update "%SRC%"
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=svn update a echoue."
    goto :fail
)
echo.

echo === [2/6] Garde-fou : modifications SVN en attente de commit ===
mkdir "%WORKDIR%" > nul 2>&1
svn status -q "%SRC%" > "%STATFILE%" 2>&1
set "NEED_COMMIT="
for /f "usebackq delims=" %%a in ("%STATFILE%") do set "NEED_COMMIT=1"
if not defined NEED_COMMIT goto :guard_unversioned
echo --- Modifications versionnees presentes ---
type "%STATFILE%"
if "%IS_AUTO%"=="1" (
    set "ERRMSG=svn commit requis : des modifications versionnees ne sont pas committee."
    goto :fail
)
set /p CONFIRM="Publier quand meme ces modifications locales (O/N) ? : "
if /i not "%CONFIRM%"=="O" (
    echo [ANNULE] Aucun changement effectue.
    rd /s /q "%WORKDIR%" > nul 2>&1
    pause
    exit /b 0
)
:guard_unversioned
echo --- Fichiers non versionnes (jamais exportes vers GitHub) ---
svn status "%SRC%" | findstr /r /c:"^?"
echo.

echo === [3/6] Export SVN vers un dossier temporaire ===
svn export "%SRC%" "%EXPORTDIR%" > nul
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=svn export a echoue."
    goto :fail
)
echo Export OK : %EXPORTDIR%
echo.

echo === [4/6] Miroir vers le clone git (suppression des fichiers obsoletes) ===
robocopy "%EXPORTDIR%" "%CLONE%" /MIR /XD .git /R:2 /W:2 /NDL /NFL /NP
if %ERRORLEVEL% geq 8 (
    set "ERRMSG=robocopy a echoue."
    goto :fail
)
echo Miroir OK.
echo.

cd /d "%CLONE%"

echo === Etat des fichiers Git ===
git status

echo.
echo === Fichiers qui seront ignores (controle) ===
git status --ignored --short | findstr "!!"

echo.
git add -A
git diff --cached --quiet
if %ERRORLEVEL% equ 0 goto :nothing_to_publish

if not defined MSG goto :ask_msg
goto :msg_ok
:ask_msg
set /p MSG="Message de commit : "
:msg_ok
if "%MSG%"=="" (
    set "ERRMSG=Le message de commit est vide."
    goto :fail
)

echo === [5/6] Commit ===
git commit -m "%MSG%"
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=git commit a echoue."
    goto :fail
)
echo.

echo === [6/6] Push vers origin main ===
git push origin main
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=git push a echoue."
    goto :fail
)
echo.
echo Done. Verifier sur https://github.com/playtosor/m_AI_l
rd /s /q "%WORKDIR%" > nul 2>&1
if "%IS_AUTO%"=="0" pause
exit /b 0

:nothing_to_publish
echo [INFO] Rien a publier : le clone est deja identique a la source SVN.
rd /s /q "%WORKDIR%" > nul 2>&1
if "%IS_AUTO%"=="0" pause
exit /b 0

:err_src
set "ERRMSG=Source introuvable ou non versionnee : %SRC%"
goto :fail
:err_clone
set "ERRMSG=Clone git introuvable : %CLONE%"

:fail
echo.
echo [ERREUR] %ERRMSG%
if exist "%WORKDIR%" rd /s /q "%WORKDIR%" > nul 2>&1
if "%IS_AUTO%"=="0" pause
exit /b 1

````

### [M118.T11] RESULT filesystem.read_text_file
````text
#!/usr/bin/env node
"use strict";
/**
 * ast-grep gate for m_AI_l_EXPORT.
 *
 *   node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]
 *
 * Run it from any directory. No dependency beyond Node and the `sg` binary
 * (ast-grep 0.44.1) on the PATH.
 *
 * What it checks (the gate is RED as soon as one check fails):
 *   1. Mirror: the canonical config and rule files, and their .opencode
 *      copies, are byte-identical (same file set, same content).
 *   2. Load: ast-grep loads every rule file, with the declared severity.
 *      A config that loads 0 rule looks exactly like a clean scan.
 *   3. Globs: every `files:` entry of every rule matches at least 1 real file
 *      under Vibe/mcp_server/packages.
 *   4. Canaries, per rule: every file under fixtures/<rule>/must-flag is
 *      flagged by the rule on exactly the lines its header declares
 *      (`// Expect: 3 finding(s) at lines 5, 8, 9.`), every file under
 *      fixtures/<rule>/must-pass is not flagged (by that rule, and by no
 *      rule at all).
 *   Checks 2 to 4 run against BOTH copies, each from its own location.
 *   5. Leak: a normal scan (ignore files respected) never reports a canary.
 *   6. Consistency: both copies and the ast_grep_scan command line report
 *      the same violations on the real tree.
 *
 * It then prints the real-tree violations. Report only: a violation on the
 * real tree never turns the gate red, the gate proves that the rules work.
 *
 * --sync rewrites the .opencode copies from the canonical files first. The
 * canonical files are sgconfig.yml and astgrep-rules/ at the project root.
 * Without --sync the gate never writes anything (its scratch files live in
 * the OS temp dir).
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const CANARY_ROOT = __dirname;
const PROJECT_ROOT = path.resolve(CANARY_ROOT, "..", "..", "..", "..");
const MCP_ROOT = path.join(PROJECT_ROOT, "Vibe", "mcp_server");
const REAL_TREE = path.join(MCP_ROOT, "packages");
const FIXTURES = path.join(CANARY_ROOT, "fixtures");
const SYNC = process.argv.includes("--sync");
const MAX_BUFFER = 64 * 1024 * 1024;
const STARTED = Date.now();

// ---------------------------------------------------------------------------
// sg invocation
// ---------------------------------------------------------------------------

function runCommand(binary, args, cwd) {
  const quote = (s) => (/[\s"&|<>^]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
  const options = { cwd, encoding: "utf8", maxBuffer: MAX_BUFFER, windowsHide: true };
  // On Windows sg is a .cmd shim: it needs a shell. Quote every argument.
  const r =
    process.platform === "win32"
      ? spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", [binary, ...args.map(quote)].join(" ")], options)
      : spawnSync(binary, args, options);
  if (r.error) {
    return { status: null, stdout: "", stderr: "cannot run " + binary + ": " + r.error.message };
  }
  return { status: r.status, stdout: r.stdout || "", stderr: r.stderr || "" };
}

// 0 = no diagnostic, 1 = diagnostics found. Anything else is a sg failure.
function sg(args, cwd) {
  const r = runCommand("sg", args, cwd || PROJECT_ROOT);
  if (r.status !== 0 && r.status !== 1) {
    return { failed: true, raw: r, findings: [], stderr: r.stderr.trim() };
  }
  return { failed: false, raw: r, findings: parseFindings(r.stdout), stderr: r.stderr };
}

function parseFindings(stdout) {
  const findings = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      findings.push(JSON.parse(line));
    } catch {
      findings.push({ parseError: line });
    }
  }
  return findings;
}

function parseEntity(stderr) {
  const rules = new Map();
  const files = new Map();
  for (const line of stderr.split(/\r?\n/)) {
    let m = /^sg: entity\|rule\|([^:]+): finalSeverity=(\w+)/.exec(line);
    if (m) {
      rules.set(m[1], m[2].toLowerCase());
      continue;
    }
    m = /^sg: entity\|file\|(.*?): language=\w+,appliedRuleCount=(\d+)/.exec(line);
    if (m) {
      files.set(normPath(m[1]), { path: m[1], count: Number(m[2]) });
    }
  }
  return { rules, files };
}

// ---------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------

function normPath(p) {
  const resolved = path.resolve(p);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function rel(p) {
  return path.relative(PROJECT_ROOT, p).split(path.sep).join("/");
}

function stripQuotes(s) {
  return s.replace(/^["'](.*)["']$/, "$1");
}

// Reads the items of a top-level `key:` list (`ruleDirs:`, `files:`) without
// a YAML library. The files of this gate use that plain shape only.
function parseList(text, key) {
  const items = [];
  let collecting = false;
  for (const line of text.split(/\r?\n/)) {
    if (collecting) {
      const m = /^\s+-\s+(.+?)\s*$/.exec(line);
      if (m) {
        items.push(stripQuotes(m[1]));
        continue;
      }
      if (line.trim() === "" || line.trim().startsWith("#")) continue;
      collecting = false;
      continue;
    }
    if (new RegExp("^" + key + ":").test(line)) collecting = true;
  }
  return items;
}

function parseRule(text, file) {
  const id = /^id:\s*(\S+)/m.exec(text);
  const severity = /^severity:\s*(\w+)/m.exec(text);
  const files = parseList(text, "files");
  if (!id || !severity || files.length === 0) {
    throw new Error("rule file without id, severity or files list: " + file);
  }
  return { id: id[1], severity: severity[1].toLowerCase(), files, text, file };
}

function listFiles(dir, filter) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, filter));
    else if (filter(full)) out.push(full);
  }
  return out.sort();
}

function walkFiles(dir) {
  return listFiles(dir, () => true);
}

// The rule text with its `files:` list reduced to one entry.
function withSingleGlob(rule, glob) {
  const out = [];
  let inFiles = false;
  let replaced = false;
  for (const line of rule.text.split(/\r?\n/)) {
    if (inFiles) {
      if (/^\s+-\s+/.test(line)) {
        if (!replaced) {
          out.push('  - "' + glob + '"');
          replaced = true;
        }
        continue;
      }
      inFiles = false;
    }
    if (/^files:/.test(line)) inFiles = true;
    out.push(line);
  }
  if (!replaced) throw new Error("files list not found in " + rule.file);
  return out.join("\n");
}

// ---------------------------------------------------------------------------
// gate
// ---------------------------------------------------------------------------

const checks = [];
const reportLines = [];
function check(ok, label, detail) {
  checks.push({ ok, label, detail });
  return ok;
}

// A sg failure on one line, shown once even when several checks hit it.
const seenSgErrors = new Set();
function sgError(stderr) {
  const lines = String(stderr)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^(Help:|See also:|sg: summary)/.test(l))
    .map((l) => l.replace(/^[^\w`]+/, ""));
  const text = (lines.length ? lines : ["sg failed without message"]).join(" | ");
  if (seenSgErrors.has(text)) return "same sg error as reported above";
  seenSgErrors.add(text);
  return text;
}

function loadRules(ruleDirs) {
  const rules = [];
  for (const dir of ruleDirs) {
    for (const file of listFiles(dir, (f) => /\.ya?ml$/.test(f))) {
      rules.push(parseRule(fs.readFileSync(file, "utf8"), file));
    }
  }
  return rules;
}

function readCopy(rootDir, name) {
  const config = path.join(rootDir, "sgconfig.yml");
  if (!fs.existsSync(config)) {
    return { name, rootDir, config, missing: true, ruleDirs: [], rules: [] };
  }
  const text = fs.readFileSync(config, "utf8");
  const ruleDirs = parseList(text, "ruleDirs").map((d) => path.resolve(rootDir, d));
  return { name, rootDir, config, missing: false, ruleDirs, rules: loadRules(ruleDirs) };
}

// The lines a must-flag canary declares in its own header, null when the
// header is missing or inconsistent with itself:
//   // Expect: 3 finding(s) at lines 5, 8, 9.
function expectedLines(file) {
  const m = /^\s*\/\/\s*Expect:\s*(\d+)\s+finding\(s\)\s+at\s+lines?\s+([\d,\s]+?)\s*\.?\s*$/im.exec(fs.readFileSync(file, "utf8"));
  if (!m) return null;
  const lines = [...new Set(m[2].split(",").map((s) => Number(s.trim())))].sort((a, b) => a - b);
  return lines.length === Number(m[1]) && lines.every((n) => Number.isInteger(n) && n > 0) ? lines : null;
}

function canariesOf(ruleId) {
  const read = (kind) => {
    const dir = path.join(FIXTURES, ruleId, kind);
    return walkFiles(dir).map((file) => ({ file, caseName: path.basename(path.relative(dir, file).split(path.sep)[0]) }));
  };
  return {
    mustFlag: read("must-flag").map((c) => ({ ...c, expect: expectedLines(c.file) })),
    mustPass: read("must-pass"),
  };
}

function findingKey(f) {
  return f.ruleId + " " + rel(f.file) + ":" + (f.range.start.line + 1) + ":" + f.range.start.column;
}

function mirrorOf(mirror, file) {
  return path.join(mirror.rootDir, path.relative(PROJECT_ROOT, file));
}

function syncMirror(canonical, mirror) {
  const targets = [{ from: canonical.config, to: mirror.config }];
  for (const rule of canonical.rules) {
    targets.push({ from: rule.file, to: mirrorOf(mirror, rule.file) });
  }
  for (const t of targets) {
    fs.mkdirSync(path.dirname(t.to), { recursive: true });
    fs.copyFileSync(t.from, t.to);
  }
  console.log("[sync] " + targets.length + " file(s) copied to " + rel(path.dirname(mirror.config)));
}

function main() {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "astgrep-gate-"));
  try {
    run(scratch);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
  const failed = checks.filter((c) => !c.ok);
  for (const c of checks) {
    console.log((c.ok ? "ok   " : "FAIL ") + c.label + (c.detail ? "\n       " + c.detail.replace(/\r?\n/g, "\n       ") : ""));
  }
  for (const line of reportLines) console.log(line);
  const seconds = ((Date.now() - STARTED) / 1000).toFixed(1);
  console.log("");
  console.log((failed.length === 0 ? "GATE GREEN (" + checks.length + " checks)" : "GATE RED (" + failed.length + " of " + checks.length + " checks failed)") + " in " + seconds + " s");
  process.exit(failed.length === 0 ? 0 : 1);
}

function run(scratch) {
  let canonical;
  let mirror;
  try {
    canonical = readCopy(PROJECT_ROOT, "canonical");
    mirror = readCopy(path.join(PROJECT_ROOT, ".opencode"), "mirror");
  } catch (e) {
    check(false, "rule files: every rule file has an id, a severity and a files list", String(e.message || e));
    return;
  }

  if (SYNC) {
    syncMirror(canonical, mirror);
    Object.assign(mirror, readCopy(mirror.rootDir, "mirror"));
  }

  // 1. mirror -----------------------------------------------------------------
  const canonicalNames = canonical.rules.map((r) => path.basename(r.file)).sort().join(", ");
  const mirrorNames = mirror.rules.map((r) => path.basename(r.file)).sort().join(", ");
  let same = canonicalNames === mirrorNames && canonicalNames !== "";
  const differing = [];
  if (same) {
    if (!fs.readFileSync(canonical.config).equals(fs.readFileSync(mirror.config))) differing.push("sgconfig.yml");
    for (const rule of canonical.rules) {
      if (!fs.readFileSync(mirrorOf(mirror, rule.file)).equals(fs.readFileSync(rule.file))) differing.push(path.basename(rule.file));
    }
    same = differing.length === 0;
  }
  check(
    same,
    "mirror: .opencode copies are byte-identical to the canonical files",
    same ? canonical.rules.length + " rule file(s) + sgconfig.yml" : "differs: " + (differing.join(", ") || "rule sets differ (canonical: " + canonicalNames + " / mirror: " + mirrorNames + ")") + ". Run with --sync after editing a canonical file."
  );

  // 2 to 4, on both copies ----------------------------------------------------
  for (const copy of [canonical, mirror]) {
    if (copy.missing) {
      check(false, copy.name + ": sgconfig.yml found", "missing: " + copy.config);
      continue;
    }
    const load = sg(["scan", "--config", copy.config, "--inspect", "entity", "--json=stream", REAL_TREE]);
    const entity = load.failed ? { rules: new Map(), files: new Map() } : parseEntity(load.stderr);
    const loadedIds = [...entity.rules.keys()].sort();
    const declared = copy.rules.map((r) => r.id + ":" + r.severity).sort();
    const loaded = copy.rules.map((r) => r.id + ":" + (entity.rules.get(r.id) || "not loaded")).sort();
    const loadOk = !load.failed && copy.rules.length > 0 && declared.length === loadedIds.length && declared.join("|") === loaded.join("|");
    check(loadOk, copy.name + ": every rule file is loaded, with its declared severity", load.failed ? sgError(load.stderr) : declared.length + " rule(s): " + loaded.join(", "));

    for (const rule of copy.rules) {
      // 3. each glob entry matches at least one real file
      const globLines = [];
      let globsOk = true;
      for (const glob of rule.files) {
        const tempRoot = path.join(scratch, "glob-" + globsChecked++);
        fs.mkdirSync(path.join(tempRoot, "rules"), { recursive: true });
        fs.writeFileSync(path.join(tempRoot, "sgconfig.yml"), "ruleDirs:\n  - rules\n");
        fs.writeFileSync(path.join(tempRoot, "rules", path.basename(rule.file)), withSingleGlob(rule, glob));
        const r = sg(["scan", "--config", path.join(tempRoot, "sgconfig.yml"), "--filter", rule.id, "--inspect", "entity", "--json=stream", REAL_TREE]);
        const matched = r.failed ? [] : [...parseEntity(r.stderr).files.values()].filter((v) => v.count > 0).map((v) => v.path).sort();
        if (r.failed || matched.length === 0) globsOk = false;
        globLines.push((matched.length === 0 ? "NO MATCH " : matched.length + " file(s) ") + glob + (matched.length === 0 ? "" : "\n           " + matched.map(rel).join(", ")));
      }
      check(globsOk, copy.name + ": " + rule.id + ": every files glob matches a real file", globLines.join("\n"));

      // 4. canaries
      const { mustFlag, mustPass } = canariesOf(rule.id);
      const flagged = sg(["scan", "--config", copy.config, "--no-ignore", "vcs", "--no-ignore", "dot", "--filter", rule.id, "--json=stream", path.join(FIXTURES, rule.id, "must-flag")]);
      const passed = sg(["scan", "--config", copy.config, "--no-ignore", "vcs", "--no-ignore", "dot", "--filter", rule.id, "--json=stream", path.join(FIXTURES, rule.id, "must-pass")]);
      const counts = new Map();
      let wrongRule = false;
      for (const f of flagged.findings) {
        if (f.parseError) continue;
        const key = normPath(f.file);
        if (!counts.has(key)) counts.set(key, new Set());
        counts.get(key).add(f.range.start.line + 1);
        if (f.ruleId !== rule.id) wrongRule = true;
      }
      const matrix = [];
      let canaryOk = !flagged.failed && !passed.failed && !wrongRule && mustFlag.length > 0 && mustPass.length > 0;
      for (const c of mustFlag) {
        const got = [...(counts.get(normPath(c.file)) || [])].sort((a, b) => a - b);
        const ok = c.expect !== null && got.join(",") === c.expect.join(",");
        if (!ok) canaryOk = false;
        matrix.push(
          ok
            ? got.length + " finding(s) must-flag " + c.caseName + " at line" + (got.length > 1 ? "s" : "") + " " + got.join(", ")
            : "WRONG    must-flag " + c.caseName + " (expect " + (c.expect ? "lines " + c.expect.join(", ") : "a usable Expect header") + ", flagged " + (got.length ? "lines " + got.join(", ") : "nothing") + ")"
        );
      }
      for (const c of mustPass) {
        const hits = passed.findings.filter((f) => !f.parseError && normPath(f.file) === normPath(c.file));
        if (hits.length > 0) canaryOk = false;
        matrix.push((hits.length === 0 ? "clean   " : "FLAGGED ") + "must-pass " + c.caseName + (hits.length === 0 ? "" : " (" + hits.map((h) => rel(h.file) + ":" + (h.range.start.line + 1) + " " + h.ruleId).join(", ") + ")"));
      }
      if (mustFlag.length === 0) matrix.push("no must-flag canary under fixtures/" + rule.id);
      if (mustPass.length === 0) matrix.push("no must-pass canary under fixtures/" + rule.id);
      if (flagged.failed) matrix.push(sgError(flagged.stderr));
      if (passed.failed) matrix.push(sgError(passed.stderr));
      check(canaryOk, copy.name + ": " + rule.id + ": canaries, both directions", matrix.join("\n"));
    }

    // 4b. compliant code is flagged by no rule at all
    const mustPassDirs = copy.rules.flatMap((r) => canariesOf(r.id).mustPass.map((c) => path.dirname(c.file)));
    const all = sg(["scan", "--config", copy.config, "--no-ignore", "vcs", "--no-ignore", "dot", "--json=stream", ...mustPassDirs]);
    const leaks = all.findings.filter((f) => !f.parseError).map((f) => rel(f.file) + ":" + (f.range.start.line + 1) + " " + f.ruleId);
    check(!all.failed && leaks.length === 0, copy.name + ": every must-pass canary is flagged by no rule at all", all.failed ? sgError(all.stderr) : mustPassDirs.length + " file(s), " + leaks.length + " finding(s)" + (leaks.length ? "\n       " + leaks.join("\n       ") : ""));
  }

  // fixture directory without a rule
  const known = new Set(canonical.rules.map((r) => r.id));
  const orphans = listFiles(FIXTURES, () => true).filter((f) => !known.has(path.relative(FIXTURES, f).split(path.sep)[0]));
  check(orphans.length === 0, "fixtures: every canary belongs to a loaded rule", orphans.map(rel).join(", ") || "no orphan");

  if (canonical.missing) return;
  const real = sg(["scan", "--config", canonical.config, "--json=stream", REAL_TREE]);

  // 5. canaries stay out of real scans
  const normal = sg(["scan", "--config", canonical.config, "--json=stream", MCP_ROOT]);
  const leaked = normal.findings.filter((f) => !f.parseError && normPath(f.file).includes(normPath(path.join("audit", "astgrep-canary"))));
  check(!normal.failed && leaked.length === 0, "leak: a normal scan of Vibe/mcp_server never reports a canary", normal.failed ? sgError(normal.stderr) : normal.findings.length + " finding(s), " + leaked.length + " from the canary directory");

  // 6. both copies and the ast_grep_scan command line agree on the real tree
  const realMirror = sg(["scan", "--config", mirror.config, "--json=stream", REAL_TREE]);
  const realKeys = real.findings.filter((f) => !f.parseError).map(findingKey).sort();
  const mirrorKeys = realMirror.findings.filter((f) => !f.parseError).map(findingKey).sort();
  check(
    !real.failed && !realMirror.failed && realKeys.join("\n") === mirrorKeys.join("\n"),
    "consistency: canonical and mirror report the same violations on the real tree",
    real.failed ? sgError(real.stderr) : realKeys.length + " finding(s)"
  );
  if (!mirror.missing) {
    // Same command line as ~/.config/opencode/tools/ast_grep_scan.ts, run
    // from the project root like an OpenCode session rooted there.
    const tool = runCommand("ast-grep", ["scan", "-c", mirror.config, "--json=compact", "."], PROJECT_ROOT);
    let toolFindings = [];
    let toolOk = tool.status === 0 || tool.status === 1;
    try {
      const parsed = JSON.parse(tool.stdout.trim() || "[]");
      toolFindings = Array.isArray(parsed) ? parsed : [];
      toolOk = toolOk && Array.isArray(parsed);
    } catch {
      toolOk = false;
    }
    const toolKeys = toolFindings.map((f) => ({ ...f, file: path.resolve(PROJECT_ROOT, f.file) })).filter((f) => normPath(f.file).startsWith(normPath(REAL_TREE))).map(findingKey).sort();
    check(toolOk && toolKeys.join("\n") === realKeys.join("\n"), "entry point: the ast_grep_scan command line (mirror copy, cwd = project root) reports the same violations", toolOk ? toolFindings.length + " finding(s) on the whole project, " + toolKeys.length + " under packages" : sgError(tool.stderr || "unexpected output"));
  }

  // real-tree report (never turns the gate red)
  reportLines.push("");
  reportLines.push("REAL TREE (report only): " + rel(REAL_TREE));
  const byRule = new Map(canonical.rules.map((r) => [r.id, []]));
  for (const f of real.findings) {
    if (!f.parseError && byRule.has(f.ruleId)) byRule.get(f.ruleId).push(rel(f.file) + ":" + (f.range.start.line + 1));
  }
  for (const [id, hits] of byRule) {
    reportLines.push("  " + id + ": " + (hits.length === 0 ? "0 violation (its must-flag canaries prove that it fires)" : hits.length + " violation(s)"));
    for (const hit of [...hits].sort()) reportLines.push("    " + hit);
  }
}

let globsChecked = 0;
main();

````

### [M118.T12] CALL filesystem.get_file_info
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\.svn"

### [M118.T13] CALL filesystem.list_directory
path: "C:\\dev"

### [M118.T14] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\sgconfig.yml"

### [M118.T15] CALL filesystem.directory_tree
path: "C:\\dev\\m_AI_l_EXPORT\\astgrep-rules"

### [M118.T12] RESULT filesystem.get_file_info
````text
ENOENT: no such file or directory, lstat 'C:\dev\m_AI_l_EXPORT\Vibe\.svn'
````

### [M118.T13] RESULT filesystem.list_directory
````text
Access denied - path outside allowed directories: C:\dev not in C:\dev\common, C:\dev\coordinateur, C:\dev\socialUML, C:\dev\m_AI_l_EXPORT, C:\dev\LABYFLECHE_GODOT, C:\dev\Messaging, C:\dev\AG, C:\dev\dragonMaze, C:\dev\sudoku
````

### [M118.T14] RESULT filesystem.read_text_file
````text
# AST-GREP project config for m_AI_l_EXPORT (V3.0 BAC 2A invariants).
# Docs: https://ast-grep.github.io/guide/rule-config.html
#
# CANONICAL LOCATION
#   <project root>/sgconfig.yml (this content) plus the rule files in
#   <project root>/astgrep-rules/. Edit only those, never the copy below.
#
# MIRROR RULE
#   <project root>/.opencode/sgconfig.yml and <project root>/.opencode/astgrep-rules/
#   hold byte-identical copies: the OpenCode ast_grep_scan tool only reads
#   the .opencode copy. So this same text also lives in the mirror, where
#   it describes the canonical files, not itself. After changing a canonical
#   file run the gate with --sync, it rewrites the mirror; without --sync
#   the gate fails when the two copies differ.
#
# GATE (one command, re-runnable)
#   node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]
#   It fails when a rule does not load, when a files glob matches no real
#   file, when a canary is missed (a violation not flagged, or compliant code
#   flagged), or when the two copies differ. It also prints the real-tree
#   violations (report only). Run it from any directory.
#
# SCAN COMMANDS
#   sg scan --config sgconfig.yml Vibe/mcp_server/packages      (canonical)
#   ast_grep_scan tool, from an OpenCode session                  (.opencode copy)
#
# TWO TRAPS THAT MADE EVERY PAST "0 VIOLATIONS" VACUOUS
#   1. ast-grep 0.44.1 loads rules only through ruleDirs. An inline `rules:`
#      map loads 0 rules and the scan still exits 0.
#   2. A scan that loads 0 rule looks exactly like a clean scan.
#   Always check `sg scan --inspect summary`: effectiveRuleCount must equal
#   the number of rule files (5).
#
# ruleDirs and the `files:` globs of each rule are resolved relative to the
# directory of THIS file. The globs start with **/ so that both copies stay
# effective from their own location.
ruleDirs:
  - astgrep-rules

````

### [M118.T15] RESULT filesystem.directory_tree
````text
[
  {
    "name": "no-fs-outside-lock.yml",
    "type": "file"
  },
  {
    "name": "no-mailbox-override-unvalidated.yml",
    "type": "file"
  },
  {
    "name": "no-process-env-spread.yml",
    "type": "file"
  },
  {
    "name": "no-raw-handle-in-path-join.yml",
    "type": "file"
  },
  {
    "name": "no-writeFileAtomic-outside-lock.yml",
    "type": "file"
  }
]
````

### [M118.T16] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\astgrep-rules\\no-mailbox-override-unvalidated.yml"

### [M118.T17] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\.gitignore"

### [M118.T18] CALL filesystem.directory_tree
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\fixtures"
depth: 2

### [M118.T19] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\.ignore"

### [M118.T16] RESULT filesystem.read_text_file
````text
# R4: no-mailbox-override-unvalidated
# Every mailbox_override value must pass through validateAbsoluteMailboxPath
# before being used as a resolved path.
# Applies to: forensic-read.ts, forensic-inspect-routing.ts
#
# Retargeted [AST-GREP-GATE]: the two forensic targets no longer exist. The
# guarded pattern has one consumer left, where the rule now applies:
# services/mail-routing.ts, resolveMemberMailboxPath returns the override
# unvalidated. Retiring the rule instead would be ARCHI's call.
#
# Polarity (the comment above is the contract). The rule flags a `return` of
# the override value (mailboxOverride, mailbox_override, input.mailbox_override)
# inside a function that never calls validateAbsoluteMailboxPath. Compliant
# shapes are never flagged: the call validated on the line before the return,
# the override handed to a helper that validates it (resolveMailboxPathFromValue),
# a different variable returned after validation (mailboxValue).
# Not covered: an override used as a path without being returned (assigned
# to a variable, passed to fs), and names other than the three above.
id: no-mailbox-override-unvalidated
message: "mailbox_override used without validateAbsoluteMailboxPath — path traversal risk"
severity: error
language: TypeScript
files:
  - "**/packages/core/src/services/mail-routing.ts"
rule:
  all:
    - any:
        - pattern: "return mailboxOverride;"
        - pattern: "return mailbox_override;"
        - pattern: "return input.mailbox_override;"
    # the enclosing function never calls the validator
    - not:
        inside:
          stopBy: end
          any:
            - kind: function_declaration
            - kind: function_expression
            - kind: arrow_function
            - kind: method_definition
          has:
            stopBy: end
            kind: call_expression
            has:
              kind: identifier
              regex: "^validateAbsoluteMailboxPath$"

````

### [M118.T17] RESULT filesystem.read_text_file
````text
node_modules/
dist/
*.log
.DS_Store
.env
.env.local
config.json
deps.json
audit/
workingdocs/
briefs/
.opencode/
*.tsbuildinfo
coverage/
__mocks__/
concat/
concat-src.ps1
.npm-runner/
audit-test-analysis.json
knip-report.json
ts-prune_results.txt
TEST_PLAN.md
package-lock.json
src/parsers/
examples/
update_github.bat

````

### [M118.T18] RESULT filesystem.directory_tree
````text
[
  {
    "name": "no-fs-outside-lock",
    "type": "directory",
    "children": [
      {
        "name": "must-flag",
        "type": "directory"
      },
      {
        "name": "must-pass",
        "type": "directory"
      }
    ]
  },
  {
    "name": "no-mailbox-override-unvalidated",
    "type": "directory",
    "children": [
      {
        "name": "must-flag",
        "type": "directory"
      },
      {
        "name": "must-pass",
        "type": "directory"
      }
    ]
  },
  {
    "name": "no-process-env-spread",
    "type": "directory",
    "children": [
      {
        "name": "must-flag",
        "type": "directory"
      },
      {
        "name": "must-pass",
        "type": "directory"
      }
    ]
  },
  {
    "name": "no-raw-handle-in-path-join",
    "type": "directory",
    "children": [
      {
        "name": "must-flag",
        "type": "directory"
      },
      {
        "name": "must-pass",
        "type": "directory"
      }
    ]
  },
  {
    "name": "no-writeFileAtomic-outside-lock",
    "type": "directory",
    "children": [
      {
        "name": "must-flag",
        "type": "directory"
      },
      {
        "name": "must-pass",
        "type": "directory"
      }
    ]
  }
]
````

### [M118.T19] RESULT filesystem.read_text_file
````text
# The files under fixtures/ are deliberate violations: they prove the rules
# fire. Keep them out of real scans. This file hides the whole directory from
# ast-grep; the gate scans the fixtures with --no-ignore dot.
# (Vibe/mcp_server/.gitignore already ignores audit/ as well.)
**

````

### [M118.T20] CALL filesystem.search_files
excludePatterns:
  - [0] "node_modules"
  - [1] ".svn"
  - [2] ".git"
  - [3] "dist"
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages"
pattern: "**/*outbox-origin*"

### [M118.T21] CALL filesystem.search_files
excludePatterns:
  - [0] "node_modules"
  - [1] ".svn"
  - [2] ".git"
  - [3] "dist"
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages"
pattern: "**/*dollar-escape*"

### [M118.T20] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\packages\core\src\__tests__\write-mail-outbox-origin.test.ts
````

### [M118.T21] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\packages\core\src\__tests__\sentinel-dollar-escape.test.ts
````

### [M118.T22] CALL filesystem.edit_file
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"
edits:
  - [0]
    oldText: "- ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts`, `astgrep-rules/`, `.opencode/astgrep-rules/`, `Vibe/mcp_server/audit/astgrep-canary/` (+ rapports EXEC `.opencode/reports/`)."
    newText: |
      - ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts` (existence vérifiée 2026-12-13), `audit/astgrep-canary/` (script + `fixtures/` + `.ignore`).
      - ⚠ **Correction 2026-12-13 — emplacement du gate AST-GREP** (la ligne précédente était fausse, elle plaçait les règles dans `mcp_server`) : le canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) et le miroir `.opencode/` sont à la **racine `C:\dev\m_AI_l_EXPORT`**, donc **hors de `Vibe\mcp_server`** = hors du périmètre qu'`update_github.bat` exporte (`SRC=...\Vibe\mcp_server`). De plus `.gitignore` de `mcp_server` ignore `audit/` **et** `.opencode/` → même versionné en SVN, le gate (script + fixtures inclus) **ne part pas sur GitHub**. Le miroir `.opencode/astgrep-rules/` est un **artefact dérivé** régénéré par `astgrep-gate.js --sync` → **ne pas le versionner** (le « ×2 » de la checklist était une erreur). Décision en attente : **A** gate = outil mainteneur (statu quo, versionner le canonique là où la copie de travail le couvre, documenter que le gate ne ship pas) ou **B** gate = produit (déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin) → cycle tooling post-1.0.1. Aucun impact sur les tarballs npm (`files` en whitelist).
  - [1]
    oldText: "- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `astgrep-rules/` ×2 + `audit/astgrep-canary/` (liste complète en tête de checklist)"
    newText: "- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `astgrep-rules/` + `sgconfig.yml` est **hors `mcp_server`** → traité séparément, voir la correction en tête de checklist"

### [M118.T22] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	original
+++ C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	modified
@@ -10,9 +10,10 @@
 
 - **SENTINEL-ESCAPE clos (gate 1.0.1 levé)** : REVIEWER PASS, 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7), red-run 35 échecs sur le code d'origine. Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. D4 : aucun autre replace à risque. D5/D6 : mailboxes/outboxes propres ; queues de 5 archives + copie abîmée en archive EXEC = bénin, **décision ARCHI : laisser en l'état** (append-only).
 - **AST-GREP-GATE clos** : gate effectif et prouvablement faillible (REVIEWER : cassé 3×, restauré 3×, déterministe). Commande : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : 1 violation connue (R4 `mail-routing.ts:113` = ticket MEDIUM post-1.0.1), R1/R2/R3/R5 = 0. `packages/` intacts sur ce cycle. **À intégrer aux gates des prochains cycles et à la pré-vol RELEASE.**
 - OUTBOX-ORIGIN clos : 442/442 à sa clôture, gates PASS (incluse dans les 478).
-- ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts`, `astgrep-rules/`, `.opencode/astgrep-rules/`, `Vibe/mcp_server/audit/astgrep-canary/` (+ rapports EXEC `.opencode/reports/`).
+- ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts` (existence vérifiée 2026-12-13), `audit/astgrep-canary/` (script + `fixtures/` + `.ignore`).
+- ⚠ **Correction 2026-12-13 — emplacement du gate AST-GREP** (la ligne précédente était fausse, elle plaçait les règles dans `mcp_server`) : le canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) et le miroir `.opencode/` sont à la **racine `C:\dev\m_AI_l_EXPORT`**, donc **hors de `Vibe\mcp_server`** = hors du périmètre qu'`update_github.bat` exporte (`SRC=...\Vibe\mcp_server`). De plus `.gitignore` de `mcp_server` ignore `audit/` **et** `.opencode/` → même versionné en SVN, le gate (script + fixtures inclus) **ne part pas sur GitHub**. Le miroir `.opencode/astgrep-rules/` est un **artefact dérivé** régénéré par `astgrep-gate.js --sync` → **ne pas le versionner** (le « ×2 » de la checklist était une erreur). Décision en attente : **A** gate = outil mainteneur (statu quo, versionner le canonique là où la copie de travail le couvre, documenter que le gate ne ship pas) ou **B** gate = produit (déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin) → cycle tooling post-1.0.1. Aucun impact sur les tarballs npm (`files` en whitelist).
 - dist core + bundle mcp reconstruits (~23h20, ignorés par SVN) — les serveurs MCP redémarrés depuis tournent sur le writer corrigé. **La 1.0.0 publiée et les serveurs non redémarrés portent encore les cinq bugs.** Règle intérim : pas de séquence dollar littérale dans les mails tant que tous les serveurs n'ont pas redémarré.
 
 ## 0. Décisions en attente
 
@@ -34,9 +35,9 @@
 - [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé
 
 ## 3. Commit SVN + push GitHub — AVANT publish
 
-- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `astgrep-rules/` ×2 + `audit/astgrep-canary/` (liste complète en tête de checklist)
+- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `astgrep-rules/` + `sgconfig.yml` est **hors `mcp_server`** → traité séparément, voir la correction en tête de checklist
 - [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
 - [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)
 
 ## 4. Smoke tests
```


````

**Oui pour le canonique — mais pas là où il est, et pas le miroir.** Et ma checklist était fausse sur l'emplacement : corrigée à l'instant (diff vérifié).

## Emplacements réels (vérifiés, pas supposés)

| Élément | Où il vit vraiment | À versionner ? |
|---|---|---|
| `sgconfig.yml` + `astgrep-rules/` (5 règles) | **racine `C:\dev\m_AI_l_EXPORT`** | **oui** — c'est de la source, pas un artefact |
| `.opencode/sgconfig.yml` + `.opencode/astgrep-rules/` | racine `\.opencode\` | **non** — artefact dérivé, régénéré par `astgrep-gate.js --sync`, et gitignoré |
| `audit/astgrep-canary/` (gate + `fixtures/` + `.ignore`) | **dans `Vibe\mcp_server`** | **oui** — `svn add` requis, il est neuf |

Le « `astgrep-rules/` ×2 » que j'avais écrit dans la checklist était doublement faux : mauvais dossier, et le miroir ne se versionne pas.

## Deux constats qui changent la réponse

1. **Le canonique est hors du périmètre publié.** `update_github.bat` exporte `SRC=C:\dev\m_AI_l_EXPORT\Vibe\mcp_server` — rien au-dessus. Committer les règles à la racine les mettrait dans SVN **sans jamais les faire arriver sur GitHub**.
2. **`.gitignore` de `mcp_server` ignore `audit/` et `.opencode/`.** Donc même le script du gate, une fois committé en SVN puis exporté, est ignoré par git. **Aujourd'hui le gate AST-GREP est un outil purement local, invisible sur GitHub** — le `.ignore` des fixtures le dit lui-même.

**Limite honnête :** je n'ai pas pu vérifier la frontière de la copie de travail SVN — aucun `.svn` à `m_AI_l_EXPORT`, `Vibe` ou `mcp_server`, et `C:\dev` est hors de mes répertoires autorisés. Si la WC est `C:\dev`, le `svn add` du canonique passe ; si elle est `mcp_server`, il n'est **pas versionnable du tout**. Un `svn info C:\dev\m_AI_l_EXPORT` le tranche.

## Décision à prendre (default proposé)

- **A — gate = outil mainteneur** (mon default, cohérent avec votre choix pour RELEASE) : on versionne le canonique là où la WC le couvre, on laisse le miroir dérivé et `audit/` gitignoré, on documente que le gate ne ship pas. Zéro impact 1.0.1.
- **B — gate = produit** : déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`/miroir, dé-ignorer le chemin. Les globs des règles sont préfixés `**/` (vérifié sur R4 : `**/packages/core/src/services/mail-routing.ts`) → **location-independent**, le déplacement ne touche pas les règles. Petit cycle tooling, post-1.0.1.

Aucun risque côté npm dans les deux cas : les tarballs sont en whitelist `files` (5 fichiers pour mcp), les fixtures ne peuvent pas partir chez les consommateurs.

## Pour votre commit 1.0.1, concrètement

`svn add` (couvert par `commit.bat`) : les 2 fichiers de tests — `write-mail-outbox-origin.test.ts` et `sentinel-dollar-escape.test.ts`, existence vérifiée — plus `audit/astgrep-canary/` en entier. Au `svn status`, contrôlez qu'ils apparaissent en `?` et non en `I` (un `svn:ignore` sur `audit/` est possible, je ne peux pas le lire sans shell).

Au passage, vérifié en lisant le fichier : **`update_github.bat` a été réécrit par TST** — mode agentique `"<message>" /Y`, garde `svn status -q` bloquante, `robocopy /MIR /XD .git`, exits non-zéro. Mes deux limites précédentes (interactif, suppressions non répercutées) sont levées.

**A ou B ?**


## [M119] USER - 2026-12-12T23:24:28Z

A


## [M120] ASSISTANT - 2026-12-12T23:24:28Z

### [M120.T1] CALL filesystem.list_allowed_directories


### [M120.T2] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M120.T1] RESULT filesystem.list_allowed_directories
````text
Allowed directories:
C:\dev\common
C:\dev\coordinateur
C:\dev\socialUML
C:\dev\m_AI_l_EXPORT
C:\dev\LABYFLECHE_GODOT
C:\dev\Messaging
C:\dev\AG
C:\dev\dragonMaze
C:\dev\sudoku
````

### [M120.T2] RESULT filesystem.read_text_file
````text
# Checklist 1.0.1 — @m_ai_l/core & @m_ai_l/mcp

**Date : 2026-12-12** · Source de vérité : SVN (`C:\dev\m_AI_l_EXPORT\Vibe\mcp_server`) · Références : guide de publication (`workingdocs\`) + skill RELEASE (`.opencode\skills\release\SKILL.md`)

**Contenu de la release** : correctifs d'intégrité r580 (phantoms + codec), r593/r594 (sender case), r596 (archive-safety), OUTBOX-ORIGIN (outbox inter-projet + warning façade), **SENTINEL-ESCAPE (séquences dollar — clos le 2026-12-12, gate levé)** + pass documentaire (ARO MCP-first révisé, dépréciation `common_conventions.md`, README orientés utilisateur — en cours).

---

## État code — PRÊT, code gelé (clôtures CHEF 2026-12-12 23:40 / 23:47)

- **SENTINEL-ESCAPE clos (gate 1.0.1 levé)** : REVIEWER PASS, 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7), red-run 35 échecs sur le code d'origine. Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. D4 : aucun autre replace à risque. D5/D6 : mailboxes/outboxes propres ; queues de 5 archives + copie abîmée en archive EXEC = bénin, **décision ARCHI : laisser en l'état** (append-only).
- **AST-GREP-GATE clos** : gate effectif et prouvablement faillible (REVIEWER : cassé 3×, restauré 3×, déterministe). Commande : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : 1 violation connue (R4 `mail-routing.ts:113` = ticket MEDIUM post-1.0.1), R1/R2/R3/R5 = 0. `packages/` intacts sur ce cycle. **À intégrer aux gates des prochains cycles et à la pré-vol RELEASE.**
- OUTBOX-ORIGIN clos : 442/442 à sa clôture, gates PASS (incluse dans les 478).
- ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts` (existence vérifiée 2026-12-13), `audit/astgrep-canary/` (script + `fixtures/` + `.ignore`).
- ⚠ **Correction 2026-12-13 — emplacement du gate AST-GREP** (la ligne précédente était fausse, elle plaçait les règles dans `mcp_server`) : le canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) et le miroir `.opencode/` sont à la **racine `C:\dev\m_AI_l_EXPORT`**, donc **hors de `Vibe\mcp_server`** = hors du périmètre qu'`update_github.bat` exporte (`SRC=...\Vibe\mcp_server`). De plus `.gitignore` de `mcp_server` ignore `audit/` **et** `.opencode/` → même versionné en SVN, le gate (script + fixtures inclus) **ne part pas sur GitHub**. Le miroir `.opencode/astgrep-rules/` est un **artefact dérivé** régénéré par `astgrep-gate.js --sync` → **ne pas le versionner** (le « ×2 » de la checklist était une erreur). Décision en attente : **A** gate = outil mainteneur (statu quo, versionner le canonique là où la copie de travail le couvre, documenter que le gate ne ship pas) ou **B** gate = produit (déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin) → cycle tooling post-1.0.1. Aucun impact sur les tarballs npm (`files` en whitelist).
- dist core + bundle mcp reconstruits (~23h20, ignorés par SVN) — les serveurs MCP redémarrés depuis tournent sur le writer corrigé. **La 1.0.0 publiée et les serveurs non redémarrés portent encore les cinq bugs.** Règle intérim : pas de séquence dollar littérale dans les mails tant que tous les serveurs n'ont pas redémarré.

## 0. Décisions en attente

- [x] **SENTINEL-ESCAPE** : escalade CHEF (HIGH, 20261212-1902) → cycle lancé le 2026-12-12, **CLOS le 2026-12-12 (PASS, 478/478) — gate levé** (décision ARCHI, accord utilisateur sur le principe « fix petit → lancer »). Preuves live : mailbox_EXEC corrompue (duplication) + archive ARCHI (double sentinel de queue, échec transitoire d'insertion). D6 : réparation mailbox_EXEC proposée à la clôture, exécution sur feu vert HUMAN. Règle intérim : pas de séquence dollar littérale dans les messages.
- [x] **AST-GREP** : arbitrage HUMAN → cycle AST-GREP-GATE lancé, **CLOS le 2026-12-12 (PASS, gate effectif)** (brief CHEF, priorité M, en parallèle du pass doc, **ne bloque pas 1.0.1**). Constats vérifiés au lancement, en plus du ticket : R4 cible des fichiers disparus (`forensic-*` introuvables dans le repo), polarité inversée sur les **5** règles (`inside:` matche le cas conforme), **deux copies identiques** de sgconfig (racine + `.opencode`). Tooling only, commit HELD ; violations réelles éventuelles → arbitrage HUMAN/ARCHI, pas de fix auto. Clôture attendue → MAILEXPORT/ARCHI. **Amendements approuvés le 2026-12-12** (escalade CHEF 1853) : D0 conversion au format projet (le format inline charge 0 règle — bloqueur réel), D5 miroir `.opencode/` produit/vérifié par le script, R4 retargeté (ticket `mailboxOverride` MEDIUM au backlog), R1/R3 rapport seul.
- [x] Double warning sender local non enregistré : **conservé** (décision ARCHI 2026-12-12 — les deux affirmations sont exactes) ; fusion cosmétique LOW au backlog.

## 1. Pass documentaire (en cours — utilisateur)

- [x] Compte de tests : README racine 442 → **478** (ARCHI, fait à la clôture le 2026-12-12 ; chaîne 433 → 442 → 478).
- [ ] Relecture ARO par l'utilisateur — sur le **canonique** `skills/messaging/aro.md` (MCP-first), pas le fichier legacy historique.
- [ ] Réécriture README orientée utilisateur (propositions utilisateur ; constats ARCHI vérifiés : premier écran pnpm/build à inverser, exemple `mailbox({...})` OpenCode dans le quickstart MCP, section Skills « without MCP support » fausse pour ARO, ligne « until 1.0.0 promoted » périmée dans README mcp, troubleshooting « COMMON_PATH is not configured » absent — avec le piège BOM si commande PowerShell manuelle).
- Pas de 1.0.2 doc-only : tout embarque dans 1.0.1.

## 2. Bump + sync + build

- [ ] `package.json` core + mcp → **1.0.1** (ARCHI peut éditer sur consigne ; équivalent `npm version patch --no-git-tag-version`)
- [ ] `sync-plugin.sh` — **requis** : l'ARO canonique a changé depuis le dernier sync (révisions 2026-12-12) ; sync aussi la version `plugin.json`
- [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé

## 3. Commit SVN + push GitHub — AVANT publish

- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `astgrep-rules/` + `sgconfig.yml` est **hors `mcp_server`** → traité séparément, voir la correction en tête de checklist
- [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
- [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)

## 4. Smoke tests

- [ ] `npm whoami` (+ OTP si 2FA)
- [ ] `npm pack --dry-run` core : version 1.0.1, README inclus, `!dist/coordinateur-helpers` respecté
- [ ] `npm pack --dry-run` mcp : version 1.0.1, README + cli + bundle + d.ts + package.json
- [ ] Envoi inter-projet depuis un client réel → trace outbox dans le projet d'**ORIGINE**, pas d'`outbox_warning` (fix live)
- [ ] Smoke verbatim : message contenant les 4 séquences dollar depuis un client réel (serveur redémarré) → contenu identique en boîte, outbox et archive, un seul sentinel (fix SENTINEL-ESCAPE)
- [ ] Gate AST-GREP : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js` → vert (la violation R4 connue est rapport seul, ne fait pas échouer le gate)

## 5. Publish core PUIS mcp

- [ ] `npm publish --access public` ×2 (stable → `latest` automatique, pas de `--tag` requis)
- [ ] `npm view @m_ai_l/core dist-tags --json` + `npm view @m_ai_l/mcp dist-tags --json` → `latest: 1.0.1` ; pages npm : README rendu
- [ ] Smoke registry : `npx -y -p @m_ai_l/mcp m-ai-l-activity-feed --limit 5`
- [ ] Rollback si besoin : `npm dist-tag add @m_ai_l/core@1.0.0 latest` (+ mcp) — **jamais d'unpublish**

````

### [M120.T3] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary"

### [M120.T4] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\sgconfig.yml"

### [M120.T3] RESULT filesystem.list_directory
````text
[FILE] .ignore
[FILE] astgrep-gate.js
[DIR] fixtures
````

### [M120.T4] RESULT filesystem.read_text_file
````text
# AST-GREP project config for m_AI_l_EXPORT (V3.0 BAC 2A invariants).
# Docs: https://ast-grep.github.io/guide/rule-config.html
#
# CANONICAL LOCATION
#   <project root>/sgconfig.yml (this content) plus the rule files in
#   <project root>/astgrep-rules/. Edit only those, never the copy below.
#
# MIRROR RULE
#   <project root>/.opencode/sgconfig.yml and <project root>/.opencode/astgrep-rules/
#   hold byte-identical copies: the OpenCode ast_grep_scan tool only reads
#   the .opencode copy. So this same text also lives in the mirror, where
#   it describes the canonical files, not itself. After changing a canonical
#   file run the gate with --sync, it rewrites the mirror; without --sync
#   the gate fails when the two copies differ.
#
# GATE (one command, re-runnable)
#   node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]
#   It fails when a rule does not load, when a files glob matches no real
#   file, when a canary is missed (a violation not flagged, or compliant code
#   flagged), or when the two copies differ. It also prints the real-tree
#   violations (report only). Run it from any directory.
#
# SCAN COMMANDS
#   sg scan --config sgconfig.yml Vibe/mcp_server/packages      (canonical)
#   ast_grep_scan tool, from an OpenCode session                  (.opencode copy)
#
# TWO TRAPS THAT MADE EVERY PAST "0 VIOLATIONS" VACUOUS
#   1. ast-grep 0.44.1 loads rules only through ruleDirs. An inline `rules:`
#      map loads 0 rules and the scan still exits 0.
#   2. A scan that loads 0 rule looks exactly like a clean scan.
#   Always check `sg scan --inspect summary`: effectiveRuleCount must equal
#   the number of rule files (5).
#
# ruleDirs and the `files:` globs of each rule are resolved relative to the
# directory of THIS file. The globs start with **/ so that both copies stay
# effective from their own location.
ruleDirs:
  - astgrep-rules

````

### [M120.T5] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT"
pattern: "**/.svn"

### [M120.T6] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\.gitignore"

### [M120.T5] RESULT filesystem.search_files
````text
No matches found
````

### [M120.T6] RESULT filesystem.read_text_file
````text
node_modules/
dist/
*.log
.DS_Store
.env
.env.local
config.json
deps.json
audit/
workingdocs/
briefs/
.opencode/
*.tsbuildinfo
coverage/
__mocks__/
concat/
concat-src.ps1
.npm-runner/
audit-test-analysis.json
knip-report.json
ts-prune_results.txt
TEST_PLAN.md
package-lock.json
src/parsers/
examples/
update_github.bat

````

### [M120.T7] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages"
pattern: "**/__mocks__"

### [M120.T8] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\packages"
pattern: "**/parsers"

### [M120.T7] RESULT filesystem.search_files
````text
No matches found
````

### [M120.T8] RESULT filesystem.search_files
````text
No matches found
````

### [M120.T9] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"
head: 70

### [M120.T9] RESULT filesystem.read_text_file
````text
# Retour d'usage ARCHI MESSAGING

**Date :** 2026-10-17  
**Source :** Discussion parallèle utilisateur  
**Statut :** À prioriser - ne lance aucun chantier

## Contexte

Retour d'usage d'ARCHI MESSAGING sur le produit. Suggestions à comparer aux fonctions déjà disponibles. Ce message ne lance aucun chantier, mais documente les besoins pour priorisation future.

## Besoins identifiés

### 1. Aperçu non destructif de la boîte (priorité haute)

**Besoin :** Identifier messages avant lecture sélective sans tout consommer.

**Cas concret :** REVIEWER démarre avec sept messages, certaines consignes sont déjà dépassées. Le besoin est une sélection informée, au-delà de lire le plus ancien ou toute la boîte.

**Contrat souhaité :**
- Identifiant message
- Expéditeur
- Objet
- Priorité
- Date
- Lecture sélective après aperçu

### 2. Remplacement explicite (priorité haute)

**Besoin :** Relation "remplace le message X" consultable même si l'ancien a déjà été lu.

**Problème actuel :** Les outils existants d'édition/annulation des non-lus ne couvrent pas entièrement ce cas.

**Contrat souhaité :**
- Préserver l'historique
- Rendre la consigne courante identifiable
- Relation explicite remplace/remplacé par

### 3. Multi-destinataire (priorité moyenne)

**Besoin :** Transmettre exactement la même consigne à EXEC, TEST_WRITER et REVIEWER (gel des fichiers, créneau runner, changement de révision, arbitrage commun).

**Avantage :** Réduit répétitions et divergences. Garder des messages distincts pour les missions propres à chaque rôle.

**Contrat souhaité :**
- Liste dédupliquée de destinataires
- Résultat explicite par destinataire
- Copies indépendantes avec lecture/archivage individuels
- Identifiant commun de l'envoi
- Échec partiel : retenter les seules destinations manquantes sans doublons

### 4. Références structurées facultatives (priorité basse)

**Besoin :** Aider à distinguer READY v1 et READY v2 et à reprendre avec moins d'historique.

**Références :**
- Lot
- Révision
- Cycle
- Chemin du brief
- Réponse à un message

**Note :** Le brief reste la référence du contrat.

### 5. Envois idempotents (priorité basse)

**Besoin :** Identifiant réutilisable après interruption de l'appel, sans doublonner une livraison déjà effectuée.

**Cas d'usage :** Particulièrement utile avec livraison partielle à plusieurs destinataires.

### 6. Accusés explicites et distincts (priorité basse)
````

### [M120.T10] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"
tail: 60

### [M120.T10] RESULT filesystem.read_text_file
````text

- **Création explicite, jamais automatique** sur fichier absent : l'absence est ambiguë (nouveau setup vs mauvais COMMON_PATH) — une création implicite matérialiserait une config vide au mauvais endroit, la classe de fallback silencieux éliminée en r567. Outil dédié appelé par ARO après confirmation utilisateur ; l'erreur « Projects file not found » reste mais devient actionnable.
- Le code existe déjà, console-only : `admin/bootstrap-common.ts` (idempotent, dry_run, refuse de réparer un fichier existant vide/malformé) et `admin/create-project.ts` (validation handle/chemin, refus COMMON, roster-avant-registration). À exposer en MCP (13 → 15 outils).
- Preuve de divergence de format (le skill ne doit pas posséder le format) : ARO 3a écrit `| Project handle | Absolute path | … |`, bootstrap écrit `| name | path | … |`. Le serveur possède le parseur → il doit posséder la création.
- Après livraison : ARO v3 simplifiée (3a/4 → appels d'outils ; probe 2b réduit au home config) ; le gap « création de projet non couverte par le MCP » se ferme par exposition, pas par nouveau code.

### Agent RELEASE — skill interne OpenCode + ajustements scripts TST (2026-12-12)

Décision utilisateur : le skill de publication est **interne**, pas distribué — exclu du plugin et de `skills/messaging` (pas de mapping sync-plugin). Emplacement : `C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md` (l'agent tournera d'abord dans OpenCode). L'agent est créé par l'utilisateur.

- Contenu : chaîne complète pré-vol → bump (sur consigne uniquement) → build (piège : dist core inliné par esbuild) → sync-plugin → commit SVN → push GitHub (avant publish stable) → pack dry-run → publish core puis mcp → vérifs post-publish → rollback dist-tag (jamais unpublish).
- Message envoyé à TST (COMMON) pour les ajustements scripts : modes non-interactifs paramétrés (`%1` message, `%2` `/Y`) sans casser l'usage humain ; exit codes non-zéro sur échec (**bug vérifié : commit.bat sort 0 même si svn commit échoue**) ; gestion d'erreurs update_github.bat ; sémantique miroir (`svn export --force` n'efface rien → fichiers supprimés survivent sur GitHub ; piège `robocopy /MIR` sans `/XD .git`) ; garde `svn status` avant export. Priorité M, non bloquant 1.0.1 (intérim : commandes équivalentes en direct, documentées dans le skill).

---

## Cycle OUTBOX-ORIGIN — outbox inter-projet (lancé le 2026-12-12, fenêtre 1.0.1)

**Arbitrage utilisateur : fix petit → lancer le cycle maintenant.** Message de lancement envoyé à CHEF (H) le 2026-12-12 ; supersède le message-ticket du même jour (« ne lance aucun chantier »).

**Symptôme récurrent** : `outbox_warning` à chaque envoi inter-projet.

**Cause racine (vérifiée au HEAD post-r596)** : `packages/core/src/services/write-mail.ts:74` — `resolveMemberOutboxPath(project.path, roster, sender)` avec `project`/`roster` = projet **destinataire** (`getProject(projectHandle)`), et `sender` brut (un sender qualifié `ORIGIN/HANDLE` ne matche pas non plus — ticket r593 « Outbox sender qualifié », même ligne).

**Deux modes de panne** :
- A — expéditeur absent du roster destinataire : `RosterEntryNotFoundError` → catch → warning ; message livré, **trace perdue**. Preuve live : envoi ARCHI→TST du 2026-12-12 absent de `outbox_ARCHI.md` MAILEXPORT (dernière entrée 20261128).
- B — handle homonyme présent dans le roster destinataire (cas réel : ARCHI dans MAILEXPORT et AG) : entrée écrite **silencieusement dans l'outbox du projet destinataire** — trace mal attribuée, aucun warning. Aucune instance live trouvée (`AG\outbox_ARCHI.md` vérifié, propre).

**Versions affectées** : 1.0.0 publiée et HEAD repo ; non couvert par r580–r596.

**Fix (D1-D2 du brief)** : résoudre l'outbox contre le projet d'ORIGINE — dérivation déjà présente dans le bloc activity-log (`senderProjectHandle || préfixe qualifié || projectHandle`), à factoriser en une seule source partagée ; handle nu pour le lookup ; si origine == projet courant, conserver `project`/`roster` existants (préserve `rosterOverride`). Best-effort conservé, warning enrichi.

**Tests de régression (D4)** : T1 inter-projet sender absent du roster destinataire → outbox origine, pas de warning · T2 homonyme → outbox origine uniquement · T3 sender qualifié sans senderProjectHandle → origine via préfixe · T4 intra-projet (avec rosterOverride) inchangé · T5 échec outbox → livraison OK + warning.

**Limites de scope (D3)** : write-mail.ts + helper éventuel + tests ; pas de changement de surface MCP ni de sémantique de livraison ; **pas de nettoyage des outboxes existantes sans décision HUMAN** ; `C:\dev\common` intouchable.

**Gates** : G1 tsc clean ×2 · G2 suite complète verte (433 + nouveaux, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu — esbuild inline core) · G4 smoke inter-projet réel sur projets jetables sous un common temporaire, pas les mailboxes live.

**Note de transparence** : la section ticket annoncée plus tôt le 2026-12-12 était absente du fichier au lancement du cycle (édit non persisté). Section reconstituée ci-dessus, conforme au diagnostic envoyé à CHEF.

**CLÔTURE (2026-12-12, CHEF 20261212-1753)** : REVIEWER **APPROVED WITH NOTES (PASS)** — 0 HIGH / 2 MEDIUM / 5 LOW, aucun correctif requis avant fusion. **442/442** (core 52 suites / 435 + mcp 1 suite / 7 ; baseline 433, +9 : T1-T6 dans le nouveau fichier + 9f + 9g), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS (G4 : smoke inter-projet sur common temporaire, live intact) ; AST-GREP **non évaluable** (ticket haute priorité ci-dessus). Red-run vérifié sur le code d'origine. D1 livré : dérivation unique partagée outbox/activity log, handle nu, origine == projet courant → variables existantes conservées (rosterOverride inclus), résolution croisée dans le try, warning enrichi. Amendement 1 livré : warning pre-envoi limité au sender local absent du roster (insensible à la casse — 9f), 9d inversé, +9f/9g ; double warning conservé (décision ARCHI : les deux affirmations sont exactes). **Commit HELD** — `packages/core/src/__tests__/write-mail-outbox-origin.test.ts` **non versionné, `svn add` requis** (`commit.bat` `svn add . --force` le couvre). Artefacts modifiés : `write-mail.ts`, `mailbox-core.ts`, `mailbox.test.ts` (tous dans packages/core) + nouveau fichier de tests + 2 rapports EXEC (`.opencode/reports/`). dist core + bundle reconstruits le 2026-12-12 17:27 — tout serveur MCP redémarré depuis charge le fix, avant commit. Rollback : revert des 2 fichiers de production + rebuild dist/bundle.

---

## Cycle SENTINEL-ESCAPE — séquences dollar (lancé le 2026-12-12, HIGH, gate 1.0.1)

**Décision ARCHI sur escalade CHEF (20261212-1902) : lancer maintenant, embarquer en 1.0.1.** Cinquième défaut d'intégrité ; la 1.0.0 publiée le porte (code V2.5, présent dans le core installé sous node_modules). Brief de lancement envoyé à CHEF (H) le 2026-12-12.

**Cause racine (vérifiée indépendamment au HEAD)** : `packages/core/src/lib/sentinel.ts`, `insertBeforeSentinel` — `fileContent.replace(SENTINEL, gabarit + contenu + SENTINEL)` : le second argument est une chaîne, JavaScript y interprète les séquences dollar (dollar-esperluette → réinjecte le sentinel lui-même ; dollar-backtick → tout ce qui précède ; dollar-apostrophe → tout ce qui suit ; dollar-dollar → un seul dollar). Le nettoyage sanitizeMessageField a lieu AVANT cette interprétation. Découvert par CHEF à ses dépens : son brief AST-GREP vers EXEC contenait une notation PowerShell dollar → mailbox_EXEC corrompue par duplication (5 en-têtes pour 4 envois).

**Impacts** : mailbox (un dollar-esperluette incorpore un second sentinel → les insertions suivantes entrent DANS un ancien message, nouveaux messages invisibles — contournement S9, une seule occurrence empoisonne la boîte) ; outbox (objet/destinataire non échappés, getOutbox coupe au premier sentinel) ; archives et édition (mailbox-repo 82/109/153, archive-message:79). Autres replace du chemin d'écriture : sains (message-format.ts:55, littéral/fonction).

**Preuves live supplémentaires (ARCHI, 2026-12-12)** : échec transitoire d'insertion archive (« Failed to insert content before sentinel » sur mailbox_ARCHI_archive.md, retry OK, position vérifiée) — cause masquée par le catch générique → D2 ; double sentinel de queue dans la même archive (antérieur à 18:18:20, déclencheur non identifié) → D5.

**Brief D1-D6** : D1 correctif d'une ligne (remplacement par FONCTION, aucune interprétation) · D2 préserver la cause interne dans le wrap d'erreur (même fichier) · D3 tests de régression : les 4 séquences × mailbox (envoi → lecture → second envoi, nombre + contenu exact), outbox, archivage (global/oldest/N + ciblé), édition ; test S9 dédié (pas de second sentinel incorporé) · D4 audit des autres replace des chemins d'écriture, rapport seul · D5 scan live mailboxes/outboxes/archives (MAILEXPORT + common), rapport seul, aucun nettoyage sans décision HUMAN (instances connues : mailbox_EXEC, archive ARCHI) · D6 procédure de réparation mailbox_EXEC PROPOSÉE dans la clôture (copie de préservation + reconstruction avec le brief sain 1900), exécution sur feu vert HUMAN uniquement.

**Scope** : sentinel.ts + tests (+ rapports). Pas de changement de surface MCP ni de schéma. `C:\dev\common` intouchable. Règle intérim : pas de séquence dollar littérale dans les messages jusqu'au déploiement.

**Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.

**CLÔTURE (2026-12-12, CHEF 20261212-2347)** : REVIEWER **PASS** — 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7 ; baseline 442, +36 : `sentinel-dollar-escape.test.ts`), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS : red-run 35 échecs / 1 passe sur le code d'origine, 36/36 après fix ; packaging inchangé (files lists), `dist/lib/sentinel.js:62` + bundle portent le remplacement par fonction ; sonde REVIEWER 32 vérifications sur dist reconstruit (projets jetables, common temporaire, activity.log live intact). D1+D2 livrés (diff limité, + EOL cosmétique) ; préfixe de message inchangé, `archive-safety.test.ts:64` vert sans modification. **D4** : aucun autre chemin d'écriture n'interprète le texte appelant — seul `rename-handle.ts:161-163` construit une chaîne depuis une variable, mais handles validés par `HandleSyntaxSchema` (aucun dollar possible) ; `message-format.ts:55` déjà une fonction. **D5** : mailboxes/outboxes toutes propres (1 sentinel ; 31 fichiers MAILEXPORT, 22 common) ; 5 archives avec queues en surnombre (bénin, lecteurs coupent au premier sentinel) ; lignes dollar uniquement dans archives, quasi toutes texte de revue légitime ; seul artefact du défaut = copie abîmée du brief CHEF 1853 dans `mailbox_EXEC_archive.md` (~l.1614). **D6** : boîte active EXEC propre ; copie abîmée en archive append-only → **décision ARCHI : laisser en l'état, documenté** (pas de réécriture d'historique pour un artefact bénin). **Commit
HELD** ; `sentinel-dollar-escape.test.ts` non versionné → `svn add` requis (couvert par commit.bat). Serveurs MCP démarrés après la reconstruction (~23h20) exécutent le writer corrigé ; les processus déjà lancés gardent le défaut jusqu'à redémarrage — règle intérim (pas de séquence dollar dans les mails) maintenue jusque-là. Rollback : revert sentinel.ts + rebuild dist/bundle.
````

### [M120.T11] CALL filesystem.read_text_file
head: 175
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"

### [M120.T11] RESULT filesystem.read_text_file
````text
# Retour d'usage ARCHI MESSAGING

**Date :** 2026-10-17  
**Source :** Discussion parallèle utilisateur  
**Statut :** À prioriser - ne lance aucun chantier

## Contexte

Retour d'usage d'ARCHI MESSAGING sur le produit. Suggestions à comparer aux fonctions déjà disponibles. Ce message ne lance aucun chantier, mais documente les besoins pour priorisation future.

## Besoins identifiés

### 1. Aperçu non destructif de la boîte (priorité haute)

**Besoin :** Identifier messages avant lecture sélective sans tout consommer.

**Cas concret :** REVIEWER démarre avec sept messages, certaines consignes sont déjà dépassées. Le besoin est une sélection informée, au-delà de lire le plus ancien ou toute la boîte.

**Contrat souhaité :**
- Identifiant message
- Expéditeur
- Objet
- Priorité
- Date
- Lecture sélective après aperçu

### 2. Remplacement explicite (priorité haute)

**Besoin :** Relation "remplace le message X" consultable même si l'ancien a déjà été lu.

**Problème actuel :** Les outils existants d'édition/annulation des non-lus ne couvrent pas entièrement ce cas.

**Contrat souhaité :**
- Préserver l'historique
- Rendre la consigne courante identifiable
- Relation explicite remplace/remplacé par

### 3. Multi-destinataire (priorité moyenne)

**Besoin :** Transmettre exactement la même consigne à EXEC, TEST_WRITER et REVIEWER (gel des fichiers, créneau runner, changement de révision, arbitrage commun).

**Avantage :** Réduit répétitions et divergences. Garder des messages distincts pour les missions propres à chaque rôle.

**Contrat souhaité :**
- Liste dédupliquée de destinataires
- Résultat explicite par destinataire
- Copies indépendantes avec lecture/archivage individuels
- Identifiant commun de l'envoi
- Échec partiel : retenter les seules destinations manquantes sans doublons

### 4. Références structurées facultatives (priorité basse)

**Besoin :** Aider à distinguer READY v1 et READY v2 et à reprendre avec moins d'historique.

**Références :**
- Lot
- Révision
- Cycle
- Chemin du brief
- Réponse à un message

**Note :** Le brief reste la référence du contrat.

### 5. Envois idempotents (priorité basse)

**Besoin :** Identifiant réutilisable après interruption de l'appel, sans doublonner une livraison déjà effectuée.

**Cas d'usage :** Particulièrement utile avec livraison partielle à plusieurs destinataires.

### 6. Accusés explicites et distincts (priorité basse)

**Besoin :** États distincts et explicites.

**États souhaités :**
- Livré
- Lu
- Accepté par l'agent (accusé volontaire, pas déduction de lecture)

**Note :** Aucun de ces états ne prouve à lui seul un réveil ou une exécution ; ceux-ci gardent leur propre statut.

## Priorisation suggérée

1. **Aperçu sélectif** + **Remplacement des consignes** : soulager immédiatement les files d'attente et les reprises
2. **Multi-destinataire** : amélioration ergonomique utile
3. Autres : selon roadmap et ressources

## Note

Retour partagé sans demander de coordination automatique ni modifier celle en cours dans MESSAGING.

---

## Tickets techniques carry-over (post-V1, non bloquants)

Sources : clôtures de cycles r526/r527/r528, verdict REVIEWER sender_project (2026-10-17), clôture r567 (COMMON_PATH), clôture PRE-V1-FIX (2026-11-19), clôtures r580/r593/r594/r596 (2026-11-30 et 2026-12-08).

| Ticket | Source | Description |
|---|---|---|
| Tests D10/D11 | r527 | Plafond 500 + exit 1 args invalides implémentés sans tests → couverture en 1.0.1 |
| M-A | r526 | Fenêtre de retention divergente de `getCutoffDate()` (~24h) |
| M-B | r526 | JSDoc Concurrency/TOCTOU manquant sur `pruneActivityLog` (L-004) |
| Codec escape | r528 | **CORRIGÉ r580 (N2)** — double escape réversible au write + decode inverse au read ; fichiers legacy single-escaped restent lisibles |
| list-messages test | r528 | `list-messages.ts:71` sans test |
| Marqueur de format | r528 | Fix durable contre la classe phantom si elle resurgit (discrimination écriture writer vs ligne de body) |
| Borne haute champs log | sender_project | La lecture accepte 7+ champs en silence — borne haute à poser (piège symétrique de la borne basse) |
| sender_project faux | sender_project | **SOLDÉ au HEAD depuis r529 (M2)** — confirmé REVIEWER + CHEF (clôture OUTBOX-ORIGIN, write-mail.ts + activity-log.test.ts:129-152) ; dérivation désormais partagée outbox/activity log |
| BOM UTF-8 | sender_project | Un BOM en tête du log fait sauter silencieusement la première entrée (fichier touché par un éditeur Windows) |
| `isPathUnder` | r567 | Duplication contestée valide (sémantiques différentes) — unification à arbitrer |
| `parseProjectsConfig` ×6 | r567 | Refactor cross-module, hors scope r567 |
| Garde phantoms | r528/r567/r580 | Lecture gardée depuis r580 (N1 : `SENDER_RE` dans les deux branches → `invalid_lines` visibles) ; chemins `archive*`/`edit` toujours non gardés (N3 skippé, règle ≤10 lignes) |
| Simplify PRE-V1-FIX ×2 | PRE-V1-FIX | 2 MEDIUM préexistants/défensifs signalés par REVIEWER (non bloquants) — détails non inclus dans la clôture ; à récupérer du rapport REVIEWER avant traitement |
| Shared builder | r580 M1 | Extraire un builder partagé pour les branches canonical/no-priority |
| Regex read path | r580 M2 | Fast-fail / regex fusionnée sur le chemin de lecture |
| `handles.ts` | r580 | Consolider `SENDER_RE` / `HANDLE_SYNTAX_RE` dans `handles.ts` |
| body-merge dedup | r580 | `mailbox-repo.ts:331` vs `list-messages.ts:72` |
| Activity log case | r593 | `write-mail.ts:97` : projet non uppercasé dans l'activity log |
| Outbox sender qualifié | r593 | `write-mail.ts:74` : chemin outbox résolu depuis le sender brut → trace outbox manquante pour un sender qualifié — **SOLDÉ par OUTBOX-ORIGIN (clos 2026-12-12), couvert par T3** |
| Sender malformé | r593 | `monprojet/` produit un message illisible à l'envoi — validation à l'écriture |
| Prefix strip manuel | r593 M1 + OUTBOX-ORIGIN M1 | `sender-resolution.ts:15-19` + `write-mail.ts:65-69` (3ᵉ parsing manuel) : `parseQualifiedHandle` normalise → fusion directe casserait I5 (verrouillé par T6) ; helper non normalisant à concevoir |
| Archive conflict order | r596 | Détection de conflit avant l'append archive + vérifier le résultat du retrait (défauts connus acceptés par l'utilisateur) |
| `archiveMail` lock | r596 | `archive-mail.ts:11` sans file lock (décision utilisateur : un agent par mailbox à la fois) |
| Matcher partagé | r594/r596 | Matcher privé de `mailbox-repo.ts` dupliqué par `archive-message.ts` — exporter un matcher partagé |
| Nettoyage archive-message | r596 | Import inutilisé `archiveMessagesAtPaths` + sentinel hardcodé au lieu de la constante `SENTINEL` |
| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception. **CYCLE CLOS le 2026-12-12 (CHEF 20261212-2340, REVIEWER PASS 0 HIGH/0 MEDIUM/3 LOW)** : format projet (`ruleDirs`), globs retargetés (≥1 fichier réel chacun), polarité corrigée, R4 retargetée avec justification (pas retirée), miroir `.opencode/` produit/vérifié par le script. Gate unique : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]` — échoue si règle non chargée, glob vide, canary ± raté, copies divergentes, canary fui dans un scan normal ; violations réelles = rapport seul (la violation R4 connue ne fait pas échouer le gate). Faillibilité prouvée : REVIEWER a cassé le gate 3× sur copies temporaires, restauré vert 3× (déterministe, 29 checks). Arbre réel : R1/R2/R3/R5 = 0, R4 = 1 (ticket MEDIUM ci-dessus). Arbitrages CHEF acceptés : R1/R3 carte des verrous incomplète (rename/delete tiennent withMultiLock) ; R2 tout spread de process.env = violation, lectures clé par clé non. **À exécuter comme gate des prochains cycles + pré-vol RELEASE.** `svn add` requis : `astgrep-rules/`, `.opencode/astgrep-rules/`, `audit/astgrep-canary/` |
| Outbox path derivation ×2 | OUTBOX-ORIGIN M2 | `write-mail.ts:104-106` : deux sites de dérivation du chemin outbox ; `resolveMemberPaths` calcule des chemins inutilisés |
| Fusion double warning | OUTBOX-ORIGIN (décision ARCHI 2026-12-12) | Sender local non enregistré : pre-send warning + `outboxWriteFailed`, tous deux exacts — **conservés**. Fusion cosmétique (~1 ligne + tests 7/9f), LOW |
| L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
| R2 scope expansion | AST-GREP-GATE (clôture) | Le glob R2 ne vise que `post-create-hook.ts` ; l'intention documentée couvre tout fichier utilisant `child_process.spawn`. Extension hors cycle — **décision ARCHI : ticket LOW, fenêtre tooling post-1.0.1 (avec R4)** |
| AST-GREP 3 LOW | AST-GREP-GATE (clôture) | Formulation du rapport (8 lignes de commentaires d'ancienne polarité remplacées volontairement), dérive scannedFileCount 113 vs 116, svn status plus large que la liste déclarée (éléments antérieurs au cycle) — détails dans le verdict archivé |
| SENTINEL 5 LOW | SENTINEL-ESCAPE (clôture) | EOL final LF→CRLF (cosmétique), compte D4 14 vs 15 lignes (même conclusion), dérive de numéros de lignes D5 (trafic ultérieur), duplication de fixtures de test (helpers partagés hors périmètre), 2 casts de type sur l'erreur enveloppée (alternative propre via domain/errors.ts, hors scope) |
| Archive EXEC copie abîmée | SENTINEL-ESCAPE D5/D6 | `mailbox_EXEC_archive.md` : copie abîmée du brief CHEF 1853 (~l.1614, duplication des messages 1715/1749 à l'intérieur). Boîte active propre (1 sentinel, 0 ligne dollar). Archive append-only : pas de remédiation sans réécrire l'historique. **Décision ARCHI : laisser, documenté** — artefact historique du défaut, inoffensif pour les lecteurs |
| **Sentinel dollar-escape** | INTEGRITY (CHEF 20261212-1902) | **CORRIGÉ — cycle SENTINEL-ESCAPE clos le 2026-12-12 (PASS, 478/478), gate 1.0.1 levé** (section dédiée ci-dessous). `sentinel.ts` `insertBeforeSentinel` : replace à gabarit-chaîne interprète les séquences dollar du texte appelant → corruption mailbox/outbox/archives, contournement S9. Code V2.5, présent dans la 1.0.0 publiée |
| `mailboxOverride` non validé | AST-GREP-GATE (cartographie R4) | `mail-routing.ts:112-114` : `resolveMemberMailboxPath` retourne l'override sans validation ; `validateAbsoluteMailboxPath` (l.42) atteint seulement sans override. Non exposé MCP (`mcp-public-mailbox-override.test.ts`) — défense lib uniquement. MEDIUM, post-1.0.1 ; ligne du rapport D4. **Violation réelle confirmée par le scan du gate (clôture AST-GREP-GATE) : `mail-routing.ts:113`, seule violation de l'arbre réel, les 4 autres règles à 0** |
| Archive ARCHI double sentinel | Incident ARCHI 2026-12-12 | `mailbox_ARCHI_archive.md` : sentinel dupliqué en queue (END, ligne vide, END), antérieur à l'archivage réussi de 18:18:20, message déclencheur non identifié. Inoffensif pour les lectures (split au premier sentinel). **D5 livré (clôture SENTINEL-ESCAPE)** : 5 archives portent des queues en surnombre (CHEF, EXEC, REVIEWER ×2, ARCHI, HUMAN) — bénin, rien de caché ; mailboxes/outboxes toutes propres (1 sentinel). **Décision ARCHI : laisser en l'état** (append-only ; réécrire l'historique pour un artefact bénin n'apporte rien) |
| Erreur insert générique | Incident ARCHI 2026-12-12 | Le catch de `insertBeforeSentinel` enveloppe toute erreur (lecture/sentinel absent/écriture) dans le même message — échec transitoire d'archivage non diagnosticable (retry OK). **SOLDÉ par D2 (clôture 20261212-2347)** : cause interne préservée (message, code, cause attachée), « Sentinel not found » plus masqué par le wrap générique |

**Soldé entre-temps** : `matchesMessageKey` comparaison stricte du sender (r593) → **CORRIGÉ r594** (`handlesEqual`, legacy lowercase annulable/éditable/archivable à nouveau).

## Patch 1.0.1 — recommandation ARCHI (2026-12-09)

npm `latest` = 1.0.0 (publié 2026-11-17, 401 tests) est **antérieur à r580–r596 + OUTBOX-ORIGIN + SENTINEL-ESCAPE**. La version publiée contient encore les cinq bugs d'intégrité — **tous corrigés en repo : 478 tests (core 53 suites / 471 + mcp 1 suite / 7), code gelé après clôture SENTINEL-ESCAPE le 2026-12-12**. Restent : pass documentaire utilisateur, puis flow RELEASE (commit SVN held) :

1. **Phantom silencieux** : lignes collées parsées comme messages — bug réel remonté par AGENT1 (projet AG, mailbox corrompue) → corrigé r580
2. **Codec non réversible** : U+2016 natif corrompu au round-trip → corrigé r580
3. **Perte de message à l'archivage ciblé** si l'append archive échoue (remove-first) → corrigé r596
4. **Trace outbox inter-projet perdue ou mal attribuée** : outbox résolu contre le roster du destinataire (`write-mail.ts:74`) → **CORRIGÉ, cycle OUTBOX-ORIGIN clos le 2026-12-12** (+ amendement façade : warning pre-envoi limité au sender local absent du roster)
5. **Séquences dollar d'un message corrompent mailbox/outbox/archives** (`sentinel.ts`, replace à gabarit-chaîne, code V2.5) : duplication/altération silencieuses, empoisonnement de boîte via sentinel incorporé (contournement S9) → **CORRIGÉ, cycle SENTINEL-ESCAPE clos le 2026-12-12** (remplacement par fonction = texte appelant verbatim ; cause d'erreur préservée ; red-run 35 échecs sur le code d'origine)

→ **Republier core + mcp en 1.0.1** (workflow du guide de publication ; sync-plugin + push GitHub avant publish ; le README avec le compte de tests final post-SENTINEL-ESCAPE partira dans le tarball).

**Note process** : la régression r593 avait été signalée par REVIEWER dès la review r580, sans être traitée. Règle à retenir : risque signalé en review = ticket immédiat, pas une note en passant.

**Comportements r594/r596 à connaître (décisions utilisateur)** :
- Édition d'un message legacy lowercase : sender conservé lowercase dans le fichier.
- Deux messages ne différant que par la casse du sender (même timestamp + objet) : `MessageConflictError`, les deux restent intacts ; l'archive reçoit une copie du premier match avant l'erreur (défaut accepté).
- Archivage global/oldest/N : append d'abord ; si la réécriture mailbox échoue, message présent dans les deux fichiers (duplication, pas perte — accepté).

**Décidé avant V1 (hors backlog)** : stdout pipe macOS (r527) — **CORRIGÉ, cycle PRE-V1-FIX clos le 2026-11-19** (`process.exitCode = 0` + sortie naturelle, chemins stderr alignés, test de régression pipe 500 entrées ; 401/401, G1-G4 PASS). Dernier changement de code avant 1.0.0.

## Demande console COORDINATEUR — `new_sender` (post-V1, toujours en attente de feu vert utilisateur)

Reçue le 2026-11-15 (COORDINATEUR/ARCHI). **Décision utilisateur 2026-11-19 : après la V1. Pas de réponse pour l'instant — on lui écrira quand ce sera prêt.**

- `coord_get_message_actions` renvoie `can_change_sender: false` codé en dur → le bouton ne s'affiche jamais.
- `coord_edit_message` ne transmet que priority/subject/body → `patch.new_sender` ignoré.
- Demandé : support `new_sender` dans `editMail` (core) + façade, édition en place du champ sender dans la mailbox du destinataire (pas de réenvoi).
- **Arbitrage à trancher avant implémentation** : réécrire le sender efface la trace de l'expéditeur original — incohérent avec l'activity.log qui journalise l'envoi initial. Décider si la trace doit être préservée (mention dans le body, champ dédié, ou acceptation de la perte).

## Pass documentaire pré-1.0.1 — décisions produit (2026-12-12)

### `common_conventions.md` — DÉPRÉCIÉ (doc-only, embarqué en 1.0.1)

Décision utilisateur : doublon des fichiers de règles globales natifs des harnesses (`CLAUDE.md`, `AGENTS.md`…) auto-injectés à chaque session ; le serveur ne lit jamais ce fichier (seul consommateur : le startup prompt) — hors scope serveur.

- ARO canonique patché (5 edits) : step 3c remplacé par une note de dépréciation (ne pas créer, ne pas toucher aux existants, orienter l'utilisateur vers les règles globales du harness), référence retirée du startup prompt (step 5), mentions nettoyées (Objective, 2b, Rules).
````

### [M120.T12] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\.opencode\\skills\\release\\SKILL.md"

### [M120.T12] RESULT filesystem.read_text_file
````text
---
name: release
description: Release manager for the @m_ai_l npm packages. Runs the full publication chain — pre-flight checks, version bump on instruction, build, plugin sync, SVN commit, GitHub push, pack verification, npm publish, post-publish checks, rollback. Use when the user asks to prepare or publish a release (e.g. "RELEASE!", "publish 1.0.1").
---

# release — npm publication chain for @m_ai_l

## Hard rules

- Operate the release chain only: no code changes, no feature work, no doc rewrites.
- Never bump a version without explicit user instruction.
- Any red gate = STOP. Report the exact error; do not improvise a fix.
- Never `npm unpublish`. Rollback is `dist-tag` only.
- Never modify legacy skills in `C:\dev\common\skills` (read-only reference).
- SVN is the source of truth; GitHub is a mirror. Order is mandatory: commit SVN → push GitHub → publish.

## Fixed paths

| What | Path |
|---|---|
| Monorepo root (SVN working copy) | `C:\dev\m_AI_l_EXPORT\Vibe\mcp_server` |
| GitHub clone | `C:\release\m_AI_l_mcp` (playtosor/m_AI_l, branch main) |
| SVN commit script | `C:\dev\m_AI_l_EXPORT\commit.bat` → `C:\dev\common\scripts\commit.bat` |
| GitHub push script | `C:\dev\m_AI_l_EXPORT\update_github.bat` |
| Plugin sync | `scripts/sync-plugin.sh` (run with Git Bash) |
| Reference docs | `C:\dev\m_AI_l_EXPORT\workingdocs\` (`GUIDE_PUBLICATION_NPM.md`, `CHECKLIST_V1.md`) |

## 0. Pre-flight

1. `npm whoami` — must be the publishing account (a 404 on PUT usually means auth, not a missing package). Have the OTP ready if 2FA is enabled.
2. Versions consistent: `packages/core/package.json` = `packages/mcp/package.json` = `plugin/.claude-plugin/plugin.json` (sync-plugin aligns the plugin).
3. `pnpm test` at the monorepo root — all green; note the count for the report.
4. Registry baseline: `npm view @m_ai_l/core dist-tags --json` and same for mcp.

## 1. Bump — only on explicit instruction

In `packages/core`, then `packages/mcp`:

```
npm version <x.y.z | patch | prerelease --preid=rc> --no-git-tag-version
```

`--no-git-tag-version` is mandatory (SVN project; no git tags/commits from npm).

## 2. Build — order matters

`pnpm build` at the root (tsc for both packages).

**Trap:** the mcp esbuild bundle **inlines core's `dist`** (`workspace:*` resolved to `dist/index.js`, not externalized). A stale core dist ships old core code inside mcp even when the core package itself is fresh — invisible to tests. Always rebuild core before any mcp pack/publish. Note: core has **no prepack hook**; mcp's `prepack` runs tsc + esbuild automatically at pack/publish.

## 3. Plugin sync

`bash scripts/sync-plugin.sh` — syncs version + skills into `plugin/`.
Verify `plugin/.claude-plugin/plugin.json` keeps args `["-y","-p","@m_ai_l/mcp","m-ai-l-mcp"]` (the script does not touch `mcpServers`). The bare form `npx -y @m_ai_l/mcp` breaks since the package has 2 bins.

## 4. Commit SVN

Run `commit.bat` (interactive), or — until TST ships the parameterized mode — the non-interactive equivalent from the monorepo root:

```
svn update
svn add . --force
svn delete <missing files reported by svn status>
svn commit -m "Release x.y.z — <summary>"
C:\dev\common\scripts\backup_svn.bat silent
```

## 5. Push GitHub — BEFORE any stable publish

Run `update_github.bat`, or the equivalent:

```
cd C:\release\m_AI_l_mcp
svn export C:\dev\m_AI_l_EXPORT\Vibe\mcp_server . --force
git status
git add -A
git commit -m "Release x.y.z — <summary>"
git push origin main
```

- Read the `git status` output; never ignore it.
- **Known gap:** `svn export --force` never deletes — files deleted/renamed in SVN survive in the clone and on GitHub. If the release deletes/renames files, remove them manually in the clone before `git add` (until TST ships mirror semantics).
- Export takes versioned files **with local modifications** and silently drops unversioned files → step 4 must be done first; never export a dirty tree.

## 6. Pack verification — both packages

`npm pack --dry-run` in `packages/core` and `packages/mcp`. Check:

- version = the intended one;
- **README.md present** (it renders the npmjs.com page);
- core: `dist/` present, **no** `dist/coordinateur-helpers`;
- mcp: `dist/server.bundle.js`, `dist/server.d.ts`, `cli/activity-feed.js`, README.md, package.json.

## 7. Publish — core first, then mcp

```
cd packages/core
npm publish --access public          # add --tag next for a prerelease
cd ../mcp
npm publish --access public          # prepack rebuilds automatically
```

A stable version sets `latest` automatically — there is no separate promotion step. Prereleases require `--tag next`.

## 8. Post-publish verification

1. `npm view @m_ai_l/core dist-tags --json` (+ mcp) — latest/next as intended.
2. npmjs.com pages render the READMEs.
3. Registry smoke test: `npx -y -p @m_ai_l/mcp@<version> m-ai-l-activity-feed --limit 5` → JSON, newest-first (`[]` + exit 0 if no log). **Never** `npx -y @m_ai_l/mcp <cli>` — the bare form launches the default bin (the MCP server) which waits on stdio.
4. Server smoke in a client: command `npx`, args `-y -p @m_ai_l/mcp m-ai-l-mcp`.
5. Major/minor releases: fresh-machine pass (install from registry → client config → ARO → first message).

## 9. Rollback — if a critical bug ships

```
npm dist-tag add @m_ai_l/core@<previous-good> latest
npm dist-tag add @m_ai_l/mcp@<previous-good> latest
```

Never unpublish. Report immediately to the user and to MAILEXPORT/ARCHI.

## Config-migration reminder

If a release changes config resolution (e.g. removes a fallback), the user's own clients must be migrated **before** they upgrade: run the patched ARO once (it writes `~/.m_ai_l/config.json`) or set the `COMMON_PATH` env var in the client config.

## Reporting

At the end of the chain — or at any stop — report: versions published, dist-tags, test count, gate statuses, anomalies. Notify MAILEXPORT/ARCHI by mail.

````

### [M120.T13] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\update_github.bat"

### [M120.T14] CALL filesystem.read_text_file
path: "C:\\dev\\common\\scripts\\commit.bat"

### [M120.T13] RESULT filesystem.read_text_file
````text
@echo off
setlocal
chcp 65001 > nul

:: ============================================================
:: update_github.bat - Publication du serveur MCP vers GitHub
::
:: Source : copie de travail SVN  C:\dev\m_AI_l_EXPORT\Vibe\mcp_server
:: Clone  : depot git            C:\release\m_AI_l_mcp
:: Remote : https://github.com/playtosor/m_AI_l
::
:: Usage interactif : update_github.bat
:: Usage agentique  : update_github.bat "<message>" /Y
::                    ou GITHUB_MSG / AUTO=1 dans l'environnement
::
:: Prerequis : svn commit effectue sur la source (aucune modification
::             versionnee en attente). Le clone est rendu identique a
::             la source, fichiers supprimes compris.
:: ============================================================

set "SRC=C:\dev\m_AI_l_EXPORT\Vibe\mcp_server"
set "CLONE=C:\release\m_AI_l_mcp"

:: Mode agentique
set "IS_AUTO=0"
if /i "%~2"=="/Y" set "IS_AUTO=1"
if /i "%~2"=="-y" set "IS_AUTO=1"
if /i "%AUTO%"=="1" set "IS_AUTO=1"
set "MSG=%~1"
if not defined MSG if defined GITHUB_MSG set "MSG=%GITHUB_MSG%"
if not defined MSG if defined COMMIT_MSG set "MSG=%COMMIT_MSG%"

set "WORKDIR=%TEMP%\m_ai_l_publish_%RANDOM%%RANDOM%"
set "EXPORTDIR=%WORKDIR%\export"
set "STATFILE=%WORKDIR%\svn_status.txt"

if not exist "%SRC%" goto :err_src
svn info "%SRC%" > nul 2>&1
if %ERRORLEVEL% neq 0 goto :err_src
if not exist "%CLONE%\.git" goto :err_clone

echo === [1/6] Mise a jour SVN de la source ===
svn update "%SRC%"
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=svn update a echoue."
    goto :fail
)
echo.

echo === [2/6] Garde-fou : modifications SVN en attente de commit ===
mkdir "%WORKDIR%" > nul 2>&1
svn status -q "%SRC%" > "%STATFILE%" 2>&1
set "NEED_COMMIT="
for /f "usebackq delims=" %%a in ("%STATFILE%") do set "NEED_COMMIT=1"
if not defined NEED_COMMIT goto :guard_unversioned
echo --- Modifications versionnees presentes ---
type "%STATFILE%"
if "%IS_AUTO%"=="1" (
    set "ERRMSG=svn commit requis : des modifications versionnees ne sont pas committee."
    goto :fail
)
set /p CONFIRM="Publier quand meme ces modifications locales (O/N) ? : "
if /i not "%CONFIRM%"=="O" (
    echo [ANNULE] Aucun changement effectue.
    rd /s /q "%WORKDIR%" > nul 2>&1
    pause
    exit /b 0
)
:guard_unversioned
echo --- Fichiers non versionnes (jamais exportes vers GitHub) ---
svn status "%SRC%" | findstr /r /c:"^?"
echo.

echo === [3/6] Export SVN vers un dossier temporaire ===
svn export "%SRC%" "%EXPORTDIR%" > nul
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=svn export a echoue."
    goto :fail
)
echo Export OK : %EXPORTDIR%
echo.

echo === [4/6] Miroir vers le clone git (suppression des fichiers obsoletes) ===
robocopy "%EXPORTDIR%" "%CLONE%" /MIR /XD .git /R:2 /W:2 /NDL /NFL /NP
if %ERRORLEVEL% geq 8 (
    set "ERRMSG=robocopy a echoue."
    goto :fail
)
echo Miroir OK.
echo.

cd /d "%CLONE%"

echo === Etat des fichiers Git ===
git status

echo.
echo === Fichiers qui seront ignores (controle) ===
git status --ignored --short | findstr "!!"

echo.
git add -A
git diff --cached --quiet
if %ERRORLEVEL% equ 0 goto :nothing_to_publish

if not defined MSG goto :ask_msg
goto :msg_ok
:ask_msg
set /p MSG="Message de commit : "
:msg_ok
if "%MSG%"=="" (
    set "ERRMSG=Le message de commit est vide."
    goto :fail
)

echo === [5/6] Commit ===
git commit -m "%MSG%"
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=git commit a echoue."
    goto :fail
)
echo.

echo === [6/6] Push vers origin main ===
git push origin main
if %ERRORLEVEL% neq 0 (
    set "ERRMSG=git push a echoue."
    goto :fail
)
echo.
echo Done. Verifier sur https://github.com/playtosor/m_AI_l
rd /s /q "%WORKDIR%" > nul 2>&1
if "%IS_AUTO%"=="0" pause
exit /b 0

:nothing_to_publish
echo [INFO] Rien a publier : le clone est deja identique a la source SVN.
rd /s /q "%WORKDIR%" > nul 2>&1
if "%IS_AUTO%"=="0" pause
exit /b 0

:err_src
set "ERRMSG=Source introuvable ou non versionnee : %SRC%"
goto :fail
:err_clone
set "ERRMSG=Clone git introuvable : %CLONE%"

:fail
echo.
echo [ERREUR] %ERRMSG%
if exist "%WORKDIR%" rd /s /q "%WORKDIR%" > nul 2>&1
if "%IS_AUTO%"=="0" pause
exit /b 1

````

### [M120.T14] RESULT filesystem.read_text_file
````text
@echo off
setlocal
chcp 65001 > nul

:: Mode agentique : commit.bat "<message>" /Y
::   ou variables d'environnement COMMIT_MSG / AUTO=1
:: Sans argument : comportement interactif inchange.
set "IS_AUTO=0"
if /i "%~2"=="/Y" set "IS_AUTO=1"
if /i "%~2"=="-y" set "IS_AUTO=1"
if /i "%AUTO%"=="1" set "IS_AUTO=1"
set "MSG=%~1"
if not defined MSG if defined COMMIT_MSG set "MSG=%COMMIT_MSG%"

echo ========================================
echo SVN Automator Pro - Mode IA
echo ========================================

echo [1/5] Mise a jour du depot...
svn update
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Impossible de mettre a jour le depot.
    if "%IS_AUTO%"=="0" pause
    exit /b 1
)
echo.

echo [2/5] Indexation des modifications...
svn add . --force --auto-props > nul 2>&1
svn status > svn_status_tmp.txt 2>&1
for /f "tokens=1,*" %%a in (svn_status_tmp.txt) do (
    if "%%a"=="!" svn delete "%%b" > nul 2>&1
)
del svn_status_tmp.txt > nul 2>&1

echo.
echo ========================================
echo MODIFICATIONS PREVUES :
echo ========================================
for /f "tokens=1,*" %%a in ('svn status') do (
    if exist "%%b" (call :affiche "%%a" "%%b" "%%~zb") else (echo %%a  [supprime]  %%b)
)
echo ========================================
echo.

if defined MSG goto :msg_ok
set /p MSG="Message de commit : "
:msg_ok
if "%MSG%"=="" (
    echo [ERREUR] Le message est vide. Operation annulee.
    if "%IS_AUTO%"=="0" pause
    exit /b 1
)
echo.

if "%IS_AUTO%"=="1" goto :confirm_ok
set /p CONFIRM="Confirmer et envoyer (O/N) ? : "
if /i not "%CONFIRM%"=="O" (
    echo [ANNULE] Aucun changement effectue.
    pause
    exit /b 0
)
:confirm_ok

echo.
echo [3/5] Envoi vers le serveur...
svn commit -m "%MSG%" > commit_log.txt 2>&1
if %ERRORLEVEL% neq 0 goto :commit_failed
echo [SUCCES] Tout est en ligne !
if exist commit_log.txt del commit_log.txt
echo.
if "%IS_AUTO%"=="1" (
    echo [INFO] Backup SVN ignore en mode agentique.
    exit /b 0
)
echo [4/5] Verification de la sauvegarde...
call "C:\dev\common\scripts\backup_svn.bat" silent
pause
exit /b 0

:commit_failed
echo [ERREUR] Le commit a echoue.
echo --- Details de l erreur ---
type commit_log.txt
if "%IS_AUTO%"=="0" pause
exit /b 1

:affiche
set "n=%~3"
if "%n%"=="" set "n=0"
set "len=0"
set "s=%n%"
:len_loop
if not defined s goto len_done
set "s=%s:~1%"
set /a len+=1
goto len_loop
:len_done
if %len% gtr 12 goto to
if %len% gtr 9 goto go
if %len% gtr 6 goto mo
if %len% gtr 3 goto ko
echo %~1  [%n% octets]  %~2
goto :eof
:ko
set "int=%n:~0,-3%"
set "frac=%n:~-3%"
set "unit=Ko"
goto fmt
:mo
set "int=%n:~0,-6%"
set "frac=%n:~-6%"
set "unit=Mo"
goto fmt
:go
set "int=%n:~0,-9%"
set "frac=%n:~-9%"
set "unit=Go"
goto fmt
:to
set "int=%n:~0,-12%"
set "frac=%n:~-12%"
set "unit=To"
:fmt
set "d1=%frac:~0,1%"
set "d2=%frac:~1,1%"
if %d2% geq 5 set /a d1+=1
if %d1% equ 10 (
    set /a int+=1
    set "d1=0"
)
if %d1% equ 0 (echo %~1  [%int% %unit%]  %~2) else (echo %~1  [%int%.%d1% %unit%]  %~2)
goto :eof

````

### [M120.T15] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\commit.bat"

### [M120.T15] RESULT filesystem.read_text_file
````text
@echo off
call "C:\dev\common\scripts\commit.bat"

````

### [M120.T16] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs"

### [M120.T16] RESULT filesystem.list_directory
````text
[FILE] .write_check.tmp
[FILE] ADR-003-security-hardening-post-create-hook-mailbox-library-cwd.md
[FILE] ADR-004-lock-concurrency-decision.md
[FILE] CHECKLIST_1.0.1.md
[FILE] CHECKLIST_V1.md
[FILE] GUIDE_PUBLICATION_NPM.md
[FILE] SPEC_ADMIN_V3.md
````

### [M120.T17] CALL filesystem.edit_file
path: "C:\\dev\\m_AI_l_EXPORT\\.opencode\\skills\\release\\SKILL.md"
edits:
  - [0]
    oldText: "| Reference docs | `C:\\dev\\m_AI_l_EXPORT\\workingdocs\\` (`GUIDE_PUBLICATION_NPM.md`, `CHECKLIST_V1.md`) |"
    newText: |
      | Reference docs | `C:\dev\m_AI_l_EXPORT\workingdocs\` (`GUIDE_PUBLICATION_NPM.md`, `CHECKLIST_1.0.1.md`; `CHECKLIST_V1.md` = historique 1.0.0) |
      | AST-GREP gate (maintainer tool) | `Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js` — run with node, `[--sync]` |
  - [1]
    oldText: "4. Registry baseline: `npm view @m_ai_l/core dist-tags --json` and same for mcp."
    newText: |
      4. Registry baseline: `npm view @m_ai_l/core dist-tags --json` and same for mcp.
      5. AST-GREP gate: `node C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js` — must be green (runnable from any directory). It fails on an unloaded rule, an empty glob, a missed canary, or divergent canonical/mirror copies. Known real-tree violations are **report-only** (R4 `mail-routing.ts:113`, MEDIUM post-1.0.1) and do not fail it. Maintainer-only tool — see *Tooling scope* below.
  - [2]
    oldText: |
      Run `commit.bat` (interactive), or — until TST ships the parameterized mode — the non-interactive equivalent from the monorepo root:
      
      ```
      svn update
      svn add . --force
      svn delete <missing files reported by svn status>
      svn commit -m "Release x.y.z — <summary>"
      C:\dev\common\scripts\backup_svn.bat silent
      ```
    newText: |
      **Run it from the monorepo root `Vibe\mcp_server`** — the script does not `cd`, so `svn add . --force` covers the current directory only.
      
      ```
      commit.bat "Release x.y.z — <summary>" /Y
      ```
      
      Agent mode (TST, delivered): `svn update` → `svn add . --force --auto-props` → `svn delete` of missing files → `svn commit`; **exit 1 on any failure** (update, empty message, commit — details printed from `commit_log.txt`). Without arguments the interactive flow is unchanged.
      
      - **Backup is skipped in agent mode** (`[INFO] Backup SVN ignore en mode agentique`). If a backup is wanted for the release, run `C:\dev\common\scripts\backup_svn.bat silent` explicitly afterwards.
      - Read the printed "MODIFICATIONS PREVUES" list: unversioned new files must appear as added, not ignored (`I`). If a wanted file is missing, `svn add` it explicitly — an `svn:ignore` can hide it from `--force`.
      - Do **not** run it from `C:\dev\m_AI_l_EXPORT`: that would also add the derived `.opencode/` mirror (see *Tooling scope*).
  - [3]
    oldText: |
      Run `update_github.bat`, or the equivalent:
      
      ```
      cd C:\release\m_AI_l_mcp
      svn export C:\dev\m_AI_l_EXPORT\Vibe\mcp_server . --force
      git status
      git add -A
      git commit -m "Release x.y.z — <summary>"
      git push origin main
      ```
      
      - Read the `git status` output; never ignore it.
      - **Known gap:** `svn export --force` never deletes — files deleted/renamed in SVN survive in the clone and on GitHub. If the release deletes/renames files, remove them manually in the clone before `git add` (until TST ships mirror semantics).
      - Export takes versioned files **with local modifications** and silently drops unversioned files → step 4 must be done first; never export a dirty tree.
    newText: |
      ```
      update_github.bat "Release x.y.z — <summary>" /Y
      ```
      
      Agent mode (TST, delivered): `svn update` → **guard `svn status -q`** (in `/Y` mode it *fails* if versioned modifications are not committed) → `svn export` to a temp dir → `robocopy /MIR /XD .git` into the clone (**deletions are now propagated**) → `git status` + ignored-files control → `git add -A` → commit → `push origin main`. Exit 1 on any failure; "nothing to publish" exits 0.
      
      - Read the `git status` output; never ignore it.
      - Unversioned files are never exported → step 4 must be done first.
      - The export root is `Vibe\mcp_server` only: anything above it (canonical AST-GREP rules, `workingdocs\`, `.opencode\`) never reaches GitHub. `mcp_server/.gitignore` additionally ignores `audit/`, `workingdocs/`, `.opencode/`.
  - [4]
    oldText: "## Config-migration reminder"
    newText: |
      ## Tooling scope — what ships and what does not (decision A, 2026-12-13)
      
      The AST-GREP gate is a **maintainer tool**, not part of the product:
      
      | Item | Location | Versioned in SVN | On GitHub / npm |
      |---|---|---|---|
      | Canonical `sgconfig.yml` + `astgrep-rules/` (5 rules) | `C:\dev\m_AI_l_EXPORT\` (root) | yes, where the working copy covers it — targeted `svn add`, **outside** the release commit | no (above the export root) |
      | Mirror `.opencode/sgconfig.yml` + `.opencode/astgrep-rules/` | root `.opencode\` | **no — derived artifact**, regenerated by `astgrep-gate.js --sync` | no |
      | Gate script + `fixtures/` + `.ignore` | `Vibe\mcp_server\audit\astgrep-canary\` | yes (`svn add`, part of the release commit) | no (`audit/` is gitignored) |
      
      - Editing a canonical rule/config **requires** `astgrep-gate.js --sync` afterwards: the gate fails while the two copies differ. Never hand-edit the mirror.
      - Nothing here can leak into a tarball: both packages use a `files` whitelist.
      - Consequence to accept: a GitHub clone is a distribution mirror, not a full dev environment (no gate, no internal docs).
      
      ## Config-migration reminder

### [M120.T17] RESULT filesystem.edit_file
````text
````diff
Index: C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md	original
+++ C:\dev\m_AI_l_EXPORT\.opencode\skills\release\SKILL.md	modified
@@ -22,16 +22,18 @@
 | GitHub clone | `C:\release\m_AI_l_mcp` (playtosor/m_AI_l, branch main) |
 | SVN commit script | `C:\dev\m_AI_l_EXPORT\commit.bat` → `C:\dev\common\scripts\commit.bat` |
 | GitHub push script | `C:\dev\m_AI_l_EXPORT\update_github.bat` |
 | Plugin sync | `scripts/sync-plugin.sh` (run with Git Bash) |
-| Reference docs | `C:\dev\m_AI_l_EXPORT\workingdocs\` (`GUIDE_PUBLICATION_NPM.md`, `CHECKLIST_V1.md`) |
+| Reference docs | `C:\dev\m_AI_l_EXPORT\workingdocs\` (`GUIDE_PUBLICATION_NPM.md`, `CHECKLIST_1.0.1.md`; `CHECKLIST_V1.md` = historique 1.0.0) |
+| AST-GREP gate (maintainer tool) | `Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js` — run with node, `[--sync]` |
 
 ## 0. Pre-flight
 
 1. `npm whoami` — must be the publishing account (a 404 on PUT usually means auth, not a missing package). Have the OTP ready if 2FA is enabled.
 2. Versions consistent: `packages/core/package.json` = `packages/mcp/package.json` = `plugin/.claude-plugin/plugin.json` (sync-plugin aligns the plugin).
 3. `pnpm test` at the monorepo root — all green; note the count for the report.
 4. Registry baseline: `npm view @m_ai_l/core dist-tags --json` and same for mcp.
+5. AST-GREP gate: `node C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\astgrep-gate.js` — must be green (runnable from any directory). It fails on an unloaded rule, an empty glob, a missed canary, or divergent canonical/mirror copies. Known real-tree violations are **report-only** (R4 `mail-routing.ts:113`, MEDIUM post-1.0.1) and do not fail it. Maintainer-only tool — see *Tooling scope* below.
 
 ## 1. Bump — only on explicit instruction
 
 In `packages/core`, then `packages/mcp`:
@@ -54,34 +56,31 @@
 Verify `plugin/.claude-plugin/plugin.json` keeps args `["-y","-p","@m_ai_l/mcp","m-ai-l-mcp"]` (the script does not touch `mcpServers`). The bare form `npx -y @m_ai_l/mcp` breaks since the package has 2 bins.
 
 ## 4. Commit SVN
 
-Run `commit.bat` (interactive), or — until TST ships the parameterized mode — the non-interactive equivalent from the monorepo root:
+**Run it from the monorepo root `Vibe\mcp_server`** — the script does not `cd`, so `svn add . --force` covers the current directory only.
 
 ```
-svn update
-svn add . --force
-svn delete <missing files reported by svn status>
-svn commit -m "Release x.y.z — <summary>"
-C:\dev\common\scripts\backup_svn.bat silent
+commit.bat "Release x.y.z — <summary>" /Y
 ```
 
-## 5. Push GitHub — BEFORE any stable publish
+Agent mode (TST, delivered): `svn update` → `svn add . --force --auto-props` → `svn delete` of missing files → `svn commit`; **exit 1 on any failure** (update, empty message, commit — details printed from `commit_log.txt`). Without arguments the interactive flow is unchanged.
 
-Run `update_github.bat`, or the equivalent:
+- **Backup is skipped in agent mode** (`[INFO] Backup SVN ignore en mode agentique`). If a backup is wanted for the release, run `C:\dev\common\scripts\backup_svn.bat silent` explicitly afterwards.
+- Read the printed "MODIFICATIONS PREVUES" list: unversioned new files must appear as added, not ignored (`I`). If a wanted file is missing, `svn add` it explicitly — an `svn:ignore` can hide it from `--force`.
+- Do **not** run it from `C:\dev\m_AI_l_EXPORT`: that would also add the derived `.opencode/` mirror (see *Tooling scope*).
 
+## 5. Push GitHub — BEFORE any stable publish
+
 ```
-cd C:\release\m_AI_l_mcp
-svn export C:\dev\m_AI_l_EXPORT\Vibe\mcp_server . --force
-git status
-git add -A
-git commit -m "Release x.y.z — <summary>"
-git push origin main
+update_github.bat "Release x.y.z — <summary>" /Y
 ```
 
+Agent mode (TST, delivered): `svn update` → **guard `svn status -q`** (in `/Y` mode it *fails* if versioned modifications are not committed) → `svn export` to a temp dir → `robocopy /MIR /XD .git` into the clone (**deletions are now propagated**) → `git status` + ignored-files control → `git add -A` → commit → `push origin main`. Exit 1 on any failure; "nothing to publish" exits 0.
+
 - Read the `git status` output; never ignore it.
-- **Known gap:** `svn export --force` never deletes — files deleted/renamed in SVN survive in the clone and on GitHub. If the release deletes/renames files, remove them manually in the clone before `git add` (until TST ships mirror semantics).
-- Export takes versioned files **with local modifications** and silently drops unversioned files → step 4 must be done first; never export a dirty tree.
+- Unversioned files are never exported → step 4 must be done first.
+- The export root is `Vibe\mcp_server` only: anything above it (canonical AST-GREP rules, `workingdocs\`, `.opencode\`) never reaches GitHub. `mcp_server/.gitignore` additionally ignores `audit/`, `workingdocs/`, `.opencode/`.
 
 ## 6. Pack verification — both packages
 
 `npm pack --dry-run` in `packages/core` and `packages/mcp`. Check:
@@ -118,8 +117,22 @@
 ```
 
 Never unpublish. Report immediately to the user and to MAILEXPORT/ARCHI.
 
+## Tooling scope — what ships and what does not (decision A, 2026-12-13)
+
+The AST-GREP gate is a **maintainer tool**, not part of the product:
+
+| Item | Location | Versioned in SVN | On GitHub / npm |
+|---|---|---|---|
+| Canonical `sgconfig.yml` + `astgrep-rules/` (5 rules) | `C:\dev\m_AI_l_EXPORT\` (root) | yes, where the working copy covers it — targeted `svn add`, **outside** the release commit | no (above the export root) |
+| Mirror `.opencode/sgconfig.yml` + `.opencode/astgrep-rules/` | root `.opencode\` | **no — derived artifact**, regenerated by `astgrep-gate.js --sync` | no |
+| Gate script + `fixtures/` + `.ignore` | `Vibe\mcp_server\audit\astgrep-canary\` | yes (`svn add`, part of the release commit) | no (`audit/` is gitignored) |
+
+- Editing a canonical rule/config **requires** `astgrep-gate.js --sync` afterwards: the gate fails while the two copies differ. Never hand-edit the mirror.
+- Nothing here can leak into a tarball: both packages use a `files` whitelist.
+- Consequence to accept: a GitHub clone is a distribution mirror, not a full dev environment (no gate, no internal docs).
+
 ## Config-migration reminder
 
 If a release changes config resolution (e.g. removes a fallback), the user's own clients must be migrated **before** they upgrade: run the patched ARO once (it writes `~/.m_ai_l/config.json`) or set the `COMMON_PATH` env var in the client config.
 
````


````

### [M120.T18] CALL filesystem.edit_file
edits:
  - [0]
    newText: "`svn add` requis : `audit/astgrep-canary/` (dans `mcp_server`) + canonique `sgconfig.yml`/`astgrep-rules/` **à la racine `m_AI_l_EXPORT`** (add ciblé, hors commit de release) — **le miroir `.opencode/astgrep-rules/` ne se versionne pas** (artefact dérivé ; la liste initiale de la clôture était fausse sur les deux points, voir décision A ci-dessous) |"
    oldText: "`svn add` requis : `astgrep-rules/`, `.opencode/astgrep-rules/`, `audit/astgrep-canary/` |"
  - [1]
    newText: |
      Rollback : revert sentinel.ts + rebuild dist/bundle.
      
      ---
      
      ## Gate AST-GREP — périmètre de distribution : décision A (2026-12-13)
      
      **Arbitrage utilisateur : A — gate = outil mainteneur.** Statu quo d'emplacement, pas de cycle tooling, aucun impact 1.0.1. (B — gate = produit : déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin — reste possible post-1.0.1, non retenu.)
      
      **Emplacements vérifiés (2026-12-13)** :
      - canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) : **racine `C:\dev\m_AI_l_EXPORT`** ;
      - miroir `.opencode/sgconfig.yml` + `.opencode/astgrep-rules/` : **artefact dérivé**, régénéré par `astgrep-gate.js --sync` ;
      - gate + `fixtures/` + `.ignore` : `Vibe/mcp_server/audit/astgrep-canary/`.
      
      **Conséquences actées** :
      - `update_github.bat` exporte `SRC=...\Vibe\mcp_server` → le canonique (au-dessus) n'atteint jamais GitHub. `.gitignore` de `mcp_server` ignore `audit/`, `workingdocs/`, `.opencode/` → le gate et les docs internes ne partent pas non plus. **Le clone GitHub est un miroir de distribution, pas un environnement de dev complet** — accepté en A.
      - À versionner : le canonique (add ciblé, hors commit de release) + `audit/astgrep-canary/` (dans le commit de release). **Ne pas versionner le miroir.**
      - `commit.bat` ne fait pas de `cd` → `svn add . --force` porte sur le répertoire courant : le lancer depuis `Vibe\mcp_server` pour la release ; depuis la racine il ajouterait le miroir dérivé.
      - Toute édition du canonique exige `astgrep-gate.js --sync` (le gate échoue tant que les copies divergent). Ne jamais éditer le miroir à la main.
      - Tarballs npm : aucun risque, `files` en whitelist dans les deux packages.
      
      **Limite de vérification** : racine de la copie de travail SVN non localisable par mes outils (aucun `.svn` sous `m_AI_l_EXPORT` ; `C:\dev` hors répertoires autorisés). `svn info C:\dev\m_AI_l_EXPORT` tranchera si le canonique est versionnable ; sinon il reste local, hors SVN.
      
      **Documentation** : skill RELEASE (`.opencode/skills/release/SKILL.md`) — gate ajouté au pré-vol + section « Tooling scope ». Le `sgconfig.yml` canonique documente déjà canonique/miroir/gate ; **non modifié** (l'éditer imposerait un `--sync`).
      
      **Scripts TST livrés (vérifiés en lecture le 2026-12-13)** : `commit.bat` et `update_github.bat` ont les modes agentiques `"<message>" /Y` (+ `COMMIT_MSG`/`GITHUB_MSG`/`AUTO=1`), exits non-zéro sur échec, garde `svn status -q` bloquante en mode auto, miroir `robocopy /MIR /XD .git` (suppressions propagées), contrôle des fichiers ignorés. Le bug « commit.bat sort 0 même si svn commit échoue » est corrigé. Nuance : le backup SVN est **sauté en mode agentique** (intentionnel — à lancer explicitement si voulu). Skill RELEASE mis à jour : intérim « commandes équivalentes en direct » retiré.
    oldText: "Rollback : revert sentinel.ts + rebuild dist/bundle."
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"

### [M120.T18] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	original
+++ C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	modified
@@ -120,9 +120,9 @@
 | Archive conflict order | r596 | Détection de conflit avant l'append archive + vérifier le résultat du retrait (défauts connus acceptés par l'utilisateur) |
 | `archiveMail` lock | r596 | `archive-mail.ts:11` sans file lock (décision utilisateur : un agent par mailbox à la fois) |
 | Matcher partagé | r594/r596 | Matcher privé de `mailbox-repo.ts` dupliqué par `archive-message.ts` — exporter un matcher partagé |
 | Nettoyage archive-message | r596 | Import inutilisé `archiveMessagesAtPaths` + sentinel hardcodé au lieu de la constante `SENTINEL` |
-| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception. **CYCLE CLOS le 2026-12-12 (CHEF 20261212-2340, REVIEWER PASS 0 HIGH/0 MEDIUM/3 LOW)** : format projet (`ruleDirs`), globs retargetés (≥1 fichier réel chacun), polarité corrigée, R4 retargetée avec justification (pas retirée), miroir `.opencode/` produit/vérifié par le script. Gate unique : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]` — échoue si règle non chargée, glob vide, canary ± raté, copies divergentes, canary fui dans un scan normal ; violations réelles = rapport seul (la violation R4 connue ne fait pas échouer le gate). Faillibilité prouvée : REVIEWER a cassé le gate 3× sur copies temporaires, restauré vert 3× (déterministe, 29 checks). Arbre réel : R1/R2/R3/R5 = 0, R4 = 1 (ticket MEDIUM ci-dessus). Arbitrages CHEF acceptés : R1/R3 carte des verrous incomplète (rename/delete tiennent withMultiLock) ; R2 tout spread de process.env = violation, lectures clé par clé non. **À exécuter comme gate des prochains cycles + pré-vol RELEASE.** `svn add` requis : `astgrep-rules/`, `.opencode/astgrep-rules/`, `audit/astgrep-canary/` |
+| **AST-GREP gate inopérant** | OUTBOX-ORIGIN (2026-12-12) | **CYCLE AST-GREP-GATE lancé le 2026-12-12** (horloge machine ; le « 13 » initial = horloge environnement ARCHI — arbitrage HUMAN : maintenant, parallèle au pass doc, non bloquant 1.0.1 — brief CHEF, tooling only, commit HELD). Constats vérifiés au lancement : globs pré-monorepo (`Vibe/mcp_server/src` → 0 règle effective ; fichiers réels dans `packages/core/src/services/`, vérifié init-mail/upsert-handle/post-create-hook) ; **R4 cible des fichiers disparus** (`forensic-read.ts`/`forensic-inspect-routing.ts` introuvables — auditer, retargeter ou retirer avec justification) ; polarité inversée sur les **5** règles (`inside:` matche le cas conforme, les commentaires disent OUTSIDE) ; **deux copies identiques** (`sgconfig.yml` racine + `.opencode\sgconfig.yml`) → source de vérité unique à établir. Exigences : canary positif+négatif par règle, chaque glob matche ≥1 fichier réel, échec si 0 règle effective. Violations réelles → rapport + arbitrage, pas de fix auto. Aucune règle ne couvre `tools/` (nouvelles règles = backlog, hors scope). **Amendements approuvés le 2026-12-12 (escalade CHEF 1853)** : D0 conversion au format projet (`ruleDirs` + fichiers de règles — l'expérience ast-grep 0.44.1 prouve que le format inline charge 0 règle : effectiveRuleCount=0, skippedRuleCount=0 ; le format est le bloqueur, pas les globs) ; D5 canonique racine + miroir `.opencode/` produit et vérifié par le script du gate (globs `**/`,
copies byte-identiques impossibles avec ruleDirs) ; R4 retargeté (pas retiré) sur le consommateur réel → ticket `mailboxOverride` ci-dessous ; R1/R3 (rename/delete-handle sans withFileLock) rapport seul, arbitrage à réception. **CYCLE CLOS le 2026-12-12 (CHEF 20261212-2340, REVIEWER PASS 0 HIGH/0 MEDIUM/3 LOW)** : format projet (`ruleDirs`), globs retargetés (≥1 fichier réel chacun), polarité corrigée, R4 retargetée avec justification (pas retirée), miroir `.opencode/` produit/vérifié par le script. Gate unique : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]` — échoue si règle non chargée, glob vide, canary ± raté, copies divergentes, canary fui dans un scan normal ; violations réelles = rapport seul (la violation R4 connue ne fait pas échouer le gate). Faillibilité prouvée : REVIEWER a cassé le gate 3× sur copies temporaires, restauré vert 3× (déterministe, 29 checks). Arbre réel : R1/R2/R3/R5 = 0, R4 = 1 (ticket MEDIUM ci-dessus). Arbitrages CHEF acceptés : R1/R3 carte des verrous incomplète (rename/delete tiennent withMultiLock) ; R2 tout spread de process.env = violation, lectures clé par clé non. **À exécuter comme gate des prochains cycles + pré-vol RELEASE.** `svn add` requis : `audit/astgrep-canary/` (dans `mcp_server`) + canonique `sgconfig.yml`/`astgrep-rules/` **à la racine `m_AI_l_EXPORT`** (add ciblé, hors commit de release) — **le miroir `.opencode/astgrep-rules/` ne se versionne pas** (artefact dérivé ; la liste initiale de la clôture
était fausse sur les deux points, voir décision A ci-dessous) |
 | Outbox path derivation ×2 | OUTBOX-ORIGIN M2 | `write-mail.ts:104-106` : deux sites de dérivation du chemin outbox ; `resolveMemberPaths` calcule des chemins inutilisés |
 | Fusion double warning | OUTBOX-ORIGIN (décision ARCHI 2026-12-12) | Sender local non enregistré : pre-send warning + `outboxWriteFailed`, tous deux exacts — **conservés**. Fusion cosmétique (~1 ligne + tests 7/9f), LOW |
 | L1-L4 | OUTBOX-ORIGIN | 4 LOW facultatifs du verdict REVIEWER 20261212-1748 — détails dans le verdict archivé |
 | R2 scope expansion | AST-GREP-GATE (clôture) | Le glob R2 ne vise que `post-create-hook.ts` ; l'intention documentée couvre tout fichier utilisant `child_process.spawn`. Extension hors cycle — **décision ARCHI : ticket LOW, fenêtre tooling post-1.0.1 (avec R4)** |
@@ -238,4 +238,28 @@
 
 **Gates** : G1 tsc ×2 · G2 suite complète (baseline 442, compte final dans la clôture) · G3 packaging inchangé (rebuilt dist/bundle attendu) · G4 red-run : les nouveaux tests doivent échouer sur le code d'origine · commit HELD · clôture → MAILEXPORT/ARCHI.
 
 **CLÔTURE (2026-12-12, CHEF 20261212-2347)** : REVIEWER **PASS** — 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7 ; baseline 442, +36 : `sentinel-dollar-escape.test.ts`), mesuré indépendamment par EXEC, REVIEWER et CHEF. G1-G4 PASS : red-run 35 échecs / 1 passe sur le code d'origine, 36/36 après fix ; packaging inchangé (files lists), `dist/lib/sentinel.js:62` + bundle portent le remplacement par fonction ; sonde REVIEWER 32 vérifications sur dist reconstruit (projets jetables, common temporaire, activity.log live intact). D1+D2 livrés (diff limité, + EOL cosmétique) ; préfixe de message inchangé, `archive-safety.test.ts:64` vert sans modification. **D4** : aucun autre chemin d'écriture n'interprète le texte appelant — seul `rename-handle.ts:161-163` construit une chaîne depuis une variable, mais handles validés par `HandleSyntaxSchema` (aucun dollar possible) ; `message-format.ts:55` déjà une fonction. **D5** : mailboxes/outboxes toutes propres (1 sentinel ; 31 fichiers MAILEXPORT, 22 common) ; 5 archives avec queues en surnombre (bénin, lecteurs coupent au premier sentinel) ; lignes dollar uniquement dans archives, quasi toutes texte de revue légitime ; seul artefact du défaut = copie abîmée du brief CHEF 1853 dans `mailbox_EXEC_archive.md` (~l.1614). **D6** : boîte active EXEC propre ; copie abîmée en archive append-only → **décision ARCHI : laisser en l'état, documenté** (pas de réécriture d'historique pour un artefact bénin). **Commit
HELD** ; `sentinel-dollar-escape.test.ts` non versionné → `svn add` requis (couvert par commit.bat). Serveurs MCP démarrés après la reconstruction (~23h20) exécutent le writer corrigé ; les processus déjà lancés gardent le défaut jusqu'à redémarrage — règle intérim (pas de séquence dollar dans les mails) maintenue jusque-là. Rollback : revert sentinel.ts + rebuild dist/bundle.
+
+---
+
+## Gate AST-GREP — périmètre de distribution : décision A (2026-12-13)
+
+**Arbitrage utilisateur : A — gate = outil mainteneur.** Statu quo d'emplacement, pas de cycle tooling, aucun impact 1.0.1. (B — gate = produit : déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin — reste possible post-1.0.1, non retenu.)
+
+**Emplacements vérifiés (2026-12-13)** :
+- canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) : **racine `C:\dev\m_AI_l_EXPORT`** ;
+- miroir `.opencode/sgconfig.yml` + `.opencode/astgrep-rules/` : **artefact dérivé**, régénéré par `astgrep-gate.js --sync` ;
+- gate + `fixtures/` + `.ignore` : `Vibe/mcp_server/audit/astgrep-canary/`.
+
+**Conséquences actées** :
+- `update_github.bat` exporte `SRC=...\Vibe\mcp_server` → le canonique (au-dessus) n'atteint jamais GitHub. `.gitignore` de `mcp_server` ignore `audit/`, `workingdocs/`, `.opencode/` → le gate et les docs internes ne partent pas non plus. **Le clone GitHub est un miroir de distribution, pas un environnement de dev complet** — accepté en A.
+- À versionner : le canonique (add ciblé, hors commit de release) + `audit/astgrep-canary/` (dans le commit de release). **Ne pas versionner le miroir.**
+- `commit.bat` ne fait pas de `cd` → `svn add . --force` porte sur le répertoire courant : le lancer depuis `Vibe\mcp_server` pour la release ; depuis la racine il ajouterait le miroir dérivé.
+- Toute édition du canonique exige `astgrep-gate.js --sync` (le gate échoue tant que les copies divergent). Ne jamais éditer le miroir à la main.
+- Tarballs npm : aucun risque, `files` en whitelist dans les deux packages.
+
+**Limite de vérification** : racine de la copie de travail SVN non localisable par mes outils (aucun `.svn` sous `m_AI_l_EXPORT` ; `C:\dev` hors répertoires autorisés). `svn info C:\dev\m_AI_l_EXPORT` tranchera si le canonique est versionnable ; sinon il reste local, hors SVN.
+
+**Documentation** : skill RELEASE (`.opencode/skills/release/SKILL.md`) — gate ajouté au pré-vol + section « Tooling scope ». Le `sgconfig.yml` canonique documente déjà canonique/miroir/gate ; **non modifié** (l'éditer imposerait un `--sync`).
+
+**Scripts TST livrés (vérifiés en lecture le 2026-12-13)** : `commit.bat` et `update_github.bat` ont les modes agentiques `"<message>" /Y` (+ `COMMIT_MSG`/`GITHUB_MSG`/`AUTO=1`), exits non-zéro sur échec, garde `svn status -q` bloquante en mode auto, miroir `robocopy /MIR /XD .git` (suppressions propagées), contrôle des fichiers ignorés. Le bug « commit.bat sort 0 même si svn commit échoue » est corrigé. Nuance : le backup SVN est **sauté en mode agentique** (intentionnel — à lancer explicitement si voulu). Skill RELEASE mis à jour : intérim « commandes équivalentes en direct » retiré.
```


````

### [M120.T19] CALL filesystem.edit_file
edits:
  - [0]
    newText: "**Décision HUMAN 2026-12-13 : A — gate = outil mainteneur** (statu quo d'emplacement, aucun cycle tooling, aucun impact 1.0.1). À versionner : le canonique racine (add ciblé, **hors** commit de release, si la copie de travail SVN le couvre — `svn info C:\\dev\\m_AI_l_EXPORT` à vérifier) + `audit/astgrep-canary/` (dans le commit). **Miroir `.opencode/` : ne pas versionner** (artefact dérivé, régénéré par `--sync`). Toute édition du canonique exige `astgrep-gate.js --sync` (le gate échoue tant que les copies divergent). Documenté : skill RELEASE (pré-vol §0.5 + section « Tooling scope ») et backlog. B (gate = produit) reste une option post-1.0.1, non retenue."
    oldText: "Décision en attente : **A** gate = outil mainteneur (statu quo, versionner le canonique là où la copie de travail le couvre, documenter que le gate ne ship pas) ou **B** gate = produit (déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin) → cycle tooling post-1.0.1. Aucun impact sur les tarballs npm (`files` en whitelist)."
  - [1]
    newText: "- [ ] `commit.bat \"Release 1.0.1 — <résumé>\" /Y` **lancé depuis `Vibe\\mcp_server`** (le script ne fait pas de `cd` ; depuis la racine il ajouterait le miroir `.opencode/` dérivé). Modes agentiques TST livrés et vérifiés en lecture : exit 1 sur échec (le bug « sort 0 » est corrigé), **backup SVN sauté en mode auto** → le lancer explicitement si voulu. Vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `sgconfig.yml` + `astgrep-rules/` est **hors `mcp_server`** → add ciblé séparé, voir décision A en tête de checklist"
    oldText: "- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `astgrep-rules/` + `sgconfig.yml` est **hors `mcp_server`** → traité séparément, voir la correction en tête de checklist"
  - [2]
    newText: "- [ ] `update_github.bat \"Release 1.0.1 — <résumé>\" /Y` — garde `svn status -q` (échoue si des modifications versionnées ne sont pas committées), export temporaire + `robocopy /MIR /XD .git` (**suppressions propagées** — l'ancien gap est levé). Lire le `git status` affiché"
    oldText: "- [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)"
path: "C:\\dev\\m_AI_l_EXPORT\\workingdocs\\CHECKLIST_1.0.1.md"

### [M120.T19] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	original
+++ C:\dev\m_AI_l_EXPORT\workingdocs\CHECKLIST_1.0.1.md	modified
@@ -11,9 +11,9 @@
 - **SENTINEL-ESCAPE clos (gate 1.0.1 levé)** : REVIEWER PASS, 0 HIGH / 0 MEDIUM / 5 LOW. **478/478** (core 53 suites / 471 + mcp 1 suite / 7), red-run 35 échecs sur le code d'origine. Texte appelant écrit verbatim (remplacement par fonction), cause d'erreur préservée. D4 : aucun autre replace à risque. D5/D6 : mailboxes/outboxes propres ; queues de 5 archives + copie abîmée en archive EXEC = bénin, **décision ARCHI : laisser en l'état** (append-only).
 - **AST-GREP-GATE clos** : gate effectif et prouvablement faillible (REVIEWER : cassé 3×, restauré 3×, déterministe). Commande : `node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]`. Arbre réel : 1 violation connue (R4 `mail-routing.ts:113` = ticket MEDIUM post-1.0.1), R1/R2/R3/R5 = 0. `packages/` intacts sur ce cycle. **À intégrer aux gates des prochains cycles et à la pré-vol RELEASE.**
 - OUTBOX-ORIGIN clos : 442/442 à sa clôture, gates PASS (incluse dans les 478).
 - ⚠ **Non versionnés → `svn add` requis** (couvert par `commit.bat` `svn add . --force`, vérifier au status) : `packages/core/src/__tests__/write-mail-outbox-origin.test.ts`, `packages/core/src/__tests__/sentinel-dollar-escape.test.ts` (existence vérifiée 2026-12-13), `audit/astgrep-canary/` (script + `fixtures/` + `.ignore`).
-- ⚠ **Correction 2026-12-13 — emplacement du gate AST-GREP** (la ligne précédente était fausse, elle plaçait les règles dans `mcp_server`) : le canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) et le miroir `.opencode/` sont à la **racine `C:\dev\m_AI_l_EXPORT`**, donc **hors de `Vibe\mcp_server`** = hors du périmètre qu'`update_github.bat` exporte (`SRC=...\Vibe\mcp_server`). De plus `.gitignore` de `mcp_server` ignore `audit/` **et** `.opencode/` → même versionné en SVN, le gate (script + fixtures inclus) **ne part pas sur GitHub**. Le miroir `.opencode/astgrep-rules/` est un **artefact dérivé** régénéré par `astgrep-gate.js --sync` → **ne pas le versionner** (le « ×2 » de la checklist était une erreur). Décision en attente : **A** gate = outil mainteneur (statu quo, versionner le canonique là où la copie de travail le couvre, documenter que le gate ne ship pas) ou **B** gate = produit (déplacer le canonique dans `mcp_server`, adapter `PROJECT_ROOT`/`ruleDirs`, dé-ignorer le chemin) → cycle tooling post-1.0.1. Aucun impact sur les tarballs npm (`files` en whitelist).
+- ⚠ **Correction 2026-12-13 — emplacement du gate AST-GREP** (la ligne précédente était fausse, elle plaçait les règles dans `mcp_server`) : le canonique `sgconfig.yml` + `astgrep-rules/` (5 règles) et le miroir `.opencode/` sont à la **racine `C:\dev\m_AI_l_EXPORT`**, donc **hors de `Vibe\mcp_server`** = hors du périmètre qu'`update_github.bat` exporte (`SRC=...\Vibe\mcp_server`). De plus `.gitignore` de `mcp_server` ignore `audit/` **et** `.opencode/` → même versionné en SVN, le gate (script + fixtures inclus) **ne part pas sur GitHub**. Le miroir `.opencode/astgrep-rules/` est un **artefact dérivé** régénéré par `astgrep-gate.js --sync` → **ne pas le versionner** (le « ×2 » de la checklist était une erreur). **Décision HUMAN 2026-12-13 : A — gate = outil mainteneur** (statu quo d'emplacement, aucun cycle tooling, aucun impact 1.0.1). À versionner : le canonique racine (add ciblé, **hors** commit de release, si la copie de travail SVN le couvre — `svn info C:\dev\m_AI_l_EXPORT` à vérifier) + `audit/astgrep-canary/` (dans le commit). **Miroir `.opencode/` : ne pas versionner** (artefact dérivé, régénéré par `--sync`). Toute édition du canonique exige `astgrep-gate.js --sync` (le gate échoue tant que les copies divergent). Documenté : skill RELEASE (pré-vol §0.5 + section « Tooling scope ») et backlog. B (gate = produit) reste une option post-1.0.1, non retenue.
 - dist core + bundle mcp reconstruits (~23h20, ignorés par SVN) — les serveurs MCP redémarrés depuis tournent sur le writer corrigé. **La 1.0.0 publiée et les serveurs non redémarrés portent encore les cinq bugs.** Règle intérim : pas de séquence dollar littérale dans les mails tant que tous les serveurs n'ont pas redémarré.
 
 ## 0. Décisions en attente
 
@@ -35,10 +35,10 @@
 - [ ] `pnpm -r build` à la racine — ⚠ le bundle esbuild **inline le dist core** : jamais de pack mcp sur un dist core périmé
 
 ## 3. Commit SVN + push GitHub — AVANT publish
 
-- [ ] `commit.bat` (svn update + add . --force + commit) — vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `astgrep-rules/` + `sgconfig.yml` est **hors `mcp_server`** → traité séparément, voir la correction en tête de checklist
-- [ ] `update_github.bat` — lire le `git status` affiché ; suppressions/renommages SVN à répercuter manuellement dans le clone (`svn export --force` n'efface rien)
+- [ ] `commit.bat "Release 1.0.1 — <résumé>" /Y` **lancé depuis `Vibe\mcp_server`** (le script ne fait pas de `cd` ; depuis la racine il ajouterait le miroir `.opencode/` dérivé). Modes agentiques TST livrés et vérifiés en lecture : exit 1 sur échec (le bug « sort 0 » est corrigé), **backup SVN sauté en mode auto** → le lancer explicitement si voulu. Vérifier l'ajout des 2 fichiers de tests + `audit/astgrep-canary/` (script + fixtures + `.ignore`) ; le canonique `sgconfig.yml` + `astgrep-rules/` est **hors `mcp_server`** → add ciblé séparé, voir décision A en tête de checklist
+- [ ] `update_github.bat "Release 1.0.1 — <résumé>" /Y` — garde `svn status -q` (échoue si des modifications versionnées ne sont pas committées), export temporaire + `robocopy /MIR /XD .git` (**suppressions propagées** — l'ancien gap est levé). Lire le `git status` affiché
 - [ ] Plugin à jour sur GitHub avant publish (ordre sûr ; contrainte 2 bins déjà satisfaite depuis 1.0.0)
 
 ## 4. Smoke tests
 
```


````

### [M120.T20] CALL m_ai_l_mcp.write_mail
project_handle: "MAILEXPORT"
sender: "ARCHI"
recipient: "CHEF"
priority: "M"
subject: "Decision A — AST-GREP gate is a maintainer tool (corrects the closure svn add list; no cycle)"
body: |
  # Decision A — AST-GREP gate scope (HUMAN, 2026-12-13)
  
  **No cycle. No code or tooling change requested. Commit still HELD.** This message only records an arbitration and corrects one artifact of the AST-GREP-GATE closure.
  
  ## Decision
  
  HUMAN chose **A — gate = maintainer tool**: keep current locations, document that the gate does not ship. Option B (move the canonical config into `mcp_server`, adapt `PROJECT_ROOT`/`ruleDirs`, un-ignore the path) is parked post-1.0.1, not retained.
  
  ## Correction to the closure's `svn add` list
  
  The closure listed `astgrep-rules/`, `.opencode/astgrep-rules/`, `audit/astgrep-canary/`. Verified locations (2026-12-13):
  
  | Item | Real location | Version in SVN |
  |---|---|---|
  | Canonical `sgconfig.yml` + `astgrep-rules/` (5 rules) | `C:\dev\m_AI_l_EXPORT` **root**, outside `Vibe\mcp_server` | yes if the working copy covers it — targeted add, **outside** the release commit |
  | Mirror `.opencode/sgconfig.yml` + `.opencode/astgrep-rules/` | root `.opencode\` | **no — derived artifact**, regenerated by `astgrep-gate.js --sync` |
  | Gate script + `fixtures/` + `.ignore` | `Vibe\mcp_server\audit\astgrep-canary\` | yes, part of the release commit |
  
  ## Constraints to carry into the next cycles
  
  - Editing a canonical rule or config **requires** `astgrep-gate.js --sync` afterwards; the gate fails while the two copies differ. Never hand-edit the mirror.
  - `commit.bat` does not `cd`: `svn add . --force` applies to the current directory. Run it from `Vibe\mcp_server` for a release; from the root it would also add the derived mirror.
  - Accepted consequence of A: the canonical files sit above the export root of `update_github.bat`, and `mcp_server/.gitignore` ignores `audit/`, `workingdocs/`, `.opencode/` — so the gate never reaches GitHub. The clone is a distribution mirror, not a full dev environment. No tarball risk (both packages use a `files` whitelist).
  
  ## TST delivery verified (read-only check, 2026-12-13)
  
  `commit.bat` and `update_github.bat` now have agent modes (`"<message>" /Y`, plus `COMMIT_MSG`/`GITHUB_MSG`/`AUTO=1`), non-zero exits on failure, a blocking `svn status -q` guard in auto mode, and `robocopy /MIR /XD .git` mirror semantics (deletions propagated). The "commit.bat exits 0 even when svn commit fails" bug is fixed. Nuance: the SVN backup is skipped in agent mode (intentional, documented).
  
  ## Docs updated by ARCHI
  
  - `.opencode/skills/release/SKILL.md`: gate added to pre-flight, new "Tooling scope" section, interim direct-command fallbacks removed (TST modes are live).
  - `audit/backlog-messaging-2026-10-17.md`: decision A section + corrected ticket line.
  - `workingdocs/CHECKLIST_1.0.1.md`: decision recorded, commit/push steps corrected.
  
  No reply needed unless a gate or cycle depends on it. 1.0.1 remains blocked only by the user's documentation pass.

### [M120.T21] CALL m_ai_l_mcp.resolve_handle_candidates
target_handle: "TST"
current_project_handle: "MAILEXPORT"

### [M120.T20] RESULT m_ai_l_mcp.write_mail
````text
{"status":"sent","effective_sender":"ARCHI"}
````

### [M120.T21] RESULT m_ai_l_mcp.resolve_handle_candidates
````text
{"query_handle":"TST","current_project_handle":"MAILEXPORT","current_project_source":"explicit","resolution_scope_used":"common","candidates":[{"project_handle":"COMMON","project_path":"C:\\dev\\common","handle":"TST","role":"Tool Support Transverse — SVN, scripts, outils communs","status":"active","mailbox":"mailbox_TST.md","resolved_mailbox":"C:\\dev\\common\\mailbox_TST.md"}],"skipped_projects":[]}
````

### [M120.T22] CALL m_ai_l_mcp.write_mail
body: |
  # Agent-mode scripts — delivery accepted, thank you (no work requested)
  
  Read-only verification of both scripts on 2026-12-13. Everything asked for in my 2026-12-12 request is delivered:
  
  - `C:\dev\common\scripts\commit.bat`: agent mode `"<message>" /Y` (also `COMMIT_MSG` / `AUTO=1`), interactive flow unchanged without arguments, **exit 1** on update failure, empty message and commit failure (details printed from `commit_log.txt`). The "exits 0 even when svn commit fails" bug is fixed.
  - `C:\dev\m_AI_l_EXPORT\update_github.bat`: agent mode, blocking `svn status -q` guard in auto mode, export to a temp dir then `robocopy /MIR /XD .git` (deletions propagated, `.git` preserved), ignored-files control, non-zero exits, clean "nothing to publish" path.
  
  Two notes, **no change requested**:
  
  1. The SVN backup is skipped in agent mode (`[INFO] Backup SVN ignore en mode agentique`). Read as intentional; the RELEASE skill now says to run `backup_svn.bat silent` explicitly when a backup is wanted for a release.
  2. `commit.bat` does not `cd`, so `svn add . --force` covers the current directory. For releases it must be run from `Vibe\mcp_server`; from `C:\dev\m_AI_l_EXPORT` it would also add the derived `.opencode/astgrep-rules/` mirror, which must stay unversioned (HUMAN decision A, 2026-12-13: the AST-GREP gate is a maintainer tool; the mirror is regenerated by `astgrep-gate.js --sync`). Documented in the skill and the checklist — nothing to fix in the scripts.
  
  The RELEASE skill (`.opencode/skills/release/SKILL.md`) has been updated: interim "run the equivalent commands directly" fallbacks removed, your agent modes are now the documented path.
  
  No reply needed. FYI only, and thanks for the quick turnaround.
priority: "L"
project_handle: "COMMON"
recipient: "TST"
sender: "ARCHI"
sender_project_handle: "MAILEXPORT"
subject: "Agent-mode scripts verified — delivery accepted (FYI, no work requested)"

### [M120.T22] RESULT m_ai_l_mcp.write_mail
````text
{"status":"sent","effective_sender":"MAILEXPORT/ARCHI","outbox_warning":"message delivered but sender outbox write failed; not recorded in outbox"}
````

### [M120.T23] CALL filesystem.edit_file
edits:
  - [0]
    newText: |
      **Versions affectées** : 1.0.0 publiée et HEAD repo ; non couvert par r580–r596.
      
      **Reproduction live 2026-12-13** : envoi inter-projet ARCHI→TST (accusé scripts TST) → `outbox_warning` à nouveau, trace absente de l'outbox MAILEXPORT. Le serveur MCP de la session ARCHI exécute donc encore du code pré-fix (probablement `@m_ai_l/mcp` 1.0.0 depuis npm, ou un processus démarré avant la reconstruction du dist). Le fix n'atteindra cette session qu'après publication 1.0.1 + mise à jour/redémarrage du client — même constat pour les quatre autres correctifs d'intégrité.
    oldText: "**Versions affectées** : 1.0.0 publiée et HEAD repo ; non couvert par r580–r596."
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\backlog-messaging-2026-10-17.md"

### [M120.T23] RESULT filesystem.edit_file
````text
```diff
Index: C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md
===================================================================
--- C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	original
+++ C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\backlog-messaging-2026-10-17.md	modified
@@ -207,8 +207,10 @@
 - B — handle homonyme présent dans le roster destinataire (cas réel : ARCHI dans MAILEXPORT et AG) : entrée écrite **silencieusement dans l'outbox du projet destinataire** — trace mal attribuée, aucun warning. Aucune instance live trouvée (`AG\outbox_ARCHI.md` vérifié, propre).
 
 **Versions affectées** : 1.0.0 publiée et HEAD repo ; non couvert par r580–r596.
 
+**Reproduction live 2026-12-13** : envoi inter-projet ARCHI→TST (accusé scripts TST) → `outbox_warning` à nouveau, trace absente de l'outbox MAILEXPORT. Le serveur MCP de la session ARCHI exécute donc encore du code pré-fix (probablement `@m_ai_l/mcp` 1.0.0 depuis npm, ou un processus démarré avant la reconstruction du dist). Le fix n'atteindra cette session qu'après publication 1.0.1 + mise à jour/redémarrage du client — même constat pour les quatre autres correctifs d'intégrité.
+
 **Fix (D1-D2 du brief)** : résoudre l'outbox contre le projet d'ORIGINE — dérivation déjà présente dans le bloc activity-log (`senderProjectHandle || préfixe qualifié || projectHandle`), à factoriser en une seule source partagée ; handle nu pour le lookup ; si origine == projet courant, conserver `project`/`roster` existants (préserve `rosterOverride`). Best-effort conservé, warning enrichi.
 
 **Tests de régression (D4)** : T1 inter-projet sender absent du roster destinataire → outbox origine, pas de warning · T2 homonyme → outbox origine uniquement · T3 sender qualifié sans senderProjectHandle → origine via préfixe · T4 intra-projet (avec rosterOverride) inchangé · T5 échec outbox → livraison OK + warning.
 
```


````

✅ **Décision A actée et exécutée — aucun cycle, aucun impact 1.0.1.**

## Réponse concrète à ta question SVN

| Élément | Emplacement réel | À commiter ? |
|---|---|---|
| Canonique `sgconfig.yml` + `astgrep-rules/` | racine `m_AI_l_EXPORT` | **oui**, add ciblé, **hors** commit de release — si la copie de travail couvre la racine (`svn info C:\dev\m_AI_l_EXPORT` à confirmer, mes outils ne voient aucun `.svn` et `C:\dev` m'est interdit) |
| Miroir `.opencode/astgrep-rules/` | racine `.opencode\` | **non** — artefact dérivé, régénéré par `--sync` |
| Gate + `fixtures/` + `.ignore` | `Vibe\mcp_server\audit\astgrep-canary\` | **oui**, dans le commit de release |

⚠ **Piège trouvé en lisant les scripts :** `commit.bat` ne fait pas de `cd` → `svn add . --force` porte sur le répertoire courant. Lancé depuis la racine, il **ajouterait le miroir dérivé**. Pour la release : le lancer depuis `Vibe\mcp_server`.

## Fait (diffs vérifiés)

1. **Skill RELEASE** : gate ajouté au pré-vol (§0.5) + section « Tooling scope » (ce qui ship / ne ship pas). Et **intérim retiré** : TST a livré — modes `"<message>" /Y`, exit 1 sur échec (le bug « sort 0 » est corrigé), garde `svn status -q`, `robocopy /MIR /XD .git` (suppressions propagées). Nuance documentée : **backup SVN sauté en mode agentique**, à lancer explicitement si voulu.
2. **Backlog** : section décision A + liste `svn add` de la clôture corrigée (elle était fausse sur les deux points).
3. **Checklist 1.0.1** : décision enregistrée, étapes commit/push réécrites avec les modes livrés.
4. **Deux messages** : CHEF (M — décision + correction de sa clôture + contrainte `--sync`, aucun chantier) et TST (L — livraison vérifiée, acceptée, aucun travail demandé).

**Je n'ai pas touché au `sgconfig.yml` canonique** : il documente déjà canonique/miroir/gate, et l'éditer ferait échouer le gate tant que `--sync` n'est pas relancé (pas de shell ici).

## Constat en route

L'accusé inter-projet vers TST a **encore** produit `outbox_warning` → le serveur MCP de ma session tourne toujours sur du code pré-fix (probablement le 1.0.0 npm). Consigné au backlog : les cinq correctifs n'atteindront ma session qu'après **publication 1.0.1 + mise à jour du client**. La règle intérim « pas de séquence dollar littérale dans les mails » reste donc active ici.

**Chemin critique 1.0.1 : ton pass documentaire** (relecture ARO canonique + propositions README). Le code est gelé à 478/478, le flow RELEASE est prêt et à jour.


## [M121] USER - 2026-12-12T23:37:46Z

C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit  contient énormément de fichiers. C'est des fichiers de diagnostiques qui n'ont pas à être versionnés ? En tout cas les .txt et le sous-dossier astgrep-canary ?


## [M122] ASSISTANT - 2026-12-12T23:37:46Z

Je vérifie le contenu réel avant de trancher.

### [M122.T1] CALL filesystem.list_directory_with_sizes
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit"
sortBy: "size"

### [M122.T1] RESULT filesystem.list_directory_with_sizes
````text
[FILE] phase4b-tests.txt               197.64 KB
[FILE] phase4c-tests.txt               197.64 KB
[FILE] phase4-tests-chef-verify.txt    197.64 KB
[FILE] phase4a-tests.txt               197.63 KB
[FILE] phase6-tests-before.txt         197.61 KB
[FILE] cycleA-tests-before.txt         197.59 KB
[FILE] phase6-tests-after.txt          197.58 KB
[FILE] phase3-tests-before.txt         196.35 KB
[FILE] phase3-tests-after.txt          196.26 KB
[FILE] phase5-tests-before.txt         196.26 KB
[FILE] phase4-tests-before.txt         196.23 KB
[FILE] phase5-tests-after.txt          196.20 KB
[FILE] phase4-baseline-run.txt         196.20 KB
[FILE] restructure-tests-after.txt     194.96 KB
[FILE] activity-log-tests-before.txt   187.94 KB
[FILE] activity-feed-tests-after.txt   187.76 KB
[FILE] activity-log-tests-after.txt    187.68 KB
[FILE] restructure-tests-before.txt    164.08 KB
[FILE] cycleA-tests-after.txt          164.08 KB
[FILE] phase2-tests-before.txt         100.58 KB
[FILE] hygiene-tests-before-flake.txt   99.43 KB
[FILE] phase65-tests-after.txt          99.19 KB
[FILE] phase65-tests-before.txt         99.18 KB
[FILE] phase2-tests-after.txt           98.56 KB
[FILE] hygiene-tests-before.txt         94.35 KB
[FILE] hygiene-tests-after.txt          94.34 KB
[FILE] backlog-messaging-2026-10-17.md   33.43 KB
[FILE] phase3-ts-prune.txt              17.00 KB
[FILE] cycleA-report.md                 15.41 KB
[FILE] phase6-report.md                 15.39 KB
[FILE] phase4-exploratory.md            15.27 KB
[FILE] etat-des-lieux-20260811.md       15.09 KB
[FILE] deps.json                        14.85 KB
[FILE] phase4-ts-prune-chef.txt         14.10 KB
[FILE] phase6-ts-prune.txt              13.88 KB
[FILE] restructure-report.md            13.69 KB
[FILE] phase4-brief.md                  10.53 KB
[FILE] parsing-bug-investigation.md     10.17 KB
[FILE] phase4-report.md                  9.85 KB
[FILE] phase5-report.md                  9.10 KB
[FILE] ts-prune-current.txt              8.54 KB
[FILE] phase65-diff-r436-r440.txt        8.45 KB
[FILE] phase2-report.md                  8.26 KB
[FILE] phase2-ts-prune.txt               8.00 KB
[FILE] phantom-guard-report.md           8.00 KB
[FILE] phase5-ts-prune-current.txt       7.94 KB
[FILE] handover-2026-10-10.md            7.86 KB
[FILE] phase3-report.md                  7.56 KB
[FILE] phase4-preflight.md               7.55 KB
[FILE] phase65-report.md                 7.43 KB
[FILE] parsing-bug-fix-report.md         7.19 KB
[FILE] phase5-ts-prune-after.txt         6.91 KB
[FILE] hygiene-report.md                 6.22 KB
[FILE] activity-log-report.md            6.21 KB
[FILE] dist-staleness-report.md          5.50 KB
[FILE] activity-log-sender-project-report.md    4.76 KB
[FILE] archive-hygiene-report.md         4.22 KB
[FILE] phase6-knip.txt                   4.14 KB
[FILE] followups.md                      4.03 KB
[FILE] activity-feed-report.md           3.83 KB
[FILE] 03-knip-coord-report.txt          3.01 KB
[FILE] knip-current.txt                  2.08 KB
[FILE] commonpath-tests-before.txt       1.24 KB
[FILE] 04-reviewer-report.txt            1.05 KB
[FILE] commonpath-tests-after.txt         1000 B
[FILE] phase65-g7-smoke.txt                856 B
[FILE] phase6-madge.txt                    850 B
[FILE] 01-deps-utf8-report.txt             730 B
[FILE] phase65-madge-before.txt            433 B
[FILE] phase65-g3-madge.txt                421 B
[FILE] 02-madge-cycles-report.txt          352 B
[FILE] phase65-f4-mtime.txt                290 B
[FILE] tests-baseline.txt                   70 B
[DIR] astgrep-canary                 
[FILE] phase65-g1-tsc.txt                    0 B
[FILE] phase65-svn-diff-tests-before.txt        0 B
[FILE] phase65-svndiff.txt                   0 B

Total: 76 files, 1 directories
Combined size: 4.58 MB
````

### [M122.T2] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary"

### [M122.T3] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\.gitignore"

### [M122.T2] RESULT filesystem.list_directory
````text
[FILE] .ignore
[FILE] astgrep-gate.js
[DIR] fixtures
````

### [M122.T3] RESULT filesystem.read_text_file
````text
node_modules/
dist/
*.log
.DS_Store
.env
.env.local
config.json
deps.json
audit/
workingdocs/
briefs/
.opencode/
*.tsbuildinfo
coverage/
__mocks__/
concat/
concat-src.ps1
.npm-runner/
audit-test-analysis.json
knip-report.json
ts-prune_results.txt
TEST_PLAN.md
package-lock.json
src/parsers/
examples/
update_github.bat

````

### [M122.T4] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\fixtures"

### [M122.T5] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\.ignore"

### [M122.T4] RESULT filesystem.list_directory
````text
[DIR] no-fs-outside-lock
[DIR] no-mailbox-override-unvalidated
[DIR] no-process-env-spread
[DIR] no-raw-handle-in-path-join
[DIR] no-writeFileAtomic-outside-lock
````

### [M122.T5] RESULT filesystem.read_text_file
````text
# The files under fixtures/ are deliberate violations: they prove the rules
# fire. Keep them out of real scans. This file hides the whole directory from
# ast-grep; the gate scans the fixtures with --no-ignore dot.
# (Vibe/mcp_server/.gitignore already ignores audit/ as well.)
**

````

### [M122.T6] CALL filesystem.list_directory
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\fixtures\\no-mailbox-override-unvalidated"

### [M122.T7] CALL filesystem.read_text_file
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\astgrep-gate.js"
head: 45

### [M122.T6] RESULT filesystem.list_directory
````text
[DIR] must-flag
[DIR] must-pass
````

### [M122.T7] RESULT filesystem.read_text_file
````text
#!/usr/bin/env node
"use strict";
/**
 * ast-grep gate for m_AI_l_EXPORT.
 *
 *   node Vibe/mcp_server/audit/astgrep-canary/astgrep-gate.js [--sync]
 *
 * Run it from any directory. No dependency beyond Node and the `sg` binary
 * (ast-grep 0.44.1) on the PATH.
 *
 * What it checks (the gate is RED as soon as one check fails):
 *   1. Mirror: the canonical config and rule files, and their .opencode
 *      copies, are byte-identical (same file set, same content).
 *   2. Load: ast-grep loads every rule file, with the declared severity.
 *      A config that loads 0 rule looks exactly like a clean scan.
 *   3. Globs: every `files:` entry of every rule matches at least 1 real file
 *      under Vibe/mcp_server/packages.
 *   4. Canaries, per rule: every file under fixtures/<rule>/must-flag is
 *      flagged by the rule on exactly the lines its header declares
 *      (`// Expect: 3 finding(s) at lines 5, 8, 9.`), every file under
 *      fixtures/<rule>/must-pass is not flagged (by that rule, and by no
 *      rule at all).
 *   Checks 2 to 4 run against BOTH copies, each from its own location.
 *   5. Leak: a normal scan (ignore files respected) never reports a canary.
 *   6. Consistency: both copies and the ast_grep_scan command line report
 *      the same violations on the real tree.
 *
 * It then prints the real-tree violations. Report only: a violation on the
 * real tree never turns the gate red, the gate proves that the rules work.
 *
 * --sync rewrites the .opencode copies from the canonical files first. The
 * canonical files are sgconfig.yml and astgrep-rules/ at the project root.
 * Without --sync the gate never writes anything (its scratch files live in
 * the OS temp dir).
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const CANARY_ROOT = __dirname;
const PROJECT_ROOT = path.resolve(CANARY_ROOT, "..", "..", "..", "..");
const MCP_ROOT = path.join(PROJECT_ROOT, "Vibe", "mcp_server");
const REAL_TREE = path.join(MCP_ROOT, "packages");
````

### [M122.T8] CALL filesystem.search_files
path: "C:\\dev\\m_AI_l_EXPORT\\Vibe\\mcp_server\\audit\\astgrep-canary\\fixtures"
pattern: "**/*"

### [M122.T8] RESULT filesystem.search_files
````text
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-helper
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-helper\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-helper\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-helper\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-helper\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-helper\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-in-the-chain
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-in-the-chain\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-in-the-chain\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-in-the-chain\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-in-the-chain\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\arrow-function-in-the-chain\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\caller-called-both-locked-and-unlocked
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-caller-in-the-chain
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-caller-in-the-chain\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-caller-in-the-chain\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-caller-in-the-chain\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-caller-in-the-chain\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-caller-in-the-chain\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper\packages\core\src\services\delete-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper-called-under-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper-called-under-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper-called-under-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper-called-under-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper-called-under-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\exported-helper-called-under-lock\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-also-called-outside-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-also-called-outside-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-also-called-outside-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-also-called-outside-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-also-called-outside-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-also-called-outside-lock\packages\core\src\services\rename-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-never-called-by-name
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-never-called-by-name\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-never-called-by-name\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-never-called-by-name\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-never-called-by-name\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\helper-never-called-by-name\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\owner-never-called-by-name
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\owner-never-called-by-name\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\owner-never-called-by-name\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\owner-never-called-by-name\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\owner-never-called-by-name\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\owner-never-called-by-name\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\three-calls-from-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\three-calls-from-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\three-calls-from-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\three-calls-from-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\three-calls-from-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\three-calls-from-lock\packages\core\src\services\rename-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-atomic-write
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-atomic-write\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-atomic-write\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-atomic-write\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-atomic-write\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-atomic-write\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-exists-sync
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-exists-sync\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-exists-sync\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-exists-sync\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-exists-sync\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-exists-sync\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-function-and-top-level
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-function-and-top-level\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-function-and-top-level\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-function-and-top-level\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-function-and-top-level\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-function-and-top-level\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-helper
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-helper\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-helper\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-helper\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-helper\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-flag\unlocked-helper\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\inline-withFileLock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\inline-withFileLock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\inline-withFileLock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\inline-withFileLock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\inline-withFileLock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\inline-withFileLock\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\lock-without-fs-call
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\lock-without-fs-call\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\lock-without-fs-call\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\lock-without-fs-call\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\lock-without-fs-call\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\lock-without-fs-call\packages\core\src\services\init-mail.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withFileLock-two-call-helpers
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withFileLock-two-call-helpers\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-rollback-under-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core\src\services\delete-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-two-call-helpers
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-two-call-helpers\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-fs-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core\src\services\rename-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\other-call-mistaken-for-validator
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\other-call-mistaken-for-validator\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\other-call-mistaken-for-validator\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\other-call-mistaken-for-validator\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\other-call-mistaken-for-validator\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\other-call-mistaken-for-validator\packages\core\src\services\mail-routing.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return\packages\core\src\services\mail-routing.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return-snake-case
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return-snake-case\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return-snake-case\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return-snake-case\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return-snake-case\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\unvalidated-return-snake-case\packages\core\src\services\mail-routing.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-called-only-elsewhere
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-called-only-elsewhere\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-called-only-elsewhere\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-called-only-elsewhere\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-called-only-elsewhere\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-called-only-elsewhere\packages\core\src\services\mail-routing.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-referenced-not-called
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-referenced-not-called\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-referenced-not-called\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-referenced-not-called\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-referenced-not-called\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-flag\validator-referenced-not-called\packages\core\src\services\mail-routing.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass\validated-shapes
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass\validated-shapes\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass\validated-shapes\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass\validated-shapes\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass\validated-shapes\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-mailbox-override-unvalidated\must-pass\validated-shapes\packages\core\src\services\mail-routing.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread\packages\core\src\services\post-create-hook.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-bracket-access
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-bracket-access\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-bracket-access\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-bracket-access\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-bracket-access\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-bracket-access\packages\core\src\services\post-create-hook.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-inside-buildChildEnv
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-inside-buildChildEnv\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-inside-buildChildEnv\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-inside-buildChildEnv\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-inside-buildChildEnv\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-flag\env-spread-inside-buildChildEnv\packages\core\src\services\post-create-hook.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\key-by-key-and-other-spreads
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\key-by-key-and-other-spreads\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\key-by-key-and-other-spreads\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\key-by-key-and-other-spreads\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\key-by-key-and-other-spreads\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\key-by-key-and-other-spreads\packages\core\src\services\post-create-hook.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\not-process-env
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\not-process-env\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\not-process-env\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\not-process-env\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\not-process-env\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-process-env-spread\must-pass\not-process-env\packages\core\src\services\post-create-hook.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\not-normalized-elsewhere
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\not-normalized-elsewhere\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\not-normalized-elsewhere\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\not-normalized-elsewhere\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\not-normalized-elsewhere\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\not-normalized-elsewhere\packages\core\src\services\not-normalized.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-handle
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-handle\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-handle\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-handle\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-handle\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-handle\packages\core\src\services\raw-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-next-to-normalized
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-next-to-normalized\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-next-to-normalized\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-next-to-normalized\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-next-to-normalized\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-flag\raw-next-to-normalized\packages\core\src\services\raw-next-to-normalized.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\compliant-shapes
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\compliant-shapes\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\compliant-shapes\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\compliant-shapes\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\compliant-shapes\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\compliant-shapes\packages\core\src\services\compliant-shapes.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\repositories-paths-from-helpers
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\repositories-paths-from-helpers\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\repositories-paths-from-helpers\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\repositories-paths-from-helpers\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\repositories-paths-from-helpers\packages\core\src\repositories
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-raw-handle-in-path-join\must-pass\repositories-paths-from-helpers\packages\core\src\repositories\compliant-repository.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-helper
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-helper\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-helper\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-helper\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-helper\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-helper\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-in-the-chain
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-in-the-chain\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-in-the-chain\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-in-the-chain\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-in-the-chain\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\arrow-function-in-the-chain\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\caller-called-both-locked-and-unlocked
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\caller-called-both-locked-and-unlocked\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-caller-in-the-chain
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-caller-in-the-chain\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-caller-in-the-chain\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-caller-in-the-chain\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-caller-in-the-chain\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-caller-in-the-chain\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper\packages\core\src\services\delete-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper-called-under-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper-called-under-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper-called-under-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper-called-under-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper-called-under-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\exported-helper-called-under-lock\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\helper-never-called-by-name
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\helper-never-called-by-name\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\helper-never-called-by-name\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\helper-never-called-by-name\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\helper-never-called-by-name\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\helper-never-called-by-name\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\owner-never-called-by-name
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\owner-never-called-by-name\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\owner-never-called-by-name\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\owner-never-called-by-name\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\owner-never-called-by-name\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\owner-never-called-by-name\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-function
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-function\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-function\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-function\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-function\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-function\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-helper
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-helper\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-helper\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-helper\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-helper\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-flag\unlocked-helper\packages\core\src\services\rename-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\helper-called-directly-from-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\helper-called-directly-from-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\helper-called-directly-from-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\helper-called-directly-from-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\helper-called-directly-from-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\helper-called-directly-from-lock\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\inline-withFileLock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\inline-withFileLock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\inline-withFileLock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\inline-withFileLock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\inline-withFileLock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\inline-withFileLock\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withFileLock-two-call-helpers
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withFileLock-two-call-helpers\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withFileLock-two-call-helpers\packages\core\src\services\upsert-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-rollback-under-lock
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-rollback-under-lock\packages\core\src\services\delete-handle.ts
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-two-call-helpers
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-two-call-helpers\packages
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core\src
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core\src\services
C:\dev\m_AI_l_EXPORT\Vibe\mcp_server\audit\astgrep-canary\fixtures\no-writeFileAtomic-outside-lock\must-pass\withMultiLock-two-call-helpers\packages\core\src\services\rename-handle.ts
````

### [M122.T9] CALL Fetch.fetch
url: "https://svnbook.red-bean.com/en/1.8/svn.advanced.props.special.ignore.html"
max_length: 6000

### [M122.T10] CALL Fetch.fetch
url: "https://stackoverflow.com/questions/4106940/svn-add-adds-even-those-files-which-are-ignored"
max_length: 4000

### [M122.T9] RESULT Fetch.fetch
````text
Contents of https://svnbook.red-bean.com/en/1.8/svn.advanced.props.special.ignore.html:
<error>Page failed to be simplified from HTML</error>
````

### [M122.T10] RESULT Fetch.fetch
````text
Error executing tool fetch: When fetching robots.txt (https://stackoverflow.com/robots.txt), received status 403 so assuming that autonomous fetching is not allowed, the user can try manually fetching by using the fetch prompt
````

Vérifié dans le dossier (76 fichiers, 4,58 Mo) — **d'accord pour les `.txt`, pas d'accord pour `astgrep-canary`**. Ce sont trois natures différentes, pas un lot de diagnostics.

| Contenu | Poids réel | Nature | SVN |
|---|---|---|---|
| **51 `.txt`** (logs de tests, ts-prune, knip, madge, diffs) | **4,33 Mo** — 94 % du dossier, dont 3,56 Mo pour les 19 seuls logs de tests | sortie machine **régénérable** (`pnpm test` & co), périmée dès que le code bouge | **non** |
| `deps.json` | 15 Ko | généré (déjà listé nommément dans `.gitignore`) | **non** |
| **24 `.md`** (rapports de cycle, briefs, investigations, `backlog-messaging`, `followups`, `handover`, `etat-des-lieux`) | 237 Ko | **mémoire du projet** : décisions, verdicts, rationale. Non régénérable | **oui** |
| **`astgrep-canary/`** (`astgrep-gate.js` + `.ignore` + 5 dossiers de fixtures) | ~50 Ko | **code source du gate**, pas sa sortie | **oui** |

## Pourquoi `astgrep-canary` doit être versionné

Ce n'est pas un artefact de diagnostic : c'est l'outil qui **prouve que les règles AST-GREP fonctionnent**, avec ses canaries positifs/négatifs. CHEF vient de passer un cycle à le rendre faillible-démontré (cassé 3×, restauré 3×). S'il n'existe que sur ce disque, une panne le supprime et le gate redevient une promesse. C'est exactement la décision A que vous avez tranchée : **source en SVN, pas sur GitHub, pas dans npm**.

Point vérifié qui rend le filtrage sûr : **toutes les fixtures sont des `.ts`, aucun `.txt`** → une règle d'ignore `*.txt` ne peut pas casser le gate.

## Ce que ça change (et ne change pas) à la publication

`.gitignore` de `mcp_server` ignore `audit/` **en entier** → rien de tout ceci n'atteint GitHub, quelle que soit la décision SVN. Et les tarballs npm sont en whitelist `files`. **L'enjeu est donc uniquement la sauvegarde et l'historique SVN**, zéro impact consommateur.

## Mécanique — bonne nouvelle sur `commit.bat`

`svn add . --force` **respecte `svn:ignore`** : le SVN Book recommande précisément cette forme plutôt qu'un wildcard, « the `--force` option will cause Subversion to crawl through that directory, adding unversioned files while still honoring the `svn:ignore` property » [[3]]. Un wildcard `svn add *` les court-circuiterait, mais TST n'en utilise pas. Donc l'ignore suffit, pas besoin de toucher au script.

```powershell
cd C:\dev\m_AI_l_EXPORT\Vibe\mcp_server
svn status audit          # ? = non versionné · I = ignoré · vide = déjà versionné

svn propset svn:ignore "*.txt
deps.json" audit
```

`svn:ignore` est **non récursif** (il ne porte que sur le dossier où il est posé) [[3]] — les `.txt` sont tous à la racine d'`audit/`, donc une seule propriété suffit, et `astgrep-canary/` n'est pas affecté.

⚠ **Si les `.txt` sont déjà versionnés, l'ignore ne fera rien** : « Versioned files and folders can never be ignored » [[1]]. Il faut d'abord les dé-versionner en gardant les fichiers locaux :

```powershell
Get-ChildItem audit\*.txt | ForEach-Object { svn rm --keep-local $_.FullName }
```

**Limite honnête** : je ne peux pas déterminer l'état SVN actuel — pas de shell, aucun `.svn` visible depuis mes répertoires autorisés. Le `svn status audit` ci-dessus tranche ; s'ils sont déjà dedans (probable, `commit.bat` tourne depuis des mois), c'est le `svn rm --keep-local` qu'il faut, pas seulement la propriété.

**Ma proposition par défaut** : les 3 buckets ci-dessus. Si vous voulez garder les logs comme preuve de gate, l'alternative est de les déplacer hors de l'arbre versionné (ex. `audit/logs/` avec `svn:ignore` sur ce sous-dossier) plutôt que de les commiter — 400 Ko de plus par cycle, ~40 Mo sur cent cycles.

Je consigne la décision dans la checklist 1.0.1 et le backlog dès que vous tranchez ?


## [M123] USER - 2026-12-12T23:46:23Z

ok j'ai posé les ignore, retiré de svn les .txt déjà versionné et lancé le commit. Un message de commit à suggérer ? 


## [M124] ASSISTANT - 2026-12-12T23:46:23Z

Suggestion — en une ligne, compatible `commit.bat "<message>" /Y` :

```
Integrity fixes: outbox origin + sentinel dollar escape (478 tests); AST-GREP canary gate; MCP-first ARO + consumer READMEs; unversion audit logs
```

Variante plus courte si vous préférez :

```
Fix outbox-origin & sentinel-escape (478 tests), add AST-GREP gate, MCP-first ARO, consumer docs, unversion audit logs
```

Deux points de vigilance sur le libellé :

- **Ne pas l'appeler « Release 1.0.1 »** : les manifests sont encore à 1.0.0 — le bump fait partie du flow RELEASE (§1), après votre pass doc. Ce commit est le socle code+docs+tooling pré-release ; le commit de release proprement dit sera celui du bump + sync-plugin.
- Si le commit a été lancé depuis la racine `m_AI_l_EXPORT`, il embarque aussi le canonique `sgconfig.yml` + `astgrep-rules/` (décision A) et le skill RELEASE — la mention « AST-GREP canary gate » couvre l'ensemble ; rien à changer au message.

Et un contrôle post-commit utile : `svn status` doit être propre côté `mcp_server` (les 2 fichiers de tests + `audit/astgrep-canary/` bien passés en versionné, les `.txt` en `I` et non plus en `?`). Si un `?` subsiste sur un fichier attendu, c'est un `svn add` oublié — dites-le-moi.

