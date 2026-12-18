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
