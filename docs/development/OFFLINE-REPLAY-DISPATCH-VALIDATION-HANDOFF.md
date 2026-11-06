# Myrte — validation des demandes hors ligne AVANT un RPC

**16 octobre 2026 — dépôt `Karmadibsa/Myrte`, branche `dev`, PR #11 Draft.**
Code, tests et documentation poussés. **Aucun test/typecheck/lint/build/migration/déploiement/merge exécuté ; aucune DA modifiée.**

## Défaut confirmé par relecture statique

Même après les protections contre les brouillons illisibles, `flushOfflineMutations` pouvait prendre une opération `pending` encore présente dans une ancienne IndexedDB et :

1. la marquer `syncing` et `dispatchAttempted:true` **avant** de valider son payload métier et son identité `id` ;
2. appeler `replay()`, qui utilisait le **bilan hebdomadaire par défaut** si `kind` ne correspondait à aucun des trois autres types reconnus ;
3. recevoir une erreur de parsing local sous la forme d'un échec _après possible dispatch_, alors qu'aucune requête n'avait été envoyée.

La création directe en file `normalizeMutation` et `mutationId` avait la même branche finale implicite « sinon, weekly review », dangereuse pour un `kind` inconnu fourni depuis une ancienne version ou un appelant non typé.

L'intégrité des types TypeScript ne constitue pas une preuve de l'intégrité des enregistrements persistés dans IndexedDB. Un `kind` inconnu, un ancien ID incohérent ou un payload invalide **ne doit jamais partir vers le serveur**.

## Réalisations réellement poussées

### Prélecture atomique juste avant claim

Nouveau `apps/web/src/offline/replay-dispatch-preflight.ts` :

- `isDispatchableQueuedMutation(row)` exige un UID, un ID non vide, `status:'pending'`, `dispatchAttempted:false`, absence de réponse serveur déjà incertaine et un `kind` parmi les quatre mutations explicitement prises en charge.
- Chaque type doit passer son propre schéma Zod : séance planifiée, spontanée, résultat ou bilan.
- L'identifiant Dexie doit correspondre aux champs **de la requête d'origine** : `create_planned_session:<clientRequestId>`, `create_spontaneous_session:<clientRequestId>`, `record_session_result:<clientRequestId>` ou `submit_weekly_review:<UID>:<weekStart>`.
- Le **format historique** `submit_weekly_review:<weekStart>` reste accepté pour les anciens bilans, sous protection propriétaire et validation complète du payload.
- Le code **ne génère jamais** un nouvel ID de requête pendant cette validation.
- `invalidQueuedMutationUpdate` décrit une quarantaine `status:'failed'`, `lastError:'invalid_offline_payload'`, nouvelle révision opaque ; préserve le payload privé, propriétaire, UUID original, date de création, expiration normale de **sept jours**, ainsi que les marqueurs d'incertitude existants.

`apps/web/src/offline/mutations.ts` :

- `claimPendingMutation` contrôle maintenant `isDispatchableQueuedMutation(item)` **dans la transaction Dexie**, après avoir relu la ligne actuelle et **avant** d'écrire un token de claim ou d'appeler `replay`.
- Si la demande ne passe pas, elle est mise en quarantaine en conservant sa copie locale et sans départ RPC. L'événement de changement de file est déclenché après validation de la transaction.
- `replay()`, `normalizeMutation()` et `mutationId()` rejettent explicitement tout `kind` inconnu ; le cas « sinon, soumettre un bilan » est supprimé.
- Les garde-fous existants de JWT d'origine, epoch privé, claim token, réponse idempotente confirmée, quarantaine des RPC incertains, et revues manuelles restent inchangés.

### Récupération compréhensible sans fuite

- `apps/web/src/offline/OfflineSyncStatus.tsx` distingue `invalid_offline_payload` des pannes de réseau. Le message explique qu'une vieille saisie ne peut pas être relue de façon sûre et qu'**aucun nouvel envoi** n'a été lancé ; propose de la conserver/exporter avant un éventuel retrait.
- `apps/web/src/offline/recovery.ts` ne considère plus un type inconnu comme une création planifiée : retourne `Saisie locale non reconnue`, vers `/parametres/donnees`, sans réafficher de contenu personnel.

### Tests écrits, non exécutés

- Nouveau `apps/web/src/offline/replay-dispatch-preflight.test.ts` : les quatre types canoniques, l'ID hebdomadaire historique, kind inconnu, payload incomplet, ID d'origine discordant, `dispatchAttempted:true`, valeur legacy `undefined`, tentative serveur incertaine, et structure de quarantaine.
- `apps/web/src/offline/recovery.test.ts` : type inconnu vers l'export local, sans fuite de texte privé.
- `apps/web/src/offline/mutations.test.ts` : `mutationId` refuse un kind inconnu même avec un payload de bilan valide.

## Recette d'intégration Codex

1. Exécuter sur `dev` TypeScript, lint, tests unitaires, build et E2E. Corriger les erreurs rencontrées, enregistrer SHA et résultats réels, sans travestir le statut actuel.
2. Créer un enregistrement IndexedDB `pending` de kind inconnu, avec payload **parfaitement valide pour un bilan** et `dispatchAttempted:false`. Synchroniser : **zéro RPC** (surtout pas `submit_weekly_review`), état `failed/invalid_offline_payload`, UUID/payload/expiration inchangés, message de récupération.
3. Même scénario pour chacun des quatre types connus avec payload invalide et ID Dexie discordant. Aucune création/édition serveur, aucun `claimToken` ni `dispatchAttempted:true` inventé.
4. Simuler un ancien enregistrement `pending` sans `dispatchAttempted` explicite : ne pas considérer une valeur absente comme preuve que le RPC n'a jamais été expédié. La saisie doit rester protégée.
5. Vérifier les quatre opérations **valables** sur deux onglets, avec un unique claim transactionnel et un unique RPC, puis confirmation et suppression uniquement de la ligne exacte.
6. Mettre en file un bilan avec l'ID historique `submit_weekly_review:<semaine>`, schéma valide et owner correct : recette en lecture/écriture conforme sans collision avec une autre semaine ou un autre utilisateur.
7. Faire changer le JWT du même UID avant claim, après claim, puis pendant réponse RPC : aucun ancien résultat ne doit finaliser le nouvel Auth ; conserver les règles de récupération après 30 minutes sans renvoi automatique d'un RPC possiblement exécuté.
8. Vérifier que le message `invalid_offline_payload` n'affiche **aucune réponse personnelle**, SQL ou jeton, et que l'export local peut toujours servir de sauvegarde de la tentative illisible avant sa rétention normale.
9. Vérifier la cohérence avec `OFFLINE-QUEUE-UNREADABLE-IDENTITIES-HANDOFF.md` et `OFFLINE-QUEUE-ACTIONS-JWT-REVISION-HANDOFF.md` ; aucune migration ne doit détruire silencieusement une saisie utilisateur.

## Limites

Une entrée historique réellement jamais envoyée, mais sans marqueur `dispatchAttempted:false`, peut être mise en quarantaine plutôt qu'envoyée automatiquement. C'est délibéré : **l'absence de preuve d'envoi n'est pas la preuve d'absence d'envoi**. Une intervention utilisateur n'est pas nécessaire pour poursuivre le développement du code ; l'essai réel et les éventuelles corrections d'intégration appartiennent à la passe Codex. La direction artistique reste séparée.
