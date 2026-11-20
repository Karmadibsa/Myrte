# Myrte — file hors ligne : actions manuelles à preuve obligatoire et statuts liés à Auth

**16 octobre 2026 — branche `dev`, PR #11 Draft.**
**Code et tests rédigés/poussés ; aucune exécution de tests, typecheck, lint, build, migration, déploiement ou merge.** Aucun changement de DA.

## Problèmes réellement relevés

Après la passe « exact JWT » sur `flushOfflineMutations`, les opérations manuelles `retryFailedMutation` et `discardOfflineMutation` de `apps/web/src/offline/mutations.ts` avaient encore une signature où le snapshot de révision `QueueActionSnapshot` était **facultatif**. Un autre appelant pouvait donc réessayer ou supprimer une mutation à partir de `userId` + ID sans preuve du contenu/état vu par l'utilisateur.

Le bouton de l'interface vérifiait l'UID et le JWT mais les **fonctions bas niveau** ne revérifiaient ni les données Auth ni le JWT avant une transaction Dexie. Une lecture/réutilisation programmatique du helper contournait ainsi le contrôle situé seulement au niveau du bouton.

Par ailleurs, dans `OfflineSyncStatus.tsx`, les spinners et erreurs asynchrones étaient stockés uniquement par `userId`. À la rotation de JWT **du même UID**, ces indicateurs pouvaient brièvement réapparaître au rendu avant le nettoyage `useEffect`, et un callback d'une ancienne session pouvait encore essayer de déclencher `sync()`.

## Code poussé

### 1. Mutations manuelles

`apps/web/src/offline/mutations.ts` :

- `retryFailedMutation(client, scope, mutationIdValue, expected)` et `discardOfflineMutation(client, scope, mutationIdValue, expected)` exigent maintenant **tous** les arguments. `scope` est `ReplayAuthScope = { ownerId, accessToken }`, conservé seulement en mémoire.
- Les deux fonctions appellent elles-mêmes `hasMatchingReplaySession(client,scope,privacyEpoch)` **avant** de démarrer leur transaction IndexedDB. Les tokens absents, expirés, changés ou un compte différent empêchent la mutation.
- `expected: QueueActionSnapshot` n'est plus facultatif. Dans la transaction de mise à jour ou de suppression, `isCurrentQueueAction` exige **l'exacte révision qui était visible**, y compris `actionRevision` opaque, status, compteur, dates, erreur et type. Une mutation modifiée dans un autre onglet ne peut être écrasée par le bouton resté ouvert ailleurs.
- Les autres gardes restent intacts : `retry` uniquement pour un échec prouvé non expédié et admissible ; `discard` interdit sur `syncing` ; notifications locales après une modification réelle.

`apps/web/src/offline/OfflineSyncStatus.tsx` passe explicitement `supabase`, le **JWT de la session qui affichait le bouton**, l'ID et son snapshot pour ces deux actions. La vérification JWT après `window.confirm` avant retrait reste en place.

### 2. Affichage et synchronisation

- `apps/web/src/lib/session-scoped-view.ts` exporte `hasVisibleSessionFlag(flag,userId,session)` : même UID **et même instance Auth** sont requis pour afficher les indicateurs temporaires.
- Les états `syncingFor`, `syncErrorFor`, `localReadErrorFor` et `localActionErrorFor` utilisent un objet `{userId,authSession}`, pas une simple chaîne UID. Ils sont filtrés **pendant le rendu**, avant l'effet de nettoyage, pour éviter que le même UID sous un nouveau JWT n'hérite du spinner ou de l'erreur de l'ancienne session.
- La fin d'un ancien `sync` ne doit plus effacer un éventuel spinner d'une session différente. `sync()` vérifie aussi que sa callback React appartient toujours à l'instance Auth visible **avant** de lancer le moteur.
- Les handlers d'erreur des actions `retry` et `discard` associent également les erreurs à la même session, pour ne pas montrer les anciennes erreurs dans la nouvelle.
- `apps/web/src/lib/session-scoped-view.test.ts` inclut de nouveaux tests **écrits, non exécutés** de filtrage des indicateurs sous session inchangée, reconnexion même UID/jeton différent, autre compte, session absente.

## Plan de recette Codex obligatoire

1. Lancer les tests unitaires, typecheck, lint, build et E2E réels de `dev` ; réparer toute erreur et documenter les commandes/sorties. **Ne pas annoncer de réussite à ce stade.**
2. Avoir deux onglets avec la même mutation `failed` mais deux versions successives de `actionRevision`. L'ancien bouton `retry/discard` doit retourner `false` **sans modifier** la ligne ; la nouvelle révision reste la seule actionnable.
3. Répéter en tentant d'appeler directement `retryFailedMutation` ou `discardOfflineMutation` avec un scope JWT A, alors que `supabase.auth.getSession()` renvoie JWT B du **même utilisateur**. Aucune transaction Dexie ne doit modifier la file.
4. Exécuter une tentative de réessai uniquement si `dispatchAttempted === false`, `uncertainServerOutcome !== true` et l'erreur est retriable. Une réponse ambiguë déjà expédiée (`rpc_unconfirmed`) reste **non réessayable**, même après un changement de session.
5. Ouvrir `window.confirm` de suppression, changer de compte ou faire tourner le JWT avant confirmation ; aucune suppression sous l'ancienne session.
6. Tester un `sync()` issu d'une callback périmée après reconnexion du même UID : la callback ne démarre pas une nouvelle synchronisation. Le nouveau composant déclenche sa propre synchronisation lorsque permis.
7. Simuler erreur de lecture/écriture Dexie et un RPC long pendant le renouvellement de JWT : ni spinner ni message d'erreur provenant de l'ancien contexte ne s'affichent dans le nouveau.
8. Vérifier la récupération d'un claim `syncing` interrompu : quarantaine après 30 minutes, contrôle de reçu serveur en **lecture seule**, maintien de la rétention 7 jours, confidentialité des logs.

## Limites connues

Le contrôle Auth effectué avant une transaction IndexedDB, et la preuve de révision vérifiée _dans_ la transaction, réduisent les risques de concurrence sans prétendre fournir une transaction atomique entre Supabase Auth et IndexedDB. **Un HTTP 200 ambigu n'est jamais la preuve qu'un RPC n'a pas été exécuté.**

Les tests documentent les cas à lancer plus tard par Codex. Claude pourra proposer d'autres formulations visuelles, mais sans retirer l'interdiction d'une relance non confirmée. `main` reste stable et aucune décision utilisateur n'est requise pour cette passe de code.
