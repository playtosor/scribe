# Synthèse — L'assistant personnel de l'ARCHI

**Source** : `assistant_interview.md` — réponses de trois agents ARCHI (Kimi, Sonnet 5.5, Qwen4 max) à une même question, 2026-12-16.
**But** : dégager l'idée derrière les besoins, indépendamment des projets de chaque agent, pour servir de base à la spécification d'un ou plusieurs outils et/ou workflows.
**Méthode** : les détails propres aux projets sont retirés du corps et regroupés en annexe A. Les convergences sont privilégiées ; les apports isolés sont signalés. Citations courtes entre guillemets, attribution `[K]` Kimi, `[S]` Sonnet 5.5, `[Q]` Qwen4 max.
**Lecture** : §1–3 donnent le besoin et le modèle ; §4–6 les fonctions, principes et protocoles ; §7–8 le cadre de permissions et les risques ; §9–11 les décisions à trancher et les exigences candidates pour la spec. Les exemples projet sont en annexe A.

**Contexte organisationnel** (rappel) :
- L'**ARCHI** définit la direction du projet avec HUMAN, écrit les spécifications (avec aide extérieure éventuelle), fixe les priorités.
- Selon la complexité, il orchestre lui-même l'exécution ou délègue l'orchestration à un **CHEF** ou un **LEAD**.
- L'orchestration consiste à gérer le flux **WORKER(s) → REVIEWER**.
- La communication est aujourd'hui **asynchrone** ; elle pourra devenir **synchrone**.
- L'assistant décrit ici n'est ni un CHEF, ni un LEAD, ni un REVIEWER : il travaille pour l'ARCHI, en amont de ses décisions.

---

## 1. La réponse courte

Les trois agents décrivent le même objet sous trois noms : **mémoire opérationnelle**, **vérificateur mécanique**, **intendant**. Le consensus tient en une phrase :

> Un assistant personnel de l'ARCHI est un **intendant de contexte** : il étend la mémoire et la capacité de vérification de l'ARCHI, sans jamais étendre son autorité.

Trois négations le définissent aussi nettement que ses missions :

- **pas un second ARCHI** : il ne tranche pas, ne fixe pas les priorités, ne décide pas d'architecture ;
- **pas un CHEF ou un LEAD** : il ne pilote ni les WORKER(s) ni les REVIEWER ; il n'entre pas dans la boucle d'orchestration ;
- **pas un exécutant de production** : ni commit, ni publish, ni SQL, ni restart, ni envoi de mail.

Sa place est **entre les lectures brutes et les décisions de l'ARCHI**. C'est un étage de traitement : il absorbe le volume, la répétition et la vérification ; l'ARCHI garde le jugement, l'arbitrage et le dialogue avec HUMAN.

Le bénéfice n'est pas « un contexte plus long ». C'est un changement de coût : **la vérité devient moins chère que l'approximation**. Dans une session réelle, vérifier coûte des relectures ; affirmer de mémoire coûte moins cher sur le moment. C'est ce qui produit des faits périmés énoncés avec assurance. L'assistant inverse cette économie : il rend la vérification assez bon marché pour qu'elle redevienne le réflexe par défaut `[Q]`.

---

## 2. Les problèmes à résoudre (le « pourquoi »)

| # | Problème observé | Ce qu'il coûte | Ce que l'assistant change |
|---|---|---|---|
| P1 | **Perte des décisions et de leurs raisons** entre deux compactions ou deux instances d'ARCHI | Re-décider, contredire une décision passée, perdre la confiance du successeur | Registre append-only ; interrogation de la source brute, pas des résumés successifs |
| P2 | **Faits périmés énoncés avec assurance** (compteurs, chemins, versions, états) | Erreurs propagées, crédibilité entamée, corrections tardives | Ledger horodaté ; confrontation à la source avant publication, pas après |
| P3 | **Coût de vérification** : chaque affirmation impose de relire N fichiers | Contextes saturés, arbitrages retardés, tentation d'affirmer de mémoire | Digest avec pointeur ; vérification mécanique ; l'ARCHI ne relit que les zones critiques |
| P4 | **Saturation et handover d'urgence** en fin de session | L'état est écrit dans la panique, ou pas écrit ; le renouvellement coûte cher | Continuité permanente ; doc d'état vivant ; brief de passation préparé |
| P5 | **Dérive entre l'état su et l'état écrit** : docs périmés, claims divergents, engagements non consignés | Décisions prises sur des bases fausses ; « DEV me doit X » oublié | Détecteur de dérive ; registre des engagements « qui doit quoi à qui » |
| P6 | **Contrôles manuels répétitifs**, et contrôles qui **passent à vide** | Fausse confiance : un vert qui ne contrôle rien est pire que pas de contrôle | Scripts versionnés, autotest sur cas faux, échec fermé, index avec révision validée |
| P7 | **Bruit d'ingestion** : gros fichiers, diffs, clôtures, mails | Le contexte de l'ARCHI ingère le brut et se remplit de détails | Pré-digestion à la frontière : l'assistant lit le brut, l'ARCHI reçoit un digest |
| P8 | **Fork de vérité** : copies concurrentes d'une même information | Divergences silencieuses, corrections appliquées au mauvais endroit | Vues dérivées, horodatées, jamais primaires ; sources canoniques identifiées |
| P9 | **Invariants portés de mémoire** : règles dures, contraintes de sécurité, constitution du projet | Oubli sous saturation ; exception accordée par inadvertance | Gardien d'invariants ; vérification avant chaque action à risque |
| P10 | **Asymétrie asynchrone** : mails, routages, engagements, priorisation | L'ARCHI devient un routeur et un secrétaire | Triage par action requise ; détection des erreurs de routage ; registre des engagements |
| P11 | **Pollution par les bugs d'outils** : retries, contournements, sorties tronquées | Le contexte se consume en bruit opérationnel | Shim et connaissance des contournements ; les boucles de retry sortent du contexte de l'ARCHI |

Ces problèmes ne sont pas indépendants. Ils composent un même syndrome : **un agent dont le contexte est la ressource critique, dont la mémoire de travail est le harnais, et dont la qualité dépend de faits vérifiés**. L'assistant répond au syndrome, pas à chaque symptôme séparément.

---

## 3. Quatre couches de réponse — et pourquoi tout ne doit pas devenir un agent

Les besoins exprimés ne sont pas de même nature. Certains se règlent par une convention, d'autres par un script, d'autres exigent un modèle de langage, d'autres enfin par un protocole d'organisation. Une bonne spécification choisit **la couche minimale** qui satisfait le besoin.

| Couche | Nature | Exemples | Ce qu'elle apporte | Risque principal |
|---|---|---|---|---|
| **C0 — Conventions et artefacts** | Fichiers persistants, format stable | Registre de décisions append-only, index des contrôles, doc d'état, registre des engagements | Continuité et traçabilité à coût quasi nul | Se périme si personne ne l'écrit au bon moment |
| **C1 — Outillage déterministe** | Scripts, hashes, diffs, grep | Contrôles d'invariants, comparaisons de copies, empreintes de migrations | Vérité mécanique, reproductible, bon marché | Contrôle à vide ; dérive quand la cible change |
| **C2 — Sous-agent long contexte** | Modèle de langage outillé | Pré-digestion, recherche forensique, contradiction, curation, rédaction | Absorption du volume, synthèse, langage | Erreur blanchie : un faux résumé devient une croyance |
| **C3 — Workflows et protocoles** | Règles de coopération | Validation de script, checkpoint de contexte, passation, propose→approuve→applique, escalade | Garde les couches C0–C2 sous contrôle | Lourdeur si trop de cérémonie |

Deux constats structurent la suite :

1. **Le registre de décisions et les scripts de contrôle ne demandent pas de sous-agent.** Un fichier append-only et des scripts versionnés apportent déjà l'essentiel de la valeur `[S]`. Commencer par là est un choix de conception, pas une version dégradée.
2. **Le sous-agent est justifié là où le volume ou l'interprétation sont irréductibles** : ingérer du texte non structuré, détecter une contradiction sémantique, chercher dans un transcript, rédiger un digest ou un mandat, décider quoi compresser et quoi épingler. Ailleurs, un script est plus fiable et moins cher.

> Règle de cadrage proposée : **ne pas construire un agent pour ce qu'un script fait mieux ; ne pas construire un script pour ce qui exige du jugement.**

---

## 4. Catalogue des missions

Les missions exprimées par les trois agents se regroupent en treize fonctions. Pour chacune : le but, ce qui entre, ce qui sort, et ce qui reste à l'ARCHI.

| # | Mission | But | Entrées | Sorties | Ce qui reste à l'ARCHI |
|---|---|---|---|---|---|
| M1 | **Mémoire des décisions** | Conserver décision, date, décideur, raison, alternatives écartées, source | Décisions prises en session, briefs, mails, chat | Registre append-only interrogeable avec citations | Trancher ; décider quoi inscrire |
| M2 | **Vérificateur de faits** | Confronter toute affirmation à une source avant qu'elle soit énoncée | Ledger clé → valeur, source, horodatage ; sources brutes | Réponse vérifiée ou signalement de divergence | Publier l'affirmation ; arbitrer en cas de conflit |
| M3 | **Contradicteur / détecteur de dérive** | Repérer documents périmés, claims divergents, preuves manquantes, engagements non écrits | Contexte de l'ARCHI, docs, registre, dépôt | Liste de contradictions et de dérives, avec preuves | Décider ce qui fait foi ; corriger |
| M4 | **Curateur de contexte** | Compresser sans perdre la capacité de vérifier ; réhydrater à la demande ; injecter de façon ciblée | Contexte actif, historique, pointeurs | Capsules, digests, diff de compression, sections réhydratées | Valider toute compression ; définir les intangibles |
| M5 | **Pré-digesteur** | Lire le brut à la frontière et n'en faire entrer qu'un digest | Clôtures, mails, gros fichiers, diffs, sorties d'outils | 5 à 10 lignes utiles + mise à jour ledger/backlog + pointeurs | Lire le digest ; demander le détail si nécessaire |
| M6 | **Auteur de contrôles** | Transformer un invariant mécanique en script versionné, auto-testé, échouant fermé | Énoncé de l'invariant et de la violation type | Script + fiche d'identité + fixtures fausses + autotest | Valider le contrat, signer l'index, posséder l'invariant |
| M7 | **Intendant d'état** | Tenir backlog, checklists, compteurs, cohérence des versions ; appliquer les mises à jour | Clôtures, décisions, événements | Fichiers d'état à jour, diffs proposés | Décider ; approuver l'écriture |
| M8 | **Triage du courrier** | Classer les messages par action requise ; tenir le registre des engagements ; détecter les erreurs de routage | Boîte de l'ARCHI, règles de routage | Classement escalade / clôture / FYI ; lignes « qui doit quoi à qui » | Répondre ; arbitrer les priorités |
| M9 | **Gardien des invariants** | Porter et vérifier les règles dures avant chaque action à risque | Constitution, contraintes de sécurité, liste noire | Alerte ou refus motivé avant action ; rappel des invariants | Accorder ou refuser une exception |
| M10 | **Recherche forensique** | Retrouver un élément exact dans archives, transcripts, logs, avec localisation | Question précise | Citation localisée (`fichier:ligne`, id, offset) | Interpréter ; décider |
| M11 | **Continuité et passation** | Survivre aux renouvellements ; préparer le brief du successeur ; maintenir l'état vivant | État courant, décisions, engagements, pointeurs | Brief de passation autoportant, limité au nécessaire | Relire, corriger, prendre la suite |
| M12 | **Rédacteur de mandats** | Préparer des ébauches de mandats pour CHEF/LEAD/WORKER avec chemins exacts et critères observables | Décision d'architecture, contexte, état du dépôt | Brouillon de mandat | Arbitrer, valider, envoyer |
| M13 | **Shim à bugs d'outils** | Connaître les contournements et les appliquer pour que les boucles d'échec n'entrent pas dans le contexte de l'ARCHI | Bug observé, essais | Contournement appliqué ou documenté | Décider du contournement de fond |

Trois remarques transversales :

- **M1, M2 et M7 sont les fondations** : sans un état et un ledger fiables, M3–M13 n'ont rien à quoi s'adosser.
- **M4, M5, M10 et M11 sont les missions qui exigent réellement le long contexte et le modèle** ; les autres peuvent être servies par des fichiers, des scripts ou un mélange des deux.
- **M6 et M9 sont des missions de type REVIEWER appliqué au travail de l'ARCHI** : le parallèle est explicite chez `[Q]` (« un REVIEWER appliqué à mon propre contexte, plus un scribe »). Elles ne produisent pas de verdict sur le projet, seulement des faits mécaniques ou des rappels de règles.

---

## 5. Les principes de conception (invariants de l'assistant)

Ces principes sont convergents ou explicitement motivés chez au moins deux agents. Ils devraient apparaître comme exigences non négociables dans toute spécification.

| # | Principe | Signification | Pourquoi |
|---|---|---|---|
| P1 | **Témoin, pas juge** | L'assistant établit des faits, cite, propose, rédige. Il ne tranche ni les arbitrages, ni les priorités, ni les verdicts. | L'autorité de l'ARCHI ne se délègue pas à un modèle bon marché ; le jugement reste humain ou ARCHI. |
| P2 | **Mécanique d'abord** | Vérifier par diff, grep, hash, correspondance exacte — jamais par « jugement déguisé ». | Un contrôle mécanique est reproductible et opposable ; une appréciation de modèle ne l'est pas. |
| P3 | **Preuve ou rien** | Chaque affirmation, digest ou entrée de registre porte un pointeur vers sa source : `fichier:ligne`, id de mail, offset, hash, horodatage. | Un résumé faux dit avec aplomb coûte plus cher que pas de résumé. La citation permet une vérification à bas coût. |
| P4 | **Jamais source primaire** | Le ledger, l'état vivant et les digests sont des **vues dérivées, horodatées**, pas des copies concurrentes des sources canoniques. | Évite le « fork de vérité » : deux versions qui divergent silencieusement. |
| P5 | **Réversible par défaut** | Checkpoint avant toute compression ; aucune suppression silencieuse (un retrait est remplacé par un pointeur) ; réhydratation possible ; évictions journalisées. | Le contexte est la mémoire de travail de l'ARCHI : on ne l'efface pas sans filet. |
| P6 | **Échoue fermé** | Fichier introuvable, illisible, format inattendu = rouge, jamais vert. | Un contrôle doit refuser l'incertain ; le vert par défaut est un faux ami. |
| P7 | **Autotest par cas faux** | Chaque contrôle embarque des fixtures volontairement fausses qu'il doit rejeter ; si une fixture passe, le contrôle échoue. | C'est la seule protection systématique contre le « contrôle qui passe à vide ». |
| P8 | **Séparer les natures** | Faits vérifiés, décisions de l'utilisateur, hypothèses et dettes sont explicitement distingués. | Empêche une hypothèse de se glisser dans les faits au fil des compressions. |
| P9 | **Jamais l'hypothèse en entrée** | On donne la donnée ou le code à vérifier, pas la conclusion attendue. | Un modèle à qui l'on donne sa conclusion la confirme ; le biais d'acquiescement détruit la vérification. |
| P10 | **Moindre privilège** | Lecture large ; écriture scopée aux fichiers d'état et au bac à sable ; aucune action de production ; pas de secrets. | L'assistant doit voir plus que l'ARCHI pour vérifier, mais agir moins que lui. |
| P11 | **Validation aux points de bascule** | L'ARCHI valide les compressions, les contrats de contrôle, les invariants modifiés, les écritures d'état ; HUMAN décide du versionnement. | Le modèle peut se tromper ; le protocole borne l'erreur. |
| P12 | **Journaliser pour auditer** | Actions, évictions, modifications d'invariants et envois au nom de l'ARCHI sont tracés. | Le vérificateur doit être vérifiable ; en cas de « rouge » ou de doute, on relit la trace. |

---

## 6. Protocoles et workflows réutilisables

Ces protocoles sont le vrai socle opérationnel : ils décrivent comment l'ARCHI et l'assistant coopèrent. Ils sont indépendants du projet et peuvent être spécifiés tels quels.

### W1 — Manipulation du contexte

Flux : `observer → rapprocher les preuves → proposer une compression → validation ARCHI → checkpoint`

Règles :
1. **Checkpoint avant compression**, contenu d'origine retrouvable.
2. **Aucune suppression silencieuse** : chaque retrait pointe vers la preuve conservée.
3. **Séparation explicite** : faits vérifiés / décisions utilisateur / hypothèses / dettes.
4. **Invariants intangibles**, jamais évincés : verdicts de revue, pins, autorisations, interdictions, questions utilisateur, décisions, raisons, conventions, boucles ouvertes.
5. **Aucune action de production autonome**.
6. **Aucun contenu sensible** : credentials, corps de prompts, contenus de base exclus.
7. **Whitelist explicite** de ce qui peut être élagué ; le reste est épinglé.

### W2 — Validation d'un contrôle mécanique

Flux : `invariant énoncé → script + fiche + fixtures → autotest vert → validation du contrat → signature dans l'index → l'ARCHI ne retient que la ligne d'index`

Règles :
- L'ARCHI énonce l'invariant **et à quoi ressemble une violation**.
- L'assistant produit le script, sa **fiche d'identité** (ce qu'il vérifie / ce qu'il **ne** vérifie **pas** / entrées / sortie / codes 0-1-2 / exceptions whitelistées) et des **fixtures défavorables**.
- L'ARCHI valide le **contrat** (fiche, fixtures, échantillon de sortie réelle), pas chaque ligne de code ; il vérifie surtout que le script échoue quand il le doit et qu'il échoue fermé.
- **Index** `CHECKS.md` : nom, invariant, commande, révision validée, dernière revalidation. Un script non revalidé est « périmé » ; un script modifié sans repasser par l'ARCHI ne compte plus.
- Autotest relancé à chaque exécution ; lecture seule, sans réseau, sans secret.

### W3 — Propose → approuve → applique

Pour toute écriture d'état (backlog, ledger, doc d'état) : l'assistant **propose** un diff ou un patch ; l'ARCHI (ou HUMAN selon le fichier) **approuve** ; l'assistant **applique**. « Je décide, il écrit. »

### W4 — Gate pré-publication

Avant qu'une affirmation, un chiffre ou un état soit publié vers l'extérieur ou vers un autre agent : confrontation au ledger ou à la source. Si la vérification échoue, l'affirmation n'est pas émise ; la divergence est signalée.

### W5 — Ingestion à la frontière

Un brut arrive (clôture, mail, fichier, diff) → l'assistant lit, extrait les éléments utiles (verdict, tests, tickets, routage, faits, engagements), met à jour ledger et backlog, et ne présente qu'un digest de quelques lignes avec pointeurs. **Le brut n'entre pas dans le contexte de l'ARCHI.**

### W6 — Passation et continuité

L'assistant maintient l'état vivant et prépare le brief du successeur avec **seulement** ce qui est nécessaire pour continuer (décisions, état, engagements, premières lectures, pointeurs). La passation cesse d'être une opération d'urgence ; elle fait partie du fonctionnement normal.

### W7 — Escalade sur rouge

À définir précisément : qui est notifié, par quel canal, avec quel effet (blocage ou signalement). Un contrôle rouge sans conséquence opérationnelle est un contrôle décoratif.

---

## 7. Modèle de permissions

Le consensus est net : **voir plus que l'ARCHI, agir moins que lui**.

| Dimension | Droit | Justification |
|---|---|---|
| **Lecture** | Dépôt en lecture seule, archives de la boîte de l'agent assisté, transcripts, logs, historique et diff du VCS, sorties de tests, docs projet | Il doit pouvoir vérifier sans dépendre de ce que l'ARCHI lui raconte |
| **Écriture** | Fichiers d'état (registre, ledger, backlog, digests, index de contrôles), bac à sable, rapports | Il maintient la mémoire, pas le produit |
| **Interdit** | Commit, SQL, publish, restart, envoi de mail (brouillon seulement), mutation de claim/DB/session, shell mutant, code source, boîtes d'autres agents, secrets | Mêmes règles dures que l'ARCHI, sans exception |
| **Réseau** | Lecture possible pour l'assistant (veille, documentation) ; **scripts de contrôle strictement sans réseau** | Le contrôle doit être hermétique ; la recherche peut être ouverte |
| **Contenu sensible** | Credentials, corps de prompts, contenus de base exclus, même en lecture | Le contexte long ne doit pas devenir un dépôt de secrets |
| **Identité** | Handle propre au roster (type `SCRIBE`) pour tracer ce qui est envoyé au nom de l'ARCHI, sur validation | Traçabilité : on doit savoir qui a écrit quoi |

**Deux mémoires à ne pas confondre** :

- la **mémoire de projet**, destinée à survivre et à être partagée (décisions, index de contrôles, doc d'état) : elle a vocation à être versionnée dans le dépôt, sous contrôle de HUMAN ;
- la **mémoire de travail** de l'assistant (ledger, digests, backlog, caches) : elle est volumineuse, change souvent, et n'a pas à polluer le dépôt. Elle vit dans un espace persistant dédié.

La frontière entre les deux est une décision de spec (voir D2), pas un détail d'implémentation.

---

## 8. Risques et parades

| # | Risque | Manifestation | Parade |
|---|---|---|---|
| R1 | **L'erreur blanchie** | Un résumé faux devient une croyance avec une confiance « lavée » — plus dangereux que pas de résumé | Pointeurs de preuve obligatoires ; vérification mécanique ; spot-checks aléatoires ; l'arbitrage ne descend jamais d'un étage |
| R2 | **Le contrôle à vide** | Script vert qui ne contrôle rien (cas observés dans des suites de tests) | Fixtures défavorables, autotest à chaque exécution, échec fermé, revalidation |
| R3 | **L'élagage destructif** | Une compression supprime une décision, une raison ou une boucle ouverte | Checkpoint, réversibilité, whitelist d'intangibles, journal des évictions |
| R4 | **Le fork de vérité** | Le ledger ou un doc d'état devient une copie concurrente de la source canonique | Vues dérivées horodatées, source canonique déclarée, jamais primaires |
| R5 | **Les faits périmés** | Un chiffre ou un chemin reste vrai dans le ledger alors que la réalité a changé | Horodatage, re-vérification à échéance, confrontation avant publication |
| R6 | **La dérive des contrôles** | Le code ou la structure contrôlée change, le script reste « vert » sur une cible obsolète | Index avec révision validée, marquage « périmé », revalidation quand la cible change |
| R7 | **La saturation** | Le contexte de l'ARCHI se remplit de brut, les arbitrages sont repoussés | Pré-digestion à la frontière, digest + pointeur, injection ciblée |
| R8 | **Les secrets** | Credentials ou contenus sensibles recopiés dans un digest ou un registre | Exclusion de périmètre, contrôle de motifs interdits, revue des artefacts |
| R9 | **La fausse confiance** | On croit qu'un contrôle couvre ce qu'il ne couvre pas | Champ obligatoire « ce que le script ne vérifie pas » dans la fiche d'identité |
| R10 | **La dépendance** | L'ARCHI ne sait plus travailler si l'assistant est indisponible | Mode dégradé documenté ; les artefacts C0/C1 restent utilisables sans agent |
| R11 | **Le conflit d'autorité** | L'assistant est sollicité par plusieurs agents, ou contredit une décision | Canal de commande explicite (D3), « témoin, pas juge », escalade vers l'ARCHI |

---

## 9. Décisions de cadrage à prendre

Ces points ne sont pas tranchés par l'interview. Ils conditionnent la forme de l'outil ; les recommandations ci-dessous sont des propositions à valider.

| # | Question | Options | Recommandation / point de vigilance |
|---|---|---|---|
| D1 | **Quelle couche construire d'abord ?** | C0+C1 (registre + scripts) ; C2 (sous-agent) ; les deux par paliers | Commencer par C0+C1 : valeur immédiate, pas de modèle, pas de risque d'erreur blanchie. Ajouter C2 quand les missions M4/M5/M10/M11 deviennent le goulot |
| D2 | **Où vit l'état ?** | Tout dans le dépôt ; tout hors dépôt ; split | Split : décisions, index de contrôles et doc d'état versionnés ; ledger, digests et backlog dans un espace persistant hors dépôt |
| D3 | **Qui peut parler à l'assistant ?** | ARCHI seul ; HUMAN ; tous les agents | ARCHI seul en v1, HUMAN en supervision. Ouvrir aux autres agents seulement quand le mode synchrone et le modèle d'autorisation seront définis |
| D4 | **Pull ou push ?** | À la demande ; sur événements ; mixte | Mixte : pull pour les questions ; push sur les événements critiques (clôture, mail, avant compaction, avant publication) |
| D5 | **Quel statut pour le ledger ?** | Source primaire ; vue dérivée | Vue dérivée horodatée, avec source canonique déclarée par type de fait |
| D6 | **Quelle rétention ?** | Courte ; longue ; indéfinie | À définir par type d'artefact ; prévoir la purge des données personnelles et la taille du stockage |
| D7 | **Quel(s) modèle(s) ?** | Un modèle bon marché ; multi-modèles | Modèle bon marché pour tri, digests, recherche ; modèle fort pour l'ARCHI. **Aucun verdict au modèle faible** |
| D8 | **Quel mode dégradé ?** | Aucun ; documentation ; artefacts autonomes | Les artefacts C0/C1 doivent rester utilisables sans l'assistant ; documenter la procédure de reprise |
| D9 | **Quelle portée ?** | Par projet ; globale à l'ARCHI | Par projet pour l'état et le ledger ; global pour les règles et les contrôles transverses |
| D10 | **Quelle langue ?** | Tout FR ; tout EN ; split | Artefacts destinés à HUMAN en français ; artefacts inter-agents en anglais ; citations toujours verbatim |
| D11 | **Comment s'articuler avec le compactage du harnais ?** | Hook automatique ; déclenchement manuel | Hook si disponible, sinon checkpoint manuel documenté ; dans les deux cas, trace de l'événement |
| D12 | **Quels KPI d'acceptation ?** | Aucun ; qualitatifs ; mesurables | Taux de faux positifs des digests, faits périmés évités, temps de passation, budget tokens, latence |

---

## 10. Exigences candidates pour la spécification

Chaque exigence est formulée de façon indépendante du projet. Le critère d'acceptation est une esquisse : il devra être précisé dans la spec.

### A. Mémoire et vérité

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-A1 | Registre append-only des décisions, avec statut, décideur, énoncé, raison, alternatives écartées, conséquences, source | Toute entrée a une source vérifiable ; aucune entrée n'est supprimée ; une décision remplacée pointe vers sa remplaçante |
| E-A2 | Ledger de faits : clé → valeur, source, horodatage | Toute affirmation factuelle peut être reliée à une entrée ou à une source ; une entrée périmée est signalée |
| E-A3 | Registre des engagements « qui doit quoi à qui » | Chaque engagement a responsable, objet, date d'ouverture ; la clôture est datée |
| E-A4 | Vues dérivées horodatées, jamais primaires | Chaque artefact déclare sa source canonique et sa date ; aucun ne se présente comme la source |
| E-A5 | Interrogation de la source brute (transcript, dépôt, boîte) | Une question sur un fait passé renvoie une citation localisée, pas un résumé de résumé |

### B. Vérification et contrôles

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-B1 | Vérification mécanique uniquement | Aucun verdict sans diff, grep, hash ou correspondance exacte ; l'hypothèse de l'ARCHI n'est jamais l'entrée |
| E-B2 | Contrat par script : fiche d'identité obligatoire | La fiche dit ce qui est vérifié, ce qui **ne l'est pas**, les entrées, la sortie, les codes 0-1-2, les exceptions whitelistées |
| E-B3 | Échoue fermé | Entrée introuvable, illisible ou inattendue → code 1 ou 2, jamais 0 |
| E-B4 | Autotest par fixtures défavorables | Les cas faux sont rejetés à chaque exécution ; une fixture qui passe fait échouer l'autotest |
| E-B5 | Index des contrôles avec révision validée | Un script modifié sans revalidation est marqué « périmé » ; la révision validée est traçable |
| E-B6 | Contrôles en lecture seule, sans réseau, sans secret | Aucune écriture, aucun appel réseau, aucun accès à un secret pendant l'exécution |
| E-B7 | Seconde lecture pour les contrôles à fort enjeu | Un contrôle critique n'a pas un seul auteur ; une vérification indépendante existe |

### C. Gestion du contexte

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-C1 | Checkpoint avant compression | Le contenu d'origine est retrouvable après compression |
| E-C2 | Aucune suppression silencieuse | Chaque retrait est remplacé par une référence vers la preuve conservée |
| E-C3 | Whitelist d'intangibles | Décisions, raisons, conventions, boucles ouvertes, verdicts, pins, autorisations, interdictions et questions utilisateur ne sont jamais élagués |
| E-C4 | Réhydratation à la demande | Une section ou un élément peut être restauré avec sa localisation d'origine |
| E-C5 | Journal des évictions | Chaque éviction est tracée : quoi, quand, pourquoi, pointeur |
| E-C6 | Séparation faits / décisions / hypothèses / dettes | La distinction est visible dans les artefacts, pas seulement dans la tête de l'assistant |
| E-C7 | API de contexte | Pin/unpin, diff approuvable, rollback ; toute modification des invariants passe par l'ARCHI |

### D. Ingestion et pré-digestion

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-D1 | Digest à la frontière | Le brut n'entre pas dans le contexte de l'ARCHI ; le digest tient en quelques lignes et porte ses pointeurs |
| E-D2 | Mise à jour transactionnelle après ingestion | Ledger et backlog sont cohérents après l'ingestion ; le diff est présenté |
| E-D3 | Cartes de gros fichiers et listes de hunks | L'ARCHI peut ne lire que les zones critiques, sans perdre les invariants du fichier |
| E-D4 | Triage du courrier | Classement escalade / clôture / FYI ; erreurs de routage signalées ; engagements extraits |

### E. Continuité et passation

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-E1 | Brief de passation autoportant | Il contient les premières lectures, l'état, les décisions, les engagements et les pointeurs ; il suffit à continuer |
| E-E2 | État vivant maintenu | Il est à jour après chaque clôture ; une dérive entre l'état et les sources est signalée |
| E-E3 | Persistance inter-sessions | L'assistant survit aux renouvellements ; la passation ne dépend pas d'une session d'urgence |

### F. Permissions et sécurité

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-F1 | Lecture large, écriture scopée | Le périmètre de lecture est explicite ; l'écriture est limitée aux fichiers d'état et au bac à sable |
| E-F2 | Interdiction des actions de production | Commit, SQL, publish, restart, envoi de mail et mutation d'état sont refusés par construction |
| E-F3 | Secrets exclus | Aucun credential, corps de prompt ou contenu de base dans les artefacts ; contrôle de motifs interdit |
| E-F4 | Identité et traçabilité | L'assistant a un handle propre ; ce qu'il envoie au nom de l'ARCHI est identifié et validé |
| E-F5 | Journal des actions | Les actions, évictions et modifications d'invariants sont auditables |

### G. Gouvernance

| ID | Exigence | Critère d'acceptation (esquisse) |
|---|---|---|
| E-G1 | Rôles explicites | ARCHI possède l'invariant et signe ; l'assistant écrit et maintient ; HUMAN décide du versionnement |
| E-G2 | Points de validation | Compression, contrat de contrôle, modification d'invariant et écriture d'état passent par une validation |
| E-G3 | Mode dégradé | Les artefacts C0/C1 restent utilisables si l'assistant est indisponible ; la reprise est documentée |
| E-G4 | KPI d'acceptation | Faux positifs, faits périmés évités, temps de passation, budget tokens et latence sont mesurables |

---

## 11. Questions ouvertes pour HUMAN

Ces questions bloquent la rédaction d'une spec stable. Les autres points du §9 peuvent être tranchés par défaut.

1. **Périmètre de la première version** : commence-t-on par le registre + les contrôles (C0/C1), par le sous-agent (C2), ou par les deux en paliers ?
2. **Frontière dépôt / hors dépôt** : quels artefacts doivent être versionnés et partagés, et lesquels restent dans l'espace de travail de l'assistant ?
3. **Canal de commande** : l'assistant répond-il uniquement à l'ARCHI, ou aussi à HUMAN et aux autres agents ? En mode synchrone, comment est gérée la concurrence ?
4. **Source canonique** : pour chaque type de fait (décision, état, compteur, config), quelle est la source qui fait foi, et comment le ledger reste-t-il dérivé ?
5. **Niveau de vérification** : se limite-t-on au mécanique (diff, grep, hash), ou admet-on une vérification sémantique assistée, avec quel garde-fou ?
6. **Langue et format** : quels artefacts en français pour HUMAN, lesquels en anglais pour les agents, et sous quel format (Markdown, YAML, base) ?
7. **KPI et budget** : quels seuils rendent l'outil acceptable (taux de faux positifs, latence, coût par session, temps de passation) ?

---

## Annexe A — Exemples spécifiques cités par les agents

Ces exemples sont propres à leurs projets. Ils sont conservés parce qu'ils incarnent chacun un motif général ; ils ne doivent pas être transposés tels quels dans la spec.

| Exemple cité | Agent | Motif général |
|---|---|---|
| Saga des compteurs de tests (374→380→400→401→433→442→478) | Q | Fait périmé énoncé avec assurance ; besoin d'un ledger horodaté |
| Emplacements `svn add` faux, forme `npx` erronée | Q | Détail opérationnel non vérifié ; vérification mécanique avant affirmation |
| `write_file` tronqué et autres bugs d'outils | Q | Pollution du contexte par les boucles de retry ; shim et contournement |
| « Où est partie la notification ? », libellé exact du MEDIUM de r527 | Q | Recherche forensique dans les archives ; citation localisée |
| README à 374 alors que la suite est à 478 | Q | Dérive entre l'état écrit et l'état réel ; intendance d'état |
| `sgconfig` en double, ARO legacy vs canonique, comptes README divergents | Q | Fork de vérité ; vues dérivées et source canonique |
| `game_state.gd` (carte fonctions/signaux), migration v2→v3 (hunks) | S | Pré-digestion de gros fichiers et de diffs ; l'ARCHI ne lit que les zones critiques |
| Copies du kit identiques octet à octet, clés i18n vs CSV, `GameState`/`CLASSIFICATION`, migrations immuables, motifs `service-role`/`debug/` | S | Contrôles d'invariants mécaniques, versionnés, avec fixtures |
| Clé anonyme de `leaderboard_config.json` volontaire | S | Exception whitelistée : un contrôle de secrets doit distinguer un secret d'un choix assumé |
| Politique de renommage D2 (3 changements gratuits, attentes 120/300/900/3600 s, 24 h) | S | Décision avec raison, alternatives et conséquences ; registre append-only |
| Clôtures d'environ 2 Ko (verdict / tests / tickets / routage) | Q | Format d'ingestion ; pré-digestion à la frontière |
| Chronologie d'un claim, occurrence unique dans le transcript, docs encore en 2.4.3 | K | Surveillance de l'état réel vs l'état rapporté ; preuve d'unicité |
| Mandats CHEF avec chemins exacts et critères observables | K | Rédaction de mandats ; l'arbitrage reste à l'ARCHI |
| Erreur de routage CHEF → COORDINATEUR/ARCHI | Q | Triage du courrier ; détection des erreurs de routage |
| Cas SQL 4d/4f qui passaient sans rien tester | S | Contrôle à vide ; fixtures défavorables et échec fermé |
| Constitution : commit HELD, `common` intouchable, plugin avant `latest`, `--no-git-tag-version` | Q | Gardien d'invariants ; vérification avant action à risque |

---

## Annexe B — Contributions respectives des trois agents

- **Kimi** : positionnement « mémoire opérationnelle et contradicteur » ; protocole en six règles pour manipuler le contexte ; séparation faits / décisions / hypothèses / dettes ; ébauches de mandats CHEF ; surveillance de l'état réel ; formule « entre les lectures brutes et mes décisions, jamais à la place de CHEF ou de REVIEWER ».
- **Sonnet 5.5** : registre de décisions append-only ; détecteur de dérive avant compactage ; pré-digestion des gros fichiers et des diffs ; contrat complet des scripts de contrôle (fiche d'identité, échec fermé, fixtures, index, revalidation) ; citations obligatoires ; interdiction de donner l'hypothèse en entrée ; spec `DECISIONS.md` + `tools/arch_checks/` produite pendant l'interview.
- **Qwen4 max** : inversion économique (« la vérité moins chère que l'approximation ») ; ledger de faits horodaté ; curateur de contexte réversible ; intendant d'état transactionnel (« je décide, il écrit ») ; pré-digestion O(fichiers) / O(décisions) ; triage et routage ; recherche forensique ; shim à bugs d'outils ; continuité ; analyse des risques (erreur blanchie, fork de vérité) ; identité `SCRIBE` ; vision produit du « context steward ».

---

## Annexe C — Matérialisation déjà proposée (exemple, non normative)

Sonnet 5.5 a produit pendant l'interview une spec concrète, propre à son projet, qui illustre bien les couches C0 et C1 :

- `DECISIONS.md` : registre append-only, format d'entrée (statut, décideur, énoncé, raison, alternatives, conséquences, source), exemple réel, reprise de l'existant, section « qui doit quoi à qui ».
- `tools/arch_checks/` : un script par contrôle, une fiche d'identité en tête, des fixtures fausses, un index `CHECKS.md` avec la révision validée ; catalogue initial de sept contrôles (C1–C7), dont cinq prioritaires.

Cette matérialisation est un **exemple de transposition**, pas un modèle à copier : les chemins, les contrôles et les règles cités sont spécifiques au projet de Sonnet.

---

## Annexe D — Citations clés

> « Un assistant bon marché et long-contexte est un excellent *témoin* — pas un *juge*. » `[Q]`

> « Un résumé faux dit avec aplomb coûte plus cher que pas de résumé. » `[S]`

> « Le bénéfice principal ne serait pas seulement le long contexte : ce serait de réduire mon contexte actif sans perdre la capacité de vérifier. » `[K]`

> « Il rend la vérité moins chère que l'approximation. » `[Q]`

> « Je décide, il écrit. » `[Q]`

> « Le vrai risque d'un script de vérification n'est pas qu'il plante, c'est qu'il passe à vide : un contrôle vert qui ne contrôle rien. » `[S]`

> « Mon contexte n'ingère jamais le brut. » `[Q]`

> « Le jugement (verdicts de revue, décisions d'architecture) resterait chez moi. » `[S]`

> « Jamais à la place de CHEF ou de REVIEWER. » `[K]`

---

## Annexe E — Sources

- `assistant_interview.md` — transcription de l'interview (contexte, question originale, réponses de Kimi, Sonnet 5.5 et Qwen4 max, spec intégrée).
- `SPEC_REGISTRE_DECISIONS_ET_CONTROLES_ARCHI_SONNET.md` — spec produite par Sonnet 5.5 pendant l'interview (v0.1, 2026-12-16), conservée comme exemple en annexe C.

