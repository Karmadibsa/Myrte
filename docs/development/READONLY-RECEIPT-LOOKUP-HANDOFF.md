# MYRTE — Confirmation positive d'un RPC incertain (lecture seule)

**16 octobre 2026 — `dev`, code écrit mais non testé.**

Les tables `sessions` et `weekly_reviews` conservent déjà les clés d'idempotence : `sessions.client_request_id`, `weekly_reviews.last_client_request_id`. Aucune nouvelle migration ni fonction `security definer` n'est requise.

`findOwnSessionReceipt(client, userId, requestId, origin)` lit uniquement `id,origin,client_request_id`, avec filtres explicites propriétaire, origine et UUID d'origine ; `findOwnWeeklyReviewReceipt(client, userId, requestId, weekStart)` lit uniquement `id,week_start,last_client_request_id`. Les deux vérifient la session Supabase **avant et après** la requête. Elles s'appuient aussi sur les politiques RLS existantes ; Codex doit confirmer les `GRANT SELECT` et les politiques du schéma final.

**Règle fondamentale :** un résultat positif strictement identifié est un indice fort que le serveur a enregistré la requête. Une réponse vide, une panne réseau, une requête refusée ou une mise à jour ultérieure du même bilan restent des états **inconclusifs**. Ils ne doivent jamais effacer le brouillon, lever un verrou ni réémettre automatiquement la mutation.

Codex : auditer la typage Supabase et les projections en base, tester les deux comptes, la concurrence, les réponses vides, les refus RLS et les requêtes de session à origine incorrecte. Aucune écriture métier n'est exécutée par ces fonctions.
