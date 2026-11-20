# Myrte — synchronisation hors ligne liée au JWT d'origine

**Date : 16 octobre 2026 — `dev`, PR #11 Draft.**
**Code et tests écrits puis poussés. Aucun test, lint, typecheck, build, migration, merge ou déploiement exécuté.** La DA reste réservée à Claude.

## Défaut identifié dans le moteur existant

Le moteur `apps/web/src/offline/mutations.ts` possédait déjà :

- l'isolation par `userId`, `currentLocalPrivacyEpoch()` et la disponibilité locale ;
- une réservation atomique Dexie par `claimToken`/status `syncing` ;
- la quarantaine au bout de 30 minutes des demandes dont le serveur a peut-être traité l'appel RPC ;
- les marqueurs `dispatchAttempted` et `uncertainServerOutcome`, interdisant toute réémission automatique d'une tentative possiblement envoyée.

Mais `hasMatchingReplaySession(client,userId,epoch)` n'inspectait que **l'UID**. Un renouvellement Auth ou une déconnexion/reconnexion du **même compte** avec un nouveau `access_token` laissait potentiellement l'ancien lot :

1. envoyer une autre mutation sous la nouvelle session ;
2. interpréter un succès réseau tardif comme reçu valide et **supprimer** une ligne Dexie de l'ancienne session ;
3. transformer une exception de l'ancien RPC en échec de la file courante.

Ces erreurs n'exigent pas de changer de compte pour se produire : une rotation JWT suffit.

## Changements réellement poussés

### Scope de synchronisation

`apps/web/src/offline/replay-guard.ts` ajoute :

- `ReplayAuthScope = { ownerId, accessToken }` ;
- `isCurrentReplayAuthSession(scope, session)`, comparant **UID exact et JWT exact**. Ne conserve aucun secret dans IndexedDB, dans un `localStorage`, dans une clé React ou dans un journal.

`apps/web/src/offline/mutations.ts` :

- `captureReplaySession(client,userId,startedEpoch)` capture l'UID et le JWT **une seule fois au début du lot** après le contrôle de l'époque privée et de la présence d'une session valide ;
- chaque `hasMatchingReplaySession` vérifie à présent cette même valeur JWT, ainsi que les contrôles UID, epoch et disponibilité ;
- les vérifications couvrent le début, le nettoyage de rétention, la récupération des claims, l'énumération de la file, **avant la réservation**, **après la réservation et avant dispatch**, et **après la réponse RPC** ;
- **nouveau contrôle dans le `catch` de `replay()`** : une erreur renvoyée sous un JWT désormais périmé ne finalise pas `failed` dans Dexie.
- si un claim n'a **pas encore** été envoyé, le moteur peut le remettre en `pending` avec `dispatchAttempted:false` comme auparavant. Si le RPC était déjà parti, le moteur laisse le claim `syncing` inchangé pour sa future quarantaine/lecture en mode vérification : **aucun renvoi automatique, aucun effacement spéculatif**.

Le moteur ne prétend pas pouvoir garantir une transaction atomique entre le système Auth, le réseau RPC et IndexedDB : la confirmation de l'écriture SQL passe par l'identifiant idempotent et un reçu serveur valide.

### Action manuelle

`apps/web/src/offline/OfflineSyncStatus.tsx` vérifie désormais `supabase.auth.getSession()` avec le JWT capturé **avant** de réactiver manuellement une mutation `failed` en `pending`. Une capture de file offerte sous un ancien token n'autorise plus le bouton « Réessayer » de l'ancien contexte. La suppression locale possédait déjà sa vérification stricte après `window.confirm`.

### Tests écrits, non exécutés

`apps/web/src/offline/replay-guard.test.ts` : les cas `isCurrentReplayAuthSession` incluent même UID/même JWT (autorisé), **même UID/JWT renouvelé (refusé)**, utilisateur différent, déconnexion et jeton manquant. Les contrats existants `canFinalizeReplay` et `replayFinalizationFlags` restent testés.

## Recette Codex : cas bloquants avant fusion

1. Exécuter lint, TypeScript, tests unitaires, build et E2E du dépôt ; corriger d'abord les éventuels défauts d'intégration.
2. Peupler une file synthétique `pending` avec deux séances sous un seul UID. Simuler `getSession()` renvoyant JWT A puis JWT B **avant le premier dispatch** ; aucune écriture RPC sous l'ancien scope.
3. Suspendre un RPC `create_planned_session`, faire passer Auth de JWT A à JWT B **du même compte**, puis résoudre RPC A avec un succès valide. Le `claimToken` initial ne doit pas être supprimé par cette réponse ; il doit rester en `syncing` puis passer en `failed/rpc_unconfirmed` via la récupération des in-flight périmés, sans réémission automatique.
4. Répéter avec un rejet/exception réseau sous JWT A : la branche `catch` doit elle aussi préserver le claim ancien.
5. Sous session stable, vérifier qu'un reçu RPC légitime finalise **une seule fois** la ligne ; deux `flushOfflineMutations()` concurrents ne rejouent pas le même claim.
6. Simuler un échec de validation Auth **après réservation mais avant** `replay()` : le `pending` est restitué avec `dispatchAttempted:false` ; aucun RPC n'est envoyé.
7. Tester un clic sur « Réessayer » exposé sous JWT A, remplacer le jeton juste avant l'action et lire Auth sous JWT B : la file ne change pas. Répéter les scénarios `Retirer la saisie locale` et boîte `window.confirm` ouverte durant la reconnexion.
8. Vérifier que la quarantaine de 30 minutes et la rétention locale de 7 jours se comportent toujours conformément aux règles de produit, puis vérifier la preuve serveur par `verifyUnconfirmedOfflineMutation` avant suppression manuelle.
9. Contrôler l'absence de JWT et de données personnelles dans logs, messages de statut, exports JSON, clés DOM et IndexedDB.

**Limite de sûreté explicitée :** l'état d'une requête déjà envoyée et privée de réponse est « incertain », **pas « échoué sans effet serveur »**. Codex doit conserver cette distinction et les mécanismes d'idempotence. Aucun programme d'entraînement imposé, aucune modification de la direction artistique.
