# Myrte — collision entre secours RPC incertain et file hors ligne

**16 octobre 2026 — code et tests écrits sur `dev`, non exécutés.** `main` inchangée. Aucun nouveau schéma SQL, aucune modification des durées de rétention ou de la DA.

## Risque corrigé

`queueOfflineMutation` reconnaît une clé d'idempotence déjà présente dans IndexedDB. Pour une tentative de secours avec `origin: 'uncertain'`, son ancien comportement pouvait rendre `uncertainServerOutcome: true` et changer `actionRevision` **même si l'entrée identique était en `syncing`**, ou si un conflit avait déjà été identifié. Une revendication active et un conflit serveur ne sont pas des brouillons libres à reclasser.

Deuxième conséquence : lors d'une soumission `origin: 'offline'`, une entrée préexistante avec le même payload, mais déjà `failed`/`syncing`/incertaine, pouvait être renvoyée à l'UI comme si une nouvelle entrée locale venait d'être sauvegardée pour synchronisation. La copie subsistait, mais la confirmation présentée à l'utilisateur était trompeuse.

## Travaux livrés

- `apps/web/src/offline/uncertain-fallback-state.ts` :
  - `uncertainFallbackAction` classe un secours manuel identique : `pending` ou `failed` à mettre en quarantaine, `failed/rpc_unconfirmed` déjà protégé à conserver sans modification, `syncing`/`conflict`/statut corrompu à refuser.
  - `canAcknowledgeExistingOfflineRequest` n'accepte un doublon hors ligne inchangé que si l'entrée est `pending`, jamais envoyée, avec zéro tentative et aucun signal d'erreur ou d'incertitude ; les anciennes lignes sans preuve explicite échouent de manière conservatrice.
- `apps/web/src/offline/mutations.ts` appelle ces règles **dans sa transaction Dexie rw existante**, après lecture de la ligne. Aucun `claimToken`, `actionRevision`, payload, `createdAt` ou `expiresAt` de l'opération en cours/conflit n'est modifié lors d'une collision.
- Une entrée strictement `failed/rpc_unconfirmed` déjà quarantainée reste un secours idempotent valide. Un nouveau secours `pending`/`failed` avec payload identique passe en `failed/rpc_unconfirmed`, avec conservation de l'identité et de l'expiration initiales et **aucune réémission réseau**.
- `WeekPage` et `SpontaneousSessionPage` affichent un message métier neutre lorsque le secours manuel entre en collision avec la file ; le formulaire ne termine pas son brouillon sur ce refus. Le bilan hebdomadaire possédait déjà un retour de collision spécifique.

## Tests rédigés, à exécuter par Codex

- `apps/web/src/offline/uncertain-fallback-state.test.ts` : `syncing`/claim actif, `conflict`, `pending` avec et sans dispatch historique, `failed` incertain, réutilisation identique déjà quarantainée, entrée ancienne sans drapeaux, statut Dexie illisible, refus des fausses confirmations `pending`.
- Suites existantes : `apps/web/src/offline/uncertain-replay.test.ts`, `mutations.test.ts`, `replay-guard.test.ts`, `queue-action-guard.test.ts`, `tests/e2e/offline-network-rescue.spec.ts`, `offline-transport-reconciliation.spec.ts`, `offline-stale-claim-reconciliation.spec.ts`, `offline-account-switch.spec.ts`.
- **E2E préparé** : `tests/e2e/offline-uncertain-active-claim-collision.spec.ts` intercepte la création spontanée, introduit une ligne synthétique `syncing` à identifiant/payload identiques puis actionne le véritable bouton de secours ; doit conserver `claimToken`, `actionRevision`, statut, payload et expiration, sans deuxième RPC. **À exécuter et stabiliser par Codex.**
- **À compléter dans la recette Dexie multi-onglets** : simuler un secours manuel de même UUID pendant une revendication `syncing` et sur une opération `conflict`. Capturer le clone avant/après la transaction : intégrité parfaite de `claimToken`, statut, revision, erreur et expiration ; le secours doit être refusé, le brouillon source doit rester présent. Avec une ligne `failed/rpc_unconfirmed` déjà protégée, répéter l'action : aucun changement et aucune nouvelle RPC. Avec une ligne `failed/network_error`, simuler un nouveau RPC direct dont la réponse est perdue : reclassifier sans envoi.
- Vérifier sur le SHA exact : `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm unit`, `pnpm build`, tests Playwright et non-régression sur les migrations Supabase déjà existantes. **Rien n'a été exécuté dans cette passe.**

## Limites

- Les cas `syncing` et `conflict` refusent l'écriture de secours pour conserver l'entrée d'origine. L'UI de suivi peut expliquer/faire consulter la situation, mais ne doit pas annuler une transaction en cours.
- Une réponse serveur ambiguë ne vaut pas échec avéré : on préserve les clés d'idempotence et on n'autorise que la vérification en lecture seule.
- Les fonctions isolées facilitent la validation de la règle, mais **ne prouvent pas sans tests Dexie** que les interactions transactionnelles concurrentes sont correctes.
- Claude peut faire évoluer la présentation et les textes après Codex, en argumentant ses suggestions sans supprimer les invariants ci-dessus.
