# Myrte Admin — fiabilité des vues recherche et réponses RPC

**16 octobre 2026 — développement poussé sur `dev`, tests écrits mais non exécutés.** `main` inchangée ; aucune modification de DA, Supabase ou déploiement.

## Risques identifiés

Les écrans `ParticipantsPage`, `H2Page`, `StudyAdminPage` et `OverviewPage` lançaient chacun leur RPC au montage avec `useEffect([])`. Leurs `setState` n'étaient ni associés à un compte/session précis, ni annulés au changement de session, et n'offraient pas tous une reprise explicite. Plusieurs écrans convertissaient un `data: null` reçu avec HTTP 200 en `[]`, annonçant une liste vide non confirmée. Sur la vue d'ensemble, une seconde lecture indépendante des rôles pouvait diverger du garde AdminAal2Gate.

## Travaux réellement livrés

- `apps/admin/src/auth/admin-read-state.ts` : `AdminReadState<T>` contenant `userId`, référence de session opaque, phase `loading/ready/error`, données et erreur. `visibleAdminRead` est invoqué **au rendu** : aucun résultat d'une autre session ne peut apparaître pendant le délai avant nettoyage des effets React. Une erreur ne transmet jamais les données antérieures.
- `apps/admin/src/auth/useAdminRead.ts` : hook partagé de **lectures seules**. Vérifie le couple compte/JWT via `supabase.auth.getSession()` avant ET après le RPC, annule les résultats d'une ancienne requête au démontage, échoue de manière conservatrice en cas de désaccord, fournit une action `retry` qui déclenche une nouvelle lecture. Le parent AdminAal2Gate continue d'exiger AAL2 et un rôle, et les RPC/RLS serveur sont l'autorité ultime.
- `apps/admin/src/auth/admin-read-payload.ts` : `requireAdminRows` rejette `null`, objets et valeurs non-array ; `requireAdminSummary` attend zéro ou une ligne (jamais plusieurs lignes ambiguës). Une réponse de transport 200 n'est **pas** assimilée à une absence de données.
- `ParticipantsPage`, `H2Page`, `StudyAdminPage` : adoption du hook et du validateur ; états chargement/erreur/absence confirmée séparés, avec bouton **Réessayer** seulement sur erreur. Les résultats sont liés à la session d'origine ; aucun tableau ne s'affiche durant une erreur.
- `OverviewPage` : réutilise les rôles AAL2 déjà vérifiés par `useAdminRoles()` au lieu d'effectuer une seconde requête `getMyAdminRoles` concurrente. Charge les résumés autorisés comme un ensemble logique ; si l'un échoue, n'affiche pas une synthèse partiellement fiable. Les résumés sont validés comme zéro/une ligne.
- `H1Page`, `ParticipantPage`, `TechnicalPage` : validation stricte des résultats RPC sur les parcours précédemment durcis. `ParticipantPage` exige **également** que le code participant reçu soit identique à celui de la route, via `requireMatchingParticipantSummary`. `TechnicalPage` refuse toute santé « complète » si un des tableaux attendus est absent.

## Preuves statiques consultées

`supabase/migrations/0009_admin_read_models.sql` déclare `admin_cohort_overview`, `admin_h2_metrics`, `admin_study_status` et `admin_technical_summary` avec `RETURNS TABLE`. Les RPC correspondants sont donc consommés comme tableaux côté JS. La migration `0036_admin_participant_visibility.sql` contient aussi une projection `RETURNS TABLE`. Le fonctionnement contre la base déployée **reste à confirmer** par Codex.

## Tests rédigés (pas exécutés)

- `apps/admin/src/auth/admin-read-state.test.ts` — même session, changement de compte ou de session, erreur, vide confirmé ;
- `apps/admin/src/auth/admin-read-payload.test.ts` — tableaux valides, payload null/malformé, singleton ambigu ;
- `apps/admin/src/pages/admin-participant-lookup.test.ts` — mauvaise identité serveur, code manquant, plusieurs lignes ;
- À relancer : `admin-request-scope.test.ts`, `admin-gate-state.test.ts`, `admin-week-result.test.ts` et toutes suites de non-régression.

## Recette obligatoire pour Codex

1. Exécuter `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm unit`, `pnpm build` et les E2E admin avec des **comptes synthétiques AAL2**. Ne pas déduire le succès des fichiers de tests non exécutés.
2. Injecter sur chaque RPC de liste (participants, H2, étude) une erreur réseau/403, une réponse 200 avec `null`, puis une vraie liste vide ; seuls les vrais `[]` peuvent afficher « Aucun ». Cliquer sur « Réessayer » et vérifier la relecture effective.
3. Bloquer le RPC de liste, remplacer le compte ou le jeton et libérer la réponse ; aucune information de l'ancienne session ne doit apparaître. Tester le retour des requêtes dans l'ordre inverse.
4. Simuler `/participants/A` puis `/participants/B`, mais répondre avec le code A à l'appel B : vérifier erreur neutre et aucune donnée A sous l'en-tête B. Faire aussi `data: null`, `data: [{...},{...}]` et `data: []`.
5. Vue d'ensemble : vérifier les rôles recherche/technique et les deux rôles, absence d'appel non autorisé, erreurs partielles, réponse d'une session devenue caduque, et différence AAL1/AAL2.
6. SQL : confirmer types, `GRANT`, RLS, filtres de recherche et que les vues ne divulguent aucune donnée interdite. Aucun changement du SQL n'est présumé ici.

## Suite Claude

Claude peut revoir les libellés, l'emplacement des actions de relance et la hiérarchie du suivi. Chaque suggestion qui modifie une règle doit être **justifiée**, sans supprimer l'association compte/session, la distinction erreur/vide confirmé ou le contrôle des droits.
