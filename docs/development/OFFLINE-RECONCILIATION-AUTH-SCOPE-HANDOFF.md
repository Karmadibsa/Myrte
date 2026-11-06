# Myrte — vérification des envois incertains et portée de session (Vigie)

Date : 16 octobre 2026. Branche : `dev`, PR #11 Draft.
**Lot codé et poussé ; aucun test, lint, typecheck, build, E2E, migration, merge ni déploiement exécuté.** Aucun changement de DA ni de règle produit.

## Anomalies vérifiées avant correction

1. `verifyUnconfirmedOfflineMutation()` faisait deux contrôles d'authentification avec le seul `user.id`. Lorsque le JWT d'un même compte était renouvelé, ou lors d'une reconnexion de ce compte pendant un RPC lent, une lecture commencée sous l'ancienne session pouvait revenir `confirmed` sous la nouvelle session. Une confirmation n'est valable que pour **le compte, la session exacte et la même révision IndexedDB**.
2. `OfflineSyncStatus` liait ses entrées et sa preuve `serverVerification` au `userId`, pas à l'objet `session` d'AuthProvider. Il pouvait donc présenter au premier rendu d'une rotation du JWT des boutons ou une ancienne preuve de confirmation datant de la session précédente.
3. Une erreur de lecture de `getLocalQueueSnapshot` montrait un message d'avertissement mais **conservait la liste d'actions précédente** : ses boutons `Réessayer` / `Retirer la saisie locale` restaient proposés alors que la version actuelle de la file ne pouvait pas être certifiée. Les gardes compare-and-swap du dépôt empêchaient déjà de nombreux écrasements, mais l'UI ne doit pas inciter à une action sur une copie périmée.
4. Un ancien rafraîchissement/sync pouvait laisser l'indicateur `Synchronisation…` bloqué après rotation de session, ou occuper le verrou utilisateur pendant que la nouvelle session tentait de lancer sa passe.

## Modifications réellement livrées

### Vérification en lecture seule

`apps/web/src/offline/verify-unconfirmed.ts` capture en mémoire le couple `(userId, access_token)` issu du premier `auth.getSession()` et emploie `isCurrentPrivateSession` pour comparer le compte **et** le JWT après lecture serveur. Une troisième vérification est faite après la relecture asynchrone de l'élément IndexedDB : même si le JWT a changé lors de cette étape, le résultat est `obsolete`, jamais `confirmed`.

L'ancien mécanisme `isSameUnconfirmedSnapshot` continue à refuser les entrées remplacées : même `id`, `kind`, `createdAt`, `updatedAt`, `actionRevision`, tentative, erreur et payload. La fonction n'envoie **aucun RPC métier** et n'efface jamais la file.

### Présentation et actions de la file

`apps/web/src/offline/OfflineSyncStatus.tsx` :

- garde `queueState` lié à `userId` **et à la référence d'objet Auth `session`**. `visibleSessionView` renvoie immédiatement une vue neutre lors d'un changement de compte ou de session (avant `useEffect`).
- associe `serverVerification` à cette même référence de session ; une confirmation ancienne ne peut pas apparaître sous un nouveau JWT ;
- après erreur de lecture du snapshot local, **vide les entrées actionnables** et montre un avertissement avec bouton `Actualiser les saisies locales` ; ne conserve pas d'anciens boutons de suppression ou de relance ;
- invalide les anciens états de vérification, de progression et les erreurs au changement de session. Les callbacks de vérification et de suppression comparent également l'objet Auth actif ; pour la suppression locale après `window.confirm`, ils revérifient le **JWT effectif** via `auth.getSession()` avant d'exécuter l'action gardée par révision.
- libère l'état visuel d'une synchronisation terminée sous un ancien JWT. Si la nouvelle session du **même utilisateur** a trouvé le verrou occupé, un compteur `syncCycle` provoque une nouvelle **inspection de file** après la libération du verrou. Ceci ne réémet pas les demandes `rpc_unconfirmed` : les protections existantes `requiresUncertainReplayReview` et `claimPendingMutation` restent en place.

### Tests rédigés, NON exécutés

- `apps/web/src/offline/verify-unconfirmed.test.ts` complété : `isCurrentPrivateSession` refuse le nouveau JWT du même compte, une autre identité et la déconnexion.
- `apps/web/src/offline/sync-visibility.test.ts` ajouté : `visibleSessionView` masque les entrées et compteurs de la file avant que les effets React ne nettoient les états de l'ancienne session.

Les tests existants de `verify-unconfirmed`, `queue-action-guard`, `replay-guard`, `retry-policy`, `queue-risk` et `mutations` restent nécessaires.

## Vérifications Codex obligatoires avant merge

1. Exécuter les scripts réels format/lint/TypeScript/tests unitaires/build/Playwright (aucune réussite présumée), consigner SHA et journaux.
2. Avec deux JWT différents mais le **même UID**, suspendre `verifyUnconfirmedOfflineMutation` pendant la lecture serveur puis lors de la lecture Dexie : résultat `obsolete` après rotation, aucune preuve verte/prompt de retrait hérité.
3. Mettre en attente `getLocalQueueSnapshot`, changer de compte ou de session, rendre l'ancienne lecture : aucun bouton de l'ancienne file ni message de confirmation précédent. Injecter une erreur IndexedDB alors qu'un ancien snapshot existe : **aucun bouton d'action** visible ; seul le rechargement manuel est proposé.
4. Maintenir la confirmation `window.confirm` de suppression ouverte, changer de session dans un autre onglet, confirmer : vérifier qu'aucune suppression locale ne part depuis l'ancienne session.
5. Retarder une synchronisation sous le JWT A, passer au JWT B pour le même UID, libérer la première : le spinner de B ne doit pas rester bloqué et une nouvelle inspection peut reprendre. Vérifier que toute entrée avec `uncertainServerOutcome` reste **quarantinée** sans RPC répété ; ne tester les écritures qu'avec des données synthétiques.
6. Rejouer les scénarios de conflit local multi-onglets, expiration sept jours, déconnexion et purge distante. Vérifier RLS SQL et la différence entre erreur de transport et résultat réellement confirmé.

## Suite

Pas de décision Axel nécessaire. Cette passe n'établit pas la qualité du build ou du runtime sans recette Codex. Claude pourra proposer une meilleure hiérarchie de la présentation ou une critique justifiée des décisions UX ; ne pas retirer les gardes de session, la vérification de révision ou l'interdiction de répéter automatiquement une écriture incertaine.
