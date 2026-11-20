# MYRTE — Confirmation exacte des écritures Web avant nettoyage des brouillons

**16 octobre 2026 — écrit sur `dev`, non exécuté.** Aucune migration SQL, modification DA ou promotion vers `main`.

## Problème identifié

La file de synchronisation hors ligne utilisait déjà `isConfirmedOfflineReplay` afin de ne déclarer une opération comme enregistrée que si son **compte**, sa **clé d'idempotence** et son **type/sujet** correspondaient réellement à la tentative envoyée. Trois formulaires Web en ligne acceptaient toutefois le résultat d'un RPC dès qu'il contenait un `id` au format UUID valide (via `confirmedRpcRow`). Une réponse HTTP réussie, vide/incomplète ou relative à une autre tentative ne doit jamais faire effacer le brouillon d'origine.

## Modifications

- `WeekPage.tsx` : une création planifiée doit désormais correspondre à `clientRequestId`, `origin = planned` et au `user_id` de la session avant `finishDraft`.
- `SpontaneousSessionPage.tsx` : pour une création spontanée, contrôles `clientRequestId`, `origin = spontaneous`, `user_id` et UUID de séance avant effacement et navigation.
- `WeeklyReviewsPage.tsx` : pour le bilan de la semaine, `week_start`, `last_client_request_id`, `user_id` et UUID valide sont exigés avant `finishDraft`.
- Ces écrans réutilisent le helper pur existant `isConfirmedOfflineReplay`, **sans dupliquer** les règles métier entre flux direct et replay de la file. En cas de non-correspondance, la tentative devient **incertaine** et le formulaire propose la récupération déjà existante en lecture seule ; aucun second RPC automatique, aucune suppression de copie.
- Les fonctionnalités de **recherche de reçu** (`findOwnSessionReceipt` / `findOwnWeeklyReviewReceipt`) sont inchangées. Elles ont des filtres explicites d'identité, de clé d'origine et des validations Auth avant/après : la réponse vide reste inconclusive.

## Couverture écrite (non exécutée)

- `apps/web/src/offline/direct-rpc-confirmation.test.ts` : ID valable seul refusé ; mauvais utilisateur, origine, semaine ou identifiant de requête refusés ; correspondances exactes acceptées.
- `tests/e2e/spontaneous-rpc-receipt-identity.spec.ts` : intercepte **la vraie RPC idempotente** avec HTTP 200 contenant un UUID valide mais sans lien avec la tentative : l'UI conserve le brouillon, propose la vérification serveur, ne navigue pas vers une fausse séance et n'émet pas de deuxième création.
- Rejouer les tests existants `replay-confirmation.test.ts`, `rpc-confirmation.test.ts` (si présent), les E2E de création planifiée, spontanée et bilan. Ajouter E2E HTTP 200 `id` correspondant mais `client_request_id` différent, `user_id` différent, `origin` incorrect, `last_client_request_id` de bilan incorrect, ainsi que succès réel après vérification.
- Codex doit vérifier **sur les fonctions SQL réelles et les réponses Supabase** que les champs `user_id`, `origin`, `client_request_id` et `last_client_request_id` sont bien retournés, avec le bon type. Si une projection légitime manque, corriger le contrat de retour côté RPC/DB sans abaisser la validation. Tester RLS, Auth changée durant la réponse, et non-régressions de navigation.
- Valider `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm unit`, `pnpm build`, E2E et pgTAP dans l'environnement synthétique. Aucun test n'a été déclaré vert ici.

## Comportement attendu

Une écriture n'est pas « confirmée » par un succès transport ; elle l'est seulement par un reçu qui prouve **la tentative exacte**. Un résultat insuffisant doit laisser le brouillon protégé et orienter vers une vérification sans renvoi. Cette règle reste indépendante de la DA finale, que Claude peut challenger dans ses formulations sans supprimer le contrôle de reçu.
