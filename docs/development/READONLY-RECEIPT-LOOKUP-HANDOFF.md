# MYRTE — Confirmation positive d'un RPC incertain (lecture seule)

**16 octobre 2026 — `dev`, code écrit mais non testé.**

Les tables `sessions` et `weekly_reviews` conservent déjà les clés d'idempotence : `sessions.client_request_id`, `weekly_reviews.last_client_request_id`. Aucune nouvelle migration ni fonction `security definer` n'est requise.

`findOwnSessionReceipt(client, userId, requestId, origin)` lit uniquement `id,user_id,origin,client_request_id`, avec filtres explicites propriétaire, origine et UUID d'origine ; `findOwnWeeklyReviewReceipt(client, userId, requestId, weekStart)` lit uniquement `id,user_id,week_start,last_client_request_id`. Les deux vérifient la session Supabase **avant et après** la requête. Elles s'appuient aussi sur les politiques RLS existantes ; Codex doit confirmer les `GRANT SELECT` et les politiques du schéma final.

**Règle fondamentale :** un résultat positif strictement identifié est un indice fort que le serveur a enregistré la requête. Une réponse vide, une panne réseau, une requête refusée ou une mise à jour ultérieure du même bilan restent des états **inconclusifs**. Ils ne doivent jamais effacer le brouillon, lever un verrou ni réémettre automatiquement la mutation.

Codex : auditer la typage Supabase et les projections en base, tester les deux comptes, la concurrence, les réponses vides, les refus RLS et les requêtes de session à origine incorrecte. Aucune écriture métier n'est exécutée par ces fonctions.


## Complément — confirmation UI stricte du reçu (16 octobre 2026)

Les sélecteurs en lecture seule contiennent désormais `user_id` dans leur **projection**, en plus du filtre `.eq('user_id', userId)` et des vérifications d'Auth avant/après lecture. Ce champ permet au navigateur de **revalider** le propriétaire de la ligne retournée au lieu de se contenter d'un UUID valide.

- Nouveau module pur `apps/web/src/lib/read-only-receipt.ts` : `confirmedOwnSessionReceipt` refuse compte, requête, origine ou identifiant invalide ; `confirmedOwnWeeklyReviewReceipt` refuse compte, requête ou semaine différents. Une ligne manquante ou douteuse est `null` et **ne provoque pas de purge**.
- `WeekPage.tsx`, `SpontaneousSessionPage.tsx`, `WeeklyReviewsPage.tsx` appellent ces validateurs **avant** de terminer ou supprimer un brouillon potentiellement envoyé, ou de naviguer vers une séance.
- Tests écrits non exécutés : `apps/web/src/lib/read-only-receipt.test.ts`, `packages/database/src/receipt-lookups.test.ts` (projections), `tests/e2e/spontaneous-readonly-receipt.spec.ts` (aucun reçu → mauvais compte → bon reçu, avec une seule écriture RPC initiale).
- **Codex** : exécuter Vitest, TypeScript et Playwright, vérifier la projection du vrai schéma RLS et les sélecteurs d'authentification, y compris la requête dont la réponse arrive après un changement de compte. Ne pas déclarer « confirmé » pour les réponses vides, non concordantes, l'accès refusé ou un timeout.

Le reçu positif prouve seulement la présence actuelle d'une même tentative ; un reçu négatif ne prouve **pas** une absence d'enregistrement ni un droit de rejouer l'opération.
