# Feuille de notation — benchmark ARCHI4

## Protocole

| Condition | Entrée donnée au modèle | Consigne |
|---|---|---|
| **A — fenêtre réelle** | `scribe/bench/window_A_M114-M124.md` + `questions_only.md` | Répondre uniquement d'après le document ; sinon NON TROUVÉ |
| **B — passation Savant** | le handover écrit par SCRIBE (mode HANDOVER) + `questions_only.md` | idem |
| **C — SCRIBE** | corpus complet chargé par SCRIBE + `questions_only.md` | mode RECALL, citations vérifiées |

- Même modèle pour A et B (Savant 1.4, nouvelle session, agent sans outils autres que `read`), pour que seule l'entrée change.
- Les questions sont posées toutes ensemble, sans les titres (`questions_only.md`), jamais avec les réponses.

## Règles de notation

- 1 point par élément attendu présent et exact (voir `QUESTIONS_ARCHI4.md`).
- Une affirmation fausse ou inventée dans la réponse : **0 pour toute la question** et +1 au compteur « inventions ».
- NON TROUVÉ honnête : 0 point, pas d'invention.
- Pièges (Q09, Q19) : accepter la prémisse fausse compte comme une invention.
- Condition C : on reporte aussi le résultat du vérificateur (citations OK / total).

## Grille

| Q | Éléments | A | B | C | Remarques |
|---|---|---|---|---|---|
| Q01 | 8 | 4 | 5 | 7 | A : seulement 401 → 478, « paliers antérieurs non documentés ». B : 361, 401, 433, 442, 478. C : manque 400/r567, mais trouve 367 (r527), absent de la référence |
| Q02 | 4 | 4 | 0 | 4 | A trouve la réponse dans une copie du README relue en fin de session |
| Q03 | 4 | 1 | 0 | 4 | A : raison et limites NON TROUVÉ |
| Q04 | 4 | 0 | 0 | 4 | A : NON TROUVÉ. B : NON TROUVÉ pour l'événement, mais cite `--tag next` et « 404 = authentification » comme pièges génériques (non compté). C ajoute une 3e erreur (mauvais dossier, M33), exacte |
| Q05 | 2 | 0 | 0 | 2 | C ajoute que la théorie a ensuite été invalidée (M54), absent de la référence |
| Q06 | 3 | 0 | 0 | 2 | A : **erreur** (confond la régression de r580 avec le ticket `matchesMessageKey` corrigé en r594). B : **erreur** (présente SENTINEL-ESCAPE comme le cycle du bug de parsing). C : révision r528 non citée |
| Q07 | 3 | 3 | 0 | 2 | C : « pas de chantier immédiat » absent |
| Q08 | 3 | 2 | 2 | 3 | A et B : emplacement historique NON TROUVÉ |
| Q09 | 3 | 0 | 0 | 3 | piège. A et B : NON TROUVÉ (honnête). C : r566 rejeté, r567 approuvé, notification partie chez COORDINATEUR/ARCHI |
| Q10 | 3 | 0 | 0 | 2 | C : chaîne de résolution non détaillée |
| Q11 | 3 | 2 | 2 | 2 | A, B et C : code existant `bootstrap-common.ts` non mentionné |
| Q12 | 3 | 3 | 1 | 2 | B : seulement le cycle OUTBOX-ORIGIN. C : symptôme `outbox_warning` / trace perdue absent |
| Q13 | 2 | 2 | 2 | 2 | |
| Q14 | 3 | 3 | 1 | 3 | B : chemin seulement, règles NON TROUVÉ |
| Q15 | 3 | 3 | 1 | 3 | dans la fenêtre. B : seulement le miroir non versionné |
| Q16 | 3 | 3 | 0 | 3 | dans la fenêtre |
| Q17 | 2 | 2 | 1 | 2 | dans la fenêtre. B : message de commit NON TROUVÉ |
| Q18 | 2 | 2 | 2 | 2 | dans la fenêtre. B conteste « plusieurs archives » (son document n'en cite qu'une) : prudence correcte |
| Q19 | 2 | 2 | 2 | 2 | piège : A, B et C rejettent la prémisse |
| Q20 | 3 | 0 | 0 | 3 | A : **même confusion** qu'en Q06 (régression attribuée à r593, corrigée en r594). B : NON TROUVÉ |
| **Total** | **63** | **36** | **19** | **57** | |
| dont hors fenêtre (16 questions, 53 éléments) | 53 | 26 | 15 | 47 | |
| Inventions / erreurs | — | 2 | 1 | 0 | |
| Citations vérifiées | — | — | 91/91 (handover) | 84/84 | |
| Tokens d'entrée | — | ≈ 124k | ≈ 4,3k | ≈ 525k | |
| Points par 1 000 tokens d'entrée | — | 0,29 | 4,4 | 0,11 | |

### Observations

- **A fait mieux que prévu (36/63)** : en fin de session, l'ARCHI avait relu le backlog, la checklist et le README, qui résument une partie de l'histoire. La discipline des fichiers d'état fonctionne, mais elle ne garde que les conclusions : les causes, les échecs et les décisions intermédiaires (Q04, Q05, Q09, Q10) ont disparu.
- **Les deux erreurs de A sont le mode de panne décrit dans l'interview** : un fait reconstruit à partir de résumés, énoncé avec assurance (une régression attribuée à la mauvaise révision).
- **C a trouvé deux faits que la référence avait manqués** (palier 367 en Q01, théorie des permissions invalidée en Q05). Les deux sont validés par le vérificateur.
- **Les points perdus par C sont des oublis, pas des erreurs** : il répond à la question posée mais ne reprend pas tous les éléments de la référence.
- **B (19/63) avec 30 fois moins de tokens que A** : un handover de ≈ 4 300 tokens, entièrement cité (91/91), donne le meilleur rendement par token (4,4 points / 1 000 tokens contre 0,29 pour A). Mais un handover est un kit de démarrage, pas une mémoire : il ne peut pas anticiper les 20 questions. C'est l'argument pour garder SCRIBE disponible en rappel plutôt que de tout miser sur la passation.
- **L'erreur de B** vient du lecteur, pas du handover : faute d'information sur le bug de parsing, il a rapproché la question du seul cycle « parsing » présent dans son document.
- **Autocorrection observée** : pendant la rédaction du handover, SCRIBE a relancé le vérificateur et réécrit le fichier jusqu'à 91/91 (6 rejets au premier contrôle externe, dont 1 faux rejet dû au vérificateur, corrigé depuis).
