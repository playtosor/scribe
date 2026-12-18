# Étude de cas — Savant 1.4 en « oracle /btw » pour la release 1.0.1 de m_AI_l

Source : session OpenCode `ses_d8eab4514ffeINdyXxAB46WWmW` (fork de `ses_d8fb61a7affe3lCK3AKi3BxADW`), dossier `C:\dev\m_AI_l_EXPORT`, modèle `opencode/subq-savant-1.4-free` variante `max`, agent `build`. Export local : `scribe/sessions/` (version complète non caviardée : **ne pas publier**).

## Mise en place

1. HUMAN donne à Savant le transcript de la session ARCHI4 (Qwen4 max, 124 messages, 16/10 → 12/12/2026) : Savant lit `ARCHI4.txt` en entier (1 929 lignes) et produit l'index `[M1]…[M124]` puis le script `number_messages.js`.
2. La session est clonée (fork) : l'original part sur un projet connexe, le clone devient « l'oracle du projet, sans mobiliser ARCHI (comme /btw) ».

## Ce que l'oracle a fait (13/12/2026, 21:37 → 22:29, environ 50 minutes)

| Étape | Résultat | Validation HUMAN |
|---|---|---|
| État de la release | Vérifié en direct : registry `latest = 1.0.0`, code gelé à 478/478, seul le pass documentaire restait ouvert dans `CHECKLIST_1.0.1.md` | — |
| Bump de version | `1.0.0 → 1.0.1` sur core et mcp (`npm version … --no-git-tag-version`) | « Peux-tu faire le bump ? » |
| Sync plugin | `sync-plugin.sh` inutilisable (pas de bash) → les deux étapes reproduites à la main, hash source/destination vérifiés | « oui » |
| Build | `pnpm -r build` bloqué par pnpm 12 → contournement `npm run build` par package | « Oui » |
| Commit SVN | r604, 4 fichiers | « ok » |
| Push GitHub | Rejet (commit distant plus récent) → contenu vérifié, déjà inclus côté SVN → fast-forward propre sans réécriture d'historique | « oui » |
| Gates | `npm pack --dry-run` core et mcp, gate AST-GREP (29 contrôles), `npm whoami` → 401 détecté | « lance les tests que tu peux » |
| Smoke test | Message récapitulatif envoyé à ARCHI via la mailbox en signant AGENT1 | idem |
| Publication npm | Commandes données à HUMAN (auth hors session) | HUMAN publie |
| Support post-release | Diagnostic d'un `npx … m-ai-l-activity-feed` en échec chez HUMAN ; vérification registry `latest = 1.0.1` ; explication du cache CDN de npmjs.com | — |

## Défauts latents trouvés au passage

- `C:\dev\m_AI_l_EXPORT\commit.bat` ne transmet pas ses arguments (`call` sans `%*`) : message de commit et `/Y` perdus.
- `pnpm-workspace.yaml` contient des `allowBuilds` avec la valeur littérale « set this to true or false » → `ERR_PNPM_IGNORED_BUILDS`.
- Sous PowerShell, `where` est un alias de `Where-Object` : le diagnostic `where npx` ne prouvait rien (`where.exe` ou `Get-Command`).

## Chiffres

| Mesure | Valeur |
|---|---|
| Appels d'outils | 64 (shell 40, read 15, grep 3, glob 1, write 1, edit 1, mailbox 1, execute 2), 1 en erreur |
| Plus gros contexte sur un pas | ≈ 138 000 tokens |
| Tokens cumulés | 246 339 en entrée + 6,2 M lus en cache, 10 289 en sortie, 20 186 de raisonnement |
| Coût | 0 $ (offre gratuite) |
| Contexte de l'ARCHI frontier consommé | **0** : il travaillait sur un autre projet pendant ce temps |

## Ce que cela montre

1. **Un second mode d'usage, absent de l'interview** : l'interview décrit un *témoin* (mémoire, citations, aucune action). L'expérience montre un *opérateur supervisé* : Savant exécute la routine de release, chaque étape à risque est déclenchée par un « oui » de HUMAN. Les deux modes sont compatibles ; ils diffèrent par les permissions accordées.
2. **La connaissance du projet vient du transcript** : la reprise (« prochaines étapes ? ») a été juste dès la première réponse, sans brief dédié.
3. **Limite** : l'oracle n'avait lu que `ARCHI4.txt` (les messages, ≈ 130 000 caractères), pas les résultats d'outils (`ARCHI4.json`, ≈ 525 000 tokens une fois nettoyé). Le corpus SCRIBE comble ce manque.
4. **Point de vigilance** : les actions ont été vérifiées par HUMAN au fil de l'eau, pas par un mécanisme. Pour un usage plus autonome, les garde-fous de l'interview (lecture seule par défaut, citations vérifiées, pas de commit sans validation) restent nécessaires.
