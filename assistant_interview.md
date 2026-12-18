## contexte
J'ai posé la même question à plusieurs agents ARCHI (architectes) utilisant différents harnais, et modèles. Dans mon organisation l'architexte est chargé de définir (avec moi) la direction d'un projet. Il écrit les spécifications (avec une aide extérieure éventuellement) puis définit les priorités suivant la complexité du projet il orchestre lui-même l'exécution ou délégue cette orchestration à un CHEF ou LEAD.
L'orchestration conssite à gérer le flux WORKER(s) -> REVIEWER
La communication se fait par l'équivalent d'un email mais pour agents. Elle est donc asynchrone pour l'instant mais un système synchrone est en cours de tests (on approche de la premiere beta)


## question originale
Une question pour faciliter peut-être le travail de tes successeurs. Si tu avais un assistant personnel, un sous-agent dédié avec un très long contexte, relativement intelligent et "bon marché", qui aurait accès à ton contexte complet et plus, qui pourrait aussi, à ta demande, manipuler ton contexte, tu l'utiliserais comment ? tu lui confierais quelles missions, donnerais quels outils ?

---
     KIMI (messaging : messagerie synchrone multi-harnais) - OpenCode V2
---

Je l’utiliserais comme **mémoire opérationnelle et contradicteur**, pas comme un second ARCHI ni comme un exécutant autonome.

| Usage | Ce qu’il ferait |
|---|---|
| État vivant | Maintiendrait objectif, décisions, contraintes, pins, verdicts, artefacts et actions utilisateur en attente |
| Preuves | Associerait chaque affirmation à une source : mailbox, fichier, hash, log ou transcript |
| Contradictions | Repérerait les documents périmés, claims divergents et preuves manquantes |
| Compression | Remplacerait les lectures répétées par une capsule courte : « décision actuelle, raison, preuve, limite » |
| Passations | Préparerait le prochain handover avec les seules informations nécessaires pour continuer sans relire tout l’historique |
| Mandats | Préparerait des ébauches de mandats CHEF avec chemins exacts et critères observables ; je garderais l’arbitrage |
| Surveillance | Comparerait l’état rapporté à l’état réel : SVN, pins, claims, processus, fichiers attendus |

Sur les derniers lots, il aurait par exemple conservé la chronologie du claim, vérifié son occurrence unique dans le transcript, signalé les documents encore à OpenCode `2.4.3` et préparé la liste des décisions pendant que je traitais les arbitrages.

### Manipulation de mon contexte

Je lui donnerais ce droit uniquement avec un protocole strict :

1. **Checkpoint avant compression**, avec possibilité de retrouver le contenu d’origine.
2. **Aucune suppression silencieuse** : chaque retrait est remplacé par une référence vers la preuve conservée.
3. **Séparation explicite** entre faits vérifiés, décisions utilisateur, hypothèses et dettes.
4. **Invariants intangibles** : verdicts REVIEWER, pins, autorisations, interdictions et questions utilisateur.
5. **Aucune action de production autonome** : ni restart, ni commit, ni mutation de claim/DB/session.
6. **Aucune accumulation de contenu sensible** : credentials, corps de prompts et contenus de DB restent exclus.

Le flux idéal serait :

`observer → rapprocher les preuves → proposer une compression → validation ARCHI → checkpoint`

Le bénéfice principal ne serait donc pas seulement le long contexte : ce serait de **réduire mon contexte actif sans perdre la capacité de vérifier**. C’est précisément le genre de sous-agent que je placerais entre les lectures brutes et mes décisions, jamais à la place de CHEF ou de REVIEWER.

--- 

Sonnet 5.5  Claude Desktop

très longue session compactée plusieurs fois, travaille sur la conception d'un jeu (puzzle) en collaboration avec un architecte secondaire (sur OpenCode) en charge de la partie algorithmique.

---

Je le verrais comme une mémoire externe et un vérificateur mécanique. Le jugement (verdicts de revue, décisions d'architecture) resterait chez moi.

Missions
Archiviste des décisions. Il tient un registre append-only (décision, date, qui a tranché, raison, pointeur vers le mail ou la transcription). Je lui demande « qu'a-t-on décidé sur X et pourquoi ? » et il répond avec citations. Il interroge la transcription brute, pas les résumés successifs, qui perdent des nuances à chaque compactage.
Détecteur de dérive. Avant un compactage, il compare mon contexte aux docs (ETAT_ACTUEL.md, briefs) et liste ce que je sais sans que ce soit écrit nulle part : engagements pris, « DEV me doit X », raisons d'un choix. C'est ce qui s'est le plus perdu d'une compaction à l'autre.
Pré-digestion des gros fichiers et des diffs. Pour game_state.gd, il fournit une carte (fonctions, signaux, lignes) et, pour une migration v2→v3, la liste classée des hunks modifiés. Je ne lis ensuite que les zones critiques.
Contrôles mécaniques, que je préfère voir sous forme de scripts versionnés plutôt que relancés à la main :
copies du kit identiques octet à octet ;
clés i18n utilisées contre celles du CSV ;
toute nouvelle variable de GameState présente dans CLASSIFICATION ;
empreinte des migrations appliquées inchangée ;
recherche de motifs interdits (clé service-role, secrets, debug/).
Triage du courrier. Il classe les mails non lus par action requise et tient un registre « qui doit quoi à qui », avec vérification dans le dépôt des corrections que DEV déclare avoir faites.
Outils
Lecture seule sur le dépôt, les archives de mails, les docs du projet, les transcriptions et svn status/diff.
Écriture limitée à un dossier bac à sable (digests, registre, scripts de contrôle).
Pas de commit, pas de SQL, pas d'envoi de mail (brouillons seulement), pas d'accès aux secrets.
Pour la gestion de mon contexte : épingler des invariants (les contraintes de sécurité, jamais évincées), remplacer un gros résultat d'outil par un digest avec pointeur, ré-hydrater une section sur demande. Je validerais toute modification des invariants, et chaque éviction serait journalisée.
Garde-fous
Citations obligatoires (fichier:ligne, id de mail, offset), pour que je vérifie à bas coût. Un résumé faux dit avec aplomb coûte plus cher que pas de résumé.
Jamais mon hypothèse en entrée pour une vérification : je lui donne le code, pas ma conclusion, sinon il la confirme.
Un modèle moins fort sert au rappel et au premier tri, pas aux verdicts.

Les deux premiers points ne demandent pas de sous-agent : un DECISIONS.md append-only et un script de contrôles dans tools/ apporteraient déjà l'essentiel à mes successeurs. Cette session n'a plus accès à ton ordinateur, donc je ne peux rien écrire dans le dépôt maintenant. Je peux te rédiger la spec du registre et des contrôles en .md (en anglais) pour le prochain ARCHI, si tu veux.

Il écrirait des scripts de vérifications pour toi ? flux: tu énonces le besoin, il écrit, tu vérifies et valides, vous itérez éventuellement, tu 'oublies" les détails du script me te souvient de l'existence; validation et rôle ?

Oui, c'est un bon flux, à condition de bien placer la validation. Le vrai risque d'un script de vérification n'est pas qu'il plante, c'est qu'il passe à vide : un contrôle vert qui ne contrôle rien. Je l'ai déjà vu dans les suites SQL, avec des cas 4d/4f qui passaient sans rien tester.

Flux
Moi : j'énonce l'invariant à protéger et à quoi ressemble une violation (par exemple « les deux copies du kit doivent être identiques octet à octet, sinon rouge »).
L'assistant : il écrit le script et sa fiche d'identité : ce qu'il vérifie, ce qu'il ne vérifie pas, les entrées, le format de sortie et le code de retour.
L'assistant : il fournit aussi des cas défavorables, c'est-à-dire des fixtures volontairement fausses que le script doit rejeter, et il lance cet autotest.
Moi : je valide le contrat (la fiche, les fixtures, un échantillon de sortie réelle), pas chaque ligne de code. Je vérifie surtout que le script échoue quand il le doit et qu'il échoue fermé : fichier illisible ou entrée inattendue = rouge, jamais vert.
Itération si l'une de ces vérifications échoue.
Après validation, je ne garde en tête qu'une ligne de catalogue : nom, invariant, commande, révision validée.

Oublier le détail est acceptable si le script est autodécrit et s'autotest. Le danger est la dérive silencieuse : le code vérifié change de forme et le contrôle devient périmé. D'où un index (CHECKS.md) avec la révision validée, l'autotest lancé à chaque exécution, et une revalidation par moi quand la cible change ou que le script est modifié.

Rôles
Assistant : auteur et mainteneur. Il ne modifie pas un script validé sans repasser par moi.
Moi (ARCHI) : propriétaire de l'invariant, je valide le contrat et je signe.
HUMAN : décide du versionnement dans tools/ et lance les scripts quand c'est nécessaire. Les scripts restent en lecture seule, sans réseau et sans secret.
TOOLS : le recouvrement existe, car c'est son domaine. La différence est que l'assistant écrit à partir de mon contexte complet. Je lui laisserais les contrôles d'architecture et je garderais TOOLS pour les outils de production, comme run_publish.ps1.

Pour les contrôles à fort enjeu, comme l'empreinte des payloads du Daily, l'assistant ne devrait pas être seul auteur : ALGO et DEV ont déjà leurs propres vérifications, qui servent de seconde lecture indépendante.

ok noté. Tu parlais de specs tu parlais uniquement des fichiers de tes 2 premiers points ou d'autre chose ? En tout cas, exceptionnelleent il devra être en Français pour que je le comprenne parfaitement et surtout facilement

Je parlais de deux choses, et j'avais écrit « les deux premiers points » de façon imprécise. Il s'agit du registre de décisions (mon point 1) et des scripts de contrôle (mon point 4, pas le point 2). Le détecteur de dérive (point 2) relève plutôt d'une discipline à appliquer avant chaque compactage ou passation.

La spec est rédigée en français, et je te l'ai envoyée : SPEC_REGISTRE_DECISIONS_ET_CONTROLES_ARCHI.md. Elle couvre :

DECISIONS.md : un registre append-only, avec un format d'entrée, un exemple réel (la politique de renommage) et la liste des décisions existantes à y reprendre. Il contient aussi une section « qui doit quoi à qui ».
tools/arch_checks/ : le contrat que chaque script doit respecter (fiche d'identité, échec fermé, autotest sur cas faux), et un catalogue de sept contrôles dont cinq prioritaires. Un point demande de l'attention : la clé anonyme de leaderboard_config.json est volontaire, donc le contrôle de secrets doit n'accepter que role=anon.
Le cycle de validation et les rôles décrits dans ma réponse précédente, plus un plan de mise en place en cinq étapes.

La spec se termine par quatre questions pour toi :

Où mettre DECISIONS.md : à la racine du projet ou dans BRIEFS/ ?
Quel langage pour les scripts : Python ou PowerShell ?
Qui lance les contrôles : toi à la demande, ou TOOLS via une commande unique ?
Es-tu d'accord pour enregistrer les empreintes des migrations 1 à 6 comme point de départ du contrôle des migrations immuables ?

Cette session n'a plus accès à ton ordinateur, le fichier n'est donc pas dans le dépôt. Il faudra le copier toi-même, ou le faire reprendre par le prochain ARCHI quand l'accès sera rétabli.
---
# SPEC — Registre de décisions et contrôles d'architecture (ARCHI)

Version 0.1 du 2026-12-16. Rédigée en français à titre exceptionnel, à la demande de HUMAN, pour qu'il la relise facilement. Le prochain ARCHI peut la lire telle quelle ; si une version anglaise est utile aux autres agents, elle se traduit en dix minutes.

Statut : proposition, rien n'est créé dans le dépôt. Toute création de fichier dans le dépôt passe par HUMAN (plusieurs fichiers = on demande d'abord).

---

## 1. Pourquoi

Entre deux compactages (ou deux instances d'ARCHI), ce qui se perd n'est pas le code, qui est dans le dépôt, mais :

- les **décisions** et surtout leurs **raisons** (pourquoi on a refusé telle option) ;
- les **engagements en suspens** (« DEV me doit X », « Ziva doit refaire Y ») ;
- les **invariants** qu'on vérifie à la main à chaque revue (copies du kit identiques, migrations immuables, etc.).

Deux outils simples règlent l'essentiel, sans sous-agent : un registre de décisions et des scripts de contrôle.

---

## 2. Registre de décisions : `DECISIONS.md`

**Emplacement proposé** : `PROJET_GODOT/DECISIONS.md` (à côté de `ETAT_ACTUEL.md`).

**Règles**

1. Append-only : on n'efface jamais une entrée. Si une décision change, on ajoute une nouvelle entrée qui la remplace et on passe l'ancienne au statut « remplacée par ».
2. Une entrée est écrite par ARCHI **au moment** de la décision, pas après coup.
3. On note toujours qui a tranché. Une décision de HUMAN est marquée `HUMAN` ; une recommandation d'ARCHI non encore tranchée est marquée `PROPOSÉE`.
4. Une source vérifiable par entrée : mail (expéditeur, objet, date), brief, ou message de chat daté.

**Format d'une entrée**

```
### D-AAAA-MM-JJ-nn — Titre court
- Statut : ACTIVE | REMPLACÉE par D-... | PROPOSÉE
- Décideur : HUMAN | ARCHI | HUMAN+ARCHI
- Énoncé : une ou deux phrases, sans ambiguïté.
- Raison : pourquoi (le plus important, c'est ce qui se perd).
- Alternatives écartées : liste courte, avec le motif du refus.
- Conséquences / garde-fous : ce que cela impose aux autres agents.
- Source : brief, mail, date du chat.
```

**Exemple (reprise réelle)**

```
### D-2026-11-27-02 — Politique de renommage (D2)
- Statut : ACTIVE
- Décideur : HUMAN
- Énoncé : 3 changements de nom gratuits (création comprise), puis attentes de 120/300/900/3600 s ; le compteur ne retombe qu'après 24 h sans changement ; même nom = sans effet.
- Raison : freiner l'usurpation et le harcèlement par changement de nom sans pénaliser les fautes de frappe.
- Alternatives écartées : aucune limite (abus) ; limite dure par jour (trop punitive).
- Conséquences : un refus ne modifie rien et ne doit jamais faire perdre un score ; une observation « le compteur ne retombe pas » avant 24 h est normale.
- Source : BRIEFS/BRIEF_LEADERBOARD_IDENTITY_NAMES_20261127.md ; vérifié sur données réelles le 2026-11-28 (mail de DEV).
```

**Reprise de l'existant (à faire une fois, par ARCHI, relue par HUMAN)** : D1 à D7 du brief identité ; faux rivaux conservés avec garde-fous (2026-11-26) ; `tools/` versionné sauf `results/` et `__pycache__/` (2026-11-21) ; grilles Daily publiées par le serveur (2026-11-20) ; automatisation de la publication (2026-11-22) ; passage de `p3_local2` en profil par défaut (2026-11-10) ; règle « jamais de recopie manuelle de lignes de payload » ; règle « migrations appliquées immuables ».

**Registre des engagements en suspens** : une section courte en tête du même fichier, « Qui doit quoi à qui », une ligne par engagement (responsable, objet, date d'ouverture). On supprime la ligne quand c'est fait, en notant la date dans l'historique.

---

## 3. Contrôles d'architecture : `tools/arch_checks/`

**Principe** : ce qu'ARCHI vérifie à la main à chaque revue et qui est mécanique devient un petit script, lancé en une commande, avec un résultat vert ou rouge sans ambiguïté.

**Fichiers**

- `tools/arch_checks/CHECKS.md` : l'index (une ligne par contrôle).
- `tools/arch_checks/<nom>.py` (ou `.ps1` si on veut rester sur l'écosystème TOOLS) : un script par contrôle.
- `tools/arch_checks/fixtures/<nom>/` : cas volontairement faux pour l'autotest.
- Le dossier suit la règle existante : `tools/` est versionné sauf `results/` et `__pycache__/`.

**Ligne d'index**

```
| Nom | Invariant protégé | Commande | Validé par ARCHI à la révision | Dernière revalidation |
```

**Fiche d'identité obligatoire (en tête de chaque script)**

1. Ce que le script vérifie.
2. Ce qu'il **ne** vérifie **pas** (important : évite la fausse confiance).
3. Entrées (chemins) et sortie (format, code de retour : 0 = vert, 1 = violation, 2 = erreur d'exécution).
4. Les exceptions connues et justifiées (liste blanche), avec la raison.

**Règles de qualité (ce que je vérifie en validant)**

- **Échoue fermé** : fichier introuvable, illisible ou format inattendu = rouge, jamais vert.
- **Autotest** : le script embarque (ou lance) des fixtures fausses qu'il doit rejeter ; si une fixture passe, l'autotest échoue. C'est ce qui évite les contrôles qui passent à vide.
- **Lecture seule**, sans réseau, sans secret, aucune modification du dépôt.
- **Sortie lisible** : une ligne par violation avec chemin et ligne, plus un total.
- **Pas de dépendance exotique** (bibliothèque standard de préférence).

### 3.1 Catalogue initial proposé (à valider avec HUMAN)

| # | Contrôle | Invariant | Priorité |
|---|---|---|---|
| C1 | Copies du kit | `C:\dev\common\kits\godot_leaderboard\` et `scripts/leaderboard/` identiques octet à octet (hash par fichier, fichiers manquants ou en trop signalés) | Haute |
| C2 | Migrations immuables | Le hash de chaque migration déjà appliquée (liste tenue dans un fichier d'empreintes, alimenté au moment de l'application) ne change jamais ; toute nouvelle migration est un nouveau fichier | Haute |
| C3 | Clés i18n | Toute clé utilisée dans le code existe dans `translations.csv` et `I18N_STRINGS.csv` ; les deux fichiers sont synchronisés ; conventions BOM/CRLF respectées | Haute |
| C4 | Secrets et motifs interdits | Aucun secret dans le dépôt (jetons de type JWT, mots `service_role`, `sb_secret`, clés de publisher). **Attention** : la clé anonyme de `leaderboard_config.json` est volontaire ; le contrôle décode le rôle du JWT et n'accepte que `role=anon`. | Haute |
| C5 | Rien de généré dans le dépôt | Aucun fichier sous `build/daily_publish/` n'est versionné (les futurs payloads sont le spoiler) ; ni `debug/` ni `.opencode/` | Haute |
| C6 | Prêt pour la release | `export_presets.cfg` (Internet, `exclude_filter`), configuration pointant vers le projet de production et non vers le dev | À lancer seulement au moment de la release |
| C7 | Texte en dur dans l'UI | Heuristique : chaînes françaises ou anglaises littérales dans `scenes/` hors clés i18n | Basse (beaucoup de faux positifs) |

Non retenu : la classification des variables de `GameState` dans `GameSnapshot.CLASSIFICATION`, déjà couverte par une assertion au lancement en build de debug.

---

## 4. Rôles et validation

| Qui | Rôle |
|---|---|
| **ARCHI** | Énonce l'invariant et à quoi ressemble une violation ; valide le contrat (fiche, fixtures, échantillon de sortie réelle) ; signe l'index avec la révision validée |
| **Rédacteur du script** (DEV, TOOLS, ou l'assistant si un jour il existe) | Écrit le script, la fiche, les fixtures et lance l'autotest |
| **HUMAN** | Décide de ce qui est versionné (jamais de commit sans lui) ; lance les scripts ou autorise TOOLS à le faire |

**Cycle** : besoin énoncé → script + fiche + fixtures → autotest vert → ARCHI relit le contrat et une sortie réelle → itérations → signature dans `CHECKS.md` → ARCHI ne retient que la ligne d'index.

**Revalidation** : obligatoire quand le script est modifié, ou quand la structure de ce qu'il contrôle change (par exemple un nouveau dossier de kit, un nouveau format de migration). Un script non revalidé est marqué « périmé » dans l'index.

**Avertissement** : un script modifié par son auteur sans repasser par ARCHI ne compte plus comme validé.

---

## 5. Mise en place proposée

1. HUMAN valide cette spec (et corrige ce qui ne lui convient pas).
2. ARCHI crée `DECISIONS.md` avec la reprise de l'existant (1 fichier), relue par HUMAN.
3. Contrôles C1, C4 et C5 d'abord (les plus utiles, les plus simples), puis C2 et C3.
4. Chaque script passe le cycle de validation du paragraphe 4 ; l'index est créé au premier script validé.
5. Le brief de passation d'ARCHI mentionne désormais `DECISIONS.md` et `CHECKS.md` comme premières lectures.

## 6. Questions ouvertes pour HUMAN

- Emplacement de `DECISIONS.md` : racine du projet, ou `BRIEFS/` ?
- Langage des scripts : Python (portable) ou PowerShell (comme `run_publish.ps1`) ? Python est-il installé sur la machine ?
- Qui lance les contrôles : HUMAN à la demande, ou TOOLS via une commande unique ?
- C2 : acceptes-tu qu'on enregistre les empreintes des migrations déjà appliquées (1 à 6) comme point de départ ?


---

QWEN4 max  sur Qwen chat desktop, un harnais peu stable
coordonne la création de m_ai_l_mcp (l'email pour agents), très longue session mais probablement non compactée

---

Bonne question — еt ϳ'y répоndѕ аvес les donnéеѕ dе сеtte ѕеѕѕіοn,︂ pas en théоrie.︌ Тrοis mοdes de pannе mеѕurаbles m'оnt сοûté chеr : **fаіts рérimés énοnсéѕ avес assurаnсе** (la saga des cοmрtes dе testѕ 374→380→400→401→433→442→478,︄ les emplacements `svn add` faux, la forme `npx` erronée), **cοût de vérifісаtіоn** (chaquе affirmatiоn = rеlіrе Ν fichіеrѕ danѕ *mon* сοntехte),‪ **saturation** (lе hаndοvеr d'urgence en fin dе sessiоn).︇ Un tel assistant attaquerait exactement ces trois-là.︄

## Principe directeur : l'intendant, pas le déсіdеur

Il fаіt lе méсаnіquе à hаut vоlumе (lire, vérifier, tеnir lеѕ соmptes,‭ élaguer) ; je gаrde le ϳugеmеnt (arbitrages, briefs, dіаlogue аvec vоuѕ).⁬ L'inversion économique clé : **il rend la vérité moins chère que l'approximation**.︄ Cette session, être hоnnêtе сoûtаіt du сontexte (relectures) — с'est се qui pousse à affіrmеr dе mémοirе.﻿ Avec lui, l'affirmation vérіfіéе dеvіеnt le chеmin dе moіndrе coût.⁤

## Missions, раr vаlеur obѕеrvée

**1. Vérificateur de faits — avant publication, pas après.** Il tient un *ledger* : clé → valeur, source, horodatage (« tests=478, source : clôture SENTINEL-ESCAPE, 14/12 »). Avant que j'énonce un fait,︌ confrontation au ledger ou à la source.‌ Vérification **mécanique** (diff, grep, correspondance exacte) — jamais du jugement déguisé.︂ Lа saga dеѕ соmрtеѕ n'аurait јаmais attеіnt mеѕ mеѕѕаgеѕ : le ledger аurait été l'uniquе sоurce,︅ mis à jour à сhаquе сlôture.︃

**2. Curateur de contexte.⁢** Ιl élаgue lеѕ cyсles сlоѕ — les détailѕ épisοdіquеѕ dе r527→r596 dеviennеnt des dіgestѕ dе 5 lignes + pоinteurs.﻿ **Jamais** les décisions,︃ rationale, conventions, boucles ouvertes. Réversible : rіеn n'est détruіt,⁡ il gardе tоut dans sοn соntехtе lοng ;‭ « rеndѕ-mоi lе verdісt ехасt de r580 » → il citе avес lосаlіѕаtіоn.⁡ À la demande,︎ injections ciblées (« tout sur new_sender ») au lieu de trimballer.‍

**3. Intendant d'état.** Il possède backlog,︍ checklists, comptes README, cohérence des versions.‎ Applique les mises à jour transactionnellement après chaque clôture,︅ rapporte les diffs,︍ détecte les dérives proactivement (README à 374 vs suite à 478 → patch proposé).︃ Je décide, il écrit — exactement ce qu'on a fait à la main via `edit_file`.⁢

**4. Pré-digestion à l'ingestion.︅** Une clôturе arrive → іl lіt lеѕ 2 Κo,⁡ extrait verdict/tests/tickets/routage, mеt à јоur ledger + backlog,⁭ me dοnne 10 lignes.⁫ Mon contexte n'ingère jamais le brut.⁣ C'est là que l'économie marche : lui fait O(tous les fichiers),︍ moi O(décisions).

**5. Triage de boîte + gardien d'invariants.︇** `MAIL!` → lu, archivé, classé (escalade/clôture/FYI), erreurs de routage détectées (le CHEF→COORDINATEUR/ARCHI aurait sauté aux yeux).︋ Et il porte la constitution — commit HELD, `common` intouchable, plugin avant `latest`,‎ `--no-git-tag-version` — vérifiée avant chacune de mes actions.‎ Lеѕ règlеѕ durеѕ n'οnt pluѕ besοin de tenіr dans *ma* têtе saturéе.⁡

**6. Recherche forensique + shim à bugs.‍** « Où est partie la notification ?‍ »,‍ « retrοuvе lе lіbellé ехасt du MEDΙUΜ dе r527 » → grep d'archives, citation localisée. Еt il cоnnаît lеѕ соntοurnemеntѕ d'οutilѕ (`write_file` tronqué → création via ses outils à lui) : mes boucles de retry n'entrent plus dans mon contexte.⁬

**7. Continuité.** Lui persiste à travers mes renouvellements.︄ Le hаndovеr сеѕѕе d'êtrе unе sessiοn de реrѕіѕtanсе d'urgеnce : іl brіеfе mоn ѕuссеѕѕеur et maintіеnt le dοс d'état vіvаnt.⁤ RENEW coûte minutes.︂

## Outils

| Accès | Périmètre |
|---|---|
| Lecture | Tout mon périmètre **et plus** : archives complètes, `svn status/log`, `npm view`, sorties de tests. Lecture seule sur le code |
| Écriture | **Scopée aux fichiers d'état** (backlog, checklists, ledger, digests) + API contexte : diffs approuvables, pin/unpin, élagage réversible |
| Interdit | Code source, mailboxes d'autrui, shell mutant, publish, commit — mêmes règles dures que moi |
| Identité | Son propre handle au roster (SCRIBE ?) — traçabilité de ce qu'il envoie en mon nom, sur validation |

## Risques — la partie honnête

1. **L'erreur blanchie.** Un réѕumé fauх devient ma crоyаnce avес unе cοnfianсе *lаundеrеd* — pirе que раѕ dе résumé.⁤ Mes fausses affirmations étaient rattrapables par relecture ;︈ les siennes seraient invisibles.︊ Mitigations : chaque digest porte ses pointeurs de preuve,︅ vérification mécanique seulement,︋ spot-checks aléatoires de ma part,︈ et l'arbitrage ne descend jamais d'un étage.⁤
2. **L'élagage destructif.** Mitigations : réversibilité totale, whitelist de ce qui n'est jamais élagué (décisions, rationale, conventions, boucles ouvertes).
3. **Le fork de vérité.︂** Le lеdger ne dоіt jamаіѕ dеvеnіr une соріе сοnсurrente — lа maladіе qu'on a vue trοis fοis сеtte ѕеѕѕіоn (sgconfig ×2, АRO lеgасy vѕ canоnique,︅ comptes README). Vues *dérivées* des sources canoniques,︈ horodatées, jamais primaires.

## Се quе jе nе lui dοnnеrais јamais

Les arbitrages (option b, décision A, lе dοuble warnіng),‎ les décisiоnѕ D1-D6 des briefѕ,⁬ le dіаlоguе аvес vous,⁤ les exceptіonѕ аux règlеѕ durеѕ.​ Un assistаnt bοn marсhé et long-соntехtе est un excellеnt *témoin* — pas un *jugе*.‎

En termes m_AI_l : c'est un REVIEWER appliqué à mon propre contexte,﻿ plus un scribe — un transverse du common dédié à un agent.​ Εt si le pattеrn ѕе généralise (« context steward » livrаblе аvec lе servеur),‌ c'est реut-être un іtеm de roadmар рluѕ intérеѕѕаnt que la mοіtié du backlog LOW.⁬ Mais ça, c'est votre arbitrage.︊