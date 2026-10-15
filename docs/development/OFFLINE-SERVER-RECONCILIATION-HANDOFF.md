# Myrte — vérification serveur en lecture seule d'une réponse RPC incertaine

**Date :** 15 octobre 2026. **Branche :** `dev`. **Statut :** implémentation et tests écrits, **non exécutés**. `main` inchangée ; aucune migration SQL, aucune CI ni refonte DA.

## Besoin réel

Lorsqu'un replay reçoit `error: null` mais sans preuve de l'enregistrement, Myrte conserve la mutation avec `status: failed` et `lastError: rpc_unconfirmed`. La personne doit pouvoir **chercher une preuve de l'enregistrement côté serveur, sans envoyer une deuxième fois la mutation**. Voir `OFFLINE-RPC-CONFIRMATION-HANDOFF.md`.

## Implémentation

- `apps/web/src/offline/verify-unconfirmed.ts` :
  - `verifyUnconfirmedOfflineMutation(client, userId, mutationId)` effectue une **lecture seule**, pour les seules entrées en `failed/rpc_unconfirmed` appartenant au compte courant ;
  - vérifie la session Supabase et la génération de confidentialité avant, puis après la lecture ;
  - utilise exclusivement les projections RLS restreintes aux champs nécessaires ;
  - relit l'entrée Dexie après la requête pour refuser un résultat arrivé après un changement de compte, une purge ou une modification concurrente de la mutation ;
  - renvoie `confirmed`, `not_confirmed` ou `obsolete`, sans stocker ni divulguer une note privée.
- `isRecordedOfflineMutation(item, row, userId)` exige une correspondance stricte :
  - création planifiée : `sessions.user_id`, `origin = planned`, `client_request_id` et UUID de séance valide ;
  - création spontanée : mêmes identités, `origin = spontaneous` ;
  - résultat : `sessions.id = sessionId`, `result_status` et `result_client_request_id = clientRequestId`, plus propriétaire ;
  - bilan : `weekly_reviews.week_start` et `last_client_request_id = clientRequestId`, plus propriétaire.
- `OfflineSyncStatus.tsx` affiche un bouton **Vérifier cet enregistrement sur le serveur** uniquement pour `rpc_unconfirmed`. Le résultat ne prétend jamais que `not_confirmed` signifie « pas enregistré ». Une correspondance positive n'efface pas automatiquement la saisie ; le retrait reste disponible **avec confirmation explicite** via le contrôle existant.
- Les messages sont rattachés au **compte et à la révision de l'entrée locale** ; un résultat d'un ancien onglet ne doit pas se reporter sur une nouvelle mutation.

## Tests écrits pour Codex

1. `apps/web/src/offline/verify-unconfirmed.test.ts` : quatre catégories de preuve serveur, mauvais compte, mauvais UUID de requête, mauvais statut de résultat, autre semaine, réponse absente ou ambiguë.
2. `tests/e2e/offline-server-reconciliation.spec.ts` : simulation d'une entrée `rpc_unconfirmed` et d'une lecture serveur correspondante, vérification du message, de **zéro RPC d'écriture** et de la conservation de la mutation locale. Nettoyage uniquement de la fixture synthétique.
3. Rejouer les tests `replay-confirmation.test.ts` et `offline-replay-unconfirmed.spec.ts`.
4. À compléter : serveur retournant aucune ligne, accès RLS refusé, autre compte connecté pendant la lecture, requête lente suivie d'une suppression ou d'un nouveau claim, valeur `clientRequestId` invalide, deux onglets vérifiant la même opération.
5. Vérifier les colonnes exactes sur la base Supabase effectivement installée : `sessions.client_request_id`, `sessions.result_client_request_id`, `weekly_reviews.last_client_request_id`, `user_id`, ainsi que leur visibilité sous RLS.

## Contraintes et limites assumées

- Une correspondance exacte est une **preuve positive de présence** au moment de la lecture. Une non-correspondance n'est **pas** une preuve d'absence : une semaine a pu être modifiée plus tard, l'accès peut être refusé, une ligne peut avoir changé ou la lecture peut échouer.
- La vérification n'émet aucun RPC de modification, ne relance aucun replay et ne supprime pas IndexedDB. La personne doit encore confirmer explicitement si elle choisit d'effacer sa copie.
- Les anciennes mutations conservent la rétention existante de **7 jours** ; aucune conservation illimitée n'est introduite.
- Ce mécanisme ne remplace ni l'idempotence serveur, ni les protections de la file, ni la validation de l'état réel par Codex.
- L'UI est volontairement fonctionnelle et sobre ; Claude pourra revoir les libellés et les parcours après validation technique, en justifiant toute proposition de modification des règles.
