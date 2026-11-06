# Myrte — clôture technique des races de synchronisation multi-onglets

**15 octobre 2026 — branche `dev`.** Code et tests écrits ; **aucun test exécuté**. Aucune modification de `main`, aucun déploiement ni GitHub Actions. Revue Codex requise avant gel.

## Modifications réelles

### Confirmation RPC liée au compte et à la tentative

`apps/web/src/offline/replay-confirmation.ts` doit maintenant exiger, pour chaque replay :

- une ligne RPC composite unique portant un UUID valide ;
- si le propriétaire est fourni par le runner, `user_id` égal au compte Auth actif ;
- une **création planifiée** avec `origin = planned` et `client_request_id` exact ;
- une **activité spontanée** avec `origin = spontaneous` et `client_request_id` exact ;
- un **résultat** avec `id = sessionId`, `result_status` exact **et** `result_client_request_id = clientRequestId`. Une séance et un résultat identiques mais provenant d'une autre tentative ne suffisent plus ;
- un **bilan** avec `week_start` et `last_client_request_id` exact.

Le runner `flushOfflineMutations` fournit désormais le compte attendu à la confirmation. Les quatre contrats proviennent des migrations SQL versionnées (`0060_planned_session_idempotency_payload.sql`, `0062_session_result_rpc_names.sql`, `0095_spontaneous_session_idempotency_and_feeling.sql` et migrations de bilan). **Codex doit vérifier leur présence sur la base réelle.**

Une réponse HTTP 200 vide, d'un autre utilisateur, ou portant la mauvaise tentative **ne supprime pas l'opération locale**. Elle entre dans le parcours `rpc_unconfirmed`, sans réessai automatique ; une personne peut utiliser la vérification serveur en lecture seule.

### Synchronisation de l'état entre onglets

`apps/web/src/offline/queue-events.ts` publie seulement le littéral fixe `changed` sur `BroadcastChannel('myrte-offline-queue-v1')`. Aucun `userId`, texte libre, payload, session Auth ou claim token n'est transmis. Le destinataire déclenche son propre rafraîchissement IndexedDB, **sans republier** le signal. Si BroadcastChannel est indisponible, les événements même onglet et la remise à jour au retour de focus restent utilisables.

`mutations.ts` émet un signal **après le commit Dexie**, en cas de claim, finalisation, retry, retrait volontaire et récupération d'un ancien claim `syncing` après crash. Les opérations annulées par une purge ou un changement de compte ne doivent pas réactiver une ancienne file.

### Vérification serveur à résultat asynchrone

`verify-unconfirmed.ts` vérifie maintenant l'identité **complète** de l'opération locale avant et après la lecture serveur : propriétaire, type, identifiant, statut, erreur `rpc_unconfirmed`, `createdAt`, `updatedAt`, compteur, marqueurs de dispatch et payload. Une mutation réessayée, retirée ou recréée sous la même clé ne peut plus réutiliser l'ancienne preuve. `OfflineSyncStatus.tsx` invalide également les anciennes réponses lors d'une nouvelle vérification, d'un retrait ou d'un changement de compte.

La vérification est toujours **strictement en lecture seule**. Une correspondance négative n'est pas une preuve d'absence. Rien n'est effacé automatiquement.

## Tests écrits, non exécutés

- `offline/replay-confirmation.test.ts` : identifiant de résultat correct/mauvaise tentative, origine planifiée/spontanée, mauvais propriétaire/absence de propriétaire.
- `offline/verify-unconfirmed.test.ts` : refus d'une réponse tardive après réessai, suppression, recréation, mutation ou changement d'utilisateur.
- `tests/e2e/offline-queue-multitab-notifications.spec.ts` : deux onglets, modification locale synthétique et signal de rafraîchissement sans charge personnelle, disparition de l'alerte après retrait de la fixture.
- Non-régressions `offline-replay-unconfirmed.spec.ts`, `offline-server-reconciliation.spec.ts`, `draft-multitab-safety.spec.ts`, `offline-account-switch.spec.ts` et `session-results.spec.ts`.

## Vérifications prioritaires Codex

1. TypeScript, Vitest et Playwright sur toutes les nouvelles fonctions ; pas de promesse de réussite à ce stade.
2. Format du RPC `record_session_result_idempotent` effectivement déployé : `result_client_request_id` disponible et exact pour un appel initial **et** un replay idempotent.
3. En réponse `200` avec identifiant d'une autre tentative, conserver en IndexedDB et afficher `rpc_unconfirmed` sans retry.
4. Plusieurs onglets : claim et finalisation atomiques, aucune boucle BroadcastChannel ; absence totale de données personnelles dans les signaux.
5. Déconnexion pendant lecture serveur lente, retry concurrent, suppression de la mutation pendant la vérification, changement de compte avant affichage.
6. Examiner les fixtures E2E synthétiques et leurs sélecteurs, puis corriger les écarts avant de considérer ce lot comme validé.
7. Conservation de 7 jours inchangée : alerte et export personnel doivent rester fonctionnels, sans prolongation silencieuse.

**Séquence de travail :** Codex stabilise les types, RPC, tests, erreurs et sécurité. Claude pourra ensuite simplifier l'UX et la DA, y compris en proposant des règles alternatives avec justification, sans réduire les protections contre doublons et pertes de données.
