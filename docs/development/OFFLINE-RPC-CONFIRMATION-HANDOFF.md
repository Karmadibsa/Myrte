# Myrte — preuve de confirmation avant retrait d'une mutation hors ligne

**Date :** 15 octobre 2026. **Branche :** `dev`. **État :** code et scénarios écrits, **non exécutés**. Aucune modification de `main`, aucun déploiement, aucune action GitHub.

## Risque corrigé

Auparavant `flushOfflineMutations()` effaçait une mutation locale dès lors que Supabase renvoyait `error: null`, même avec `data: null`, une liste vide ou une ligne sans rapport avec la requête envoyée.

Un code HTTP 200 seul ne garantit **pas** que la saisie ait été acceptée. Perdre la copie locale à cette étape pourrait rendre impossible la récupération d'une séance, d'un résultat ou d'un bilan.

## Implémentation

- `apps/web/src/offline/replay-confirmation.ts` : `isConfirmedOfflineReplay(item, data)` valide la forme RPC **une ligne composite avec UUID valide**, et le lien exact avec la mutation.
  - `create_planned_session` : `id` valide et `client_request_id` égal à la clé d'idempotence du payload.
  - `create_spontaneous_session_idempotent` : `id` valide, `client_request_id` exact et `origin = spontaneous`.
  - `record_session_result_idempotent` : `id` égal à `sessionId` et `result_status` égal au statut enregistré.
  - `submit_weekly_review` : `id` valide, `week_start` égal à `weekStart` et `last_client_request_id` exact.
- Ces champs ont été vérifiés **dans les définitions SQL versionnées** du dépôt. Cela ne prouve pas qu'une migration a été appliquée sur une base distante ; Codex devra vérifier le schéma effectivement déployé.
- `apps/web/src/offline/mutations.ts` : seul un résultat positivement confirmé déclenche `finalizeReplay(..., 'delete')`. Une réponse vide, ambiguë ou incohérente passe en **`failed`**, en conservant le payload/idempotency key de l'ancienne ligne (aucune réémission automatique).
- `apps/web/src/offline/error-codes.ts` : code stable et sans données personnelles `rpc_unconfirmed`, distinct des erreurs réseau et SQL. Aucun message brut de serveur n'est persisté.
- `apps/web/src/offline/OfflineSyncStatus.tsx` : explication de la vérification manquante et de la nécessité de **vérifier la donnée côté serveur avant toute suppression de sa copie locale**. L'option de retry automatique n'est **pas** proposée pour `rpc_unconfirmed`.

## Tests préparés pour Codex

1. `apps/web/src/offline/replay-confirmation.test.ts` : lignes positives sur 4 types de mutations, null/undefined/array vide/UUID invalide, mauvaise semaine, mauvaise clé, autre séance/statut, plusieurs lignes.
2. `tests/e2e/offline-replay-unconfirmed.spec.ts` : insertion d'une mutation synthétique sur le navigateur de test ; interception de `create_planned_session` avec réponse **200 / null**, puis vérification qu'aucune copie ne disparaît, du code `rpc_unconfirmed`, du compteur de tentative et de l'absence de bouton « Réessayer ».
3. `apps/web/src/offline/error-codes.test.ts` vérifie automatiquement la préservation des codes stables autorisés ; couvrir en particulier `rpc_unconfirmed`.
4. Rejouer les cas de réponse perdue, retry idempotent valide, conflit 40001, mauvaise version `expectedUpdatedAt`, interruption par déconnexion, claim expiré, et synchronisation dans deux onglets.
5. Tester explicitement la forme retournée par chaque RPC sur le schéma SQL réellement chargé et un compte de test, sans données personnelles réelles.
6. Contrôler que les données ne sont ni supprimées ni rejouées en boucle lorsque PostgREST renvoie `[]`, `null`, une liste de deux lignes ou un résultat appartenant à une autre requête.

## Limites et décisions inchangées

- Les mutations sont conservées dans le délai existant de **7 jours**. Cette correction n'instaure pas une rétention infinie des opérations dont la confirmation manque ; informer et permettre un export reste indispensable.
- Si le serveur a réellement écrit mais que la réponse s'est altérée, **la copie locale est conservée volontairement**. La personne doit d'abord vérifier l'état serveur avant de retirer cette copie. Les UUID de requête sont conservés pour une éventuelle analyse technique.
- Ce contrôle **ne remplace pas** l'idempotence de la base de données, la RLS ni le suivi des transactions serveur.
- Ne pas modifier la DA maintenant : Codex contrôle les types, le moteur et les tests ; Claude simplifie ensuite les explications et interfaces, en justifiant toute critique de règle.
