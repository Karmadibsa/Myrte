# MYRTE — empêcher l'écrasement du bilan hors ligne entre onglets

**16 octobre 2026 — code + tests préparés sur `dev`, non exécutés.** `main` inchangée ; pas de refonte DA, migration, changement de rétention ou déploiement.

## Risque effectivement présent

Les brouillons `weekly_review` étaient protégés par jeton de révision Dexie. En revanche, l'étape finale `queueOfflineMutation`, une fois un bilan préparé et sa prélecture `getWeeklyReviewQueueState` effectuée, pouvait être appelée depuis deux onglets successifs pour **la même semaine**. L'ancienne logique `canReplacePendingWeeklyReview` vérifiait l'absence d'envoi serveur et l'état `pending`, mais ne comparait pas **la version de file observée** par l'onglet avec celle encore présente au moment du remplacement. Un bilan local récent pouvait être remplacé sans que l'ancien onglet détecte l'intercalation.

## Garde-fous livrés

1. `queue-action-guard.ts` fournit `snapshotQueueAction` (statut, type, dates, tentatives, erreur normalisée, révision opaque ; **aucun texte de bilan ou userId**) et `mayWriteExpectedWeeklyReview`.
2. `weekly-review-queue.ts` retourne une `actionSnapshot` uniquement quand une seule entrée de cette semaine a été trouvée. Une situation avec plusieurs identités historiques ne devient pas éditable.
3. `WeeklyReviewsPage.tsx` fournit désormais à `queueOfflineMutation` l'état exact de file lu juste avant l'écriture : `expectedWeeklyReview: null` s'il n'y avait rien, ou `actionSnapshot` pour une édition légitime.
4. `mutations.ts` compare la version **à l'intérieur de la transaction Dexie `rw`**, immédiatement avant ajout/remplacement. Si une entrée est apparue, a disparu, a été réclamée pour envoi, a changé de révision ou appartient à un autre compte, il refuse la mutation. Une ancienne version sans token est aussi comparée sur les autres champs existants. Les erreurs conservent le code de collision déjà masqué par un message humain dans la page.
5. Une édition d'un bilan déjà en file exige maintenant une preuve de prélecture : aucune écriture locale d'un payload différent ne peut remplacer `pending` sans `expectedWeeklyReview`. L'appel de secours `origin: uncertain` demeure inchangé : une tentative potentiellement reçue par Supabase est **mise en quarantaine sans nouvel envoi**.
6. `WeeklyReviewsPage.tsx` invalide les anciennes réponses asynchrones de consultation de file à chaque nouvelle demande, changement de semaine et démontage, pour ne pas réactiver les boutons d'une version obsolète. La comparaison transactionnelle reste la protection principale.

## Tests écrits, encore à exécuter par Codex

- `queue-action-guard.test.ts` : semaine initialement vide, entrée apparue entre prélecture et commit, compte/id différents, jeton changé malgré milliseconde identique, passage `pending → syncing`, version historique sans token, snapshot sans payload/owner.
- `weekly-review-queue.test.ts` : lecture exacte des métadonnées, absence de texte libre et de propriétaire dans le snapshot, comportement de la file purement hors ligne.
- `mutations.test.ts` : conserver les non-régressions d'idempotence, statut `pending`/incertain, migration historique et remplacement sûr.
- `tests/e2e/weekly-review-draft-resume.spec.ts`, `tests/e2e/weekly-draft-multitab.spec.ts`, `tests/e2e/weekly-review.spec.ts` (vérifier les chemins présents avant d'exécuter), plus tests Auth/offline.
- **À compléter avec un scénario contrôlé Dexie à deux onglets** : intercaler la mise à jour de la file B après la prélecture A mais avant son `rw`. A doit recevoir une collision, B conserver son texte et son UUID de requête, aucun RPC métier ne doit partir de A. Simuler également la création simultanée de la première entrée et le changement `pending→syncing` pendant la prélecture.
- Faire tourner `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm unit` et Playwright sur une base/identité **synthétiques**, en consignant résultats réels et SHA exact. Aucun de ces tests n'a été lancé dans cette passe.

## Garanties et limites

- La comparaison concerne l'état local de file **au moment de la transaction**. Elle ne remplace pas la vérification des identités Supabase ni l'optimisme serveur `expectedUpdatedAt`.
- Les données ne sont ni chiffrées par ce module ni conservées au-delà des règles précédentes. Les collisions ne déclenchent aucun envoi ni suppression automatique.
- Les lectures et sauvegardes en provenance d'onglets différents peuvent encore afficher temporairement un état ancien ; l'action elle-même échoue sans écraser.
- Claude peut rendre la résolution du conflit plus claire, mais pas remplacer ce contrôle par un simple avertissement visuel.
