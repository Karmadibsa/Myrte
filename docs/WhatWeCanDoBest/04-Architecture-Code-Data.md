# 04 · Architecture, code, données

## Architecture

**Constat** : monorepo pnpm, trois applis qui partagent `packages/ui` (design system), `packages/database` (types générés, scripts), `packages/domain` (règles métier). Supabase (Postgres, Auth, RLS, Edge Function `send-notifications`). Hors-ligne par Dexie et file de rejeu. [Lu dans le code]

**Jugement** : l'architecture est proportionnée. Pas de microservices, pas de couche d'abstraction inutile détectée. Le choix « toute la sécurité dans la base (RLS + RPC) » est le bon pour 15 utilisateurs et un seul mainteneur : il réduit la surface de code serveur à presque zéro.

Points de vigilance :

- **`apps/prototype` duplique de la logique métier** (`challenge-scoring.ts`, `sankey-model.ts`, store de 2 154 lignes). Le plan prévoit de porter les moteurs de score vers `packages/domain` avec leurs tests. À faire **avant** de brancher le social réel, sinon deux vérités divergent (WWCDB-017).
- **Dépendance forte à Supabase** (Auth, RLS, Edge Functions). La portabilité du schéma est bonne (SQL standard, 102 migrations), mais Auth et les fonctions ne le sont pas. Acceptable pour une étude de 4 mois ; à noter dans le plan de fin (#72).
- **Prototype et app partagent `@myrte/ui`** : bon choix, il évite de recréer les composants. À garder.

## Qualité du code

| Indicateur                                  | Valeur                                                                                                                      | Lecture                                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Plus gros fichiers applicatifs              | `SessionPage` 1 375 lignes, `WeekPage` 1 308, `SessionEditPage` 1 227, `WeeklyReviewsPage` 1 147 (hors types générés 2 910) | Candidats au découpage **quand on les touche** ; pas de refonte esthétique (WWCDB-018, P3) |
| `TODO` ou `FIXME` dans `apps` et `packages` | 0                                                                                                                           | Bon signe, ou dette cachée ailleurs (doc)                                                  |
| Lint                                        | 0 erreur, 24 avertissements anciens                                                                                         | À purger en continu                                                                        |
| Erreurs brutes dans l'UI                    | Bloquées par `static-audit.mjs`                                                                                             | Bon garde-fou lexical                                                                      |
| Versions                                    | Exactes, figées, Node et pnpm fixés                                                                                         | Reproductible                                                                              |

**Reprise sans IA** (critère HUMAN-01) : le dépôt est riche en documentation mais **difficile à parcourir** (voir [07-Docs-Adoption-Sustainability.md](07-Docs-Adoption-Sustainability.md)). Un essai réel d'une personne extérieure n'a pas été fait : Non fait.

## Données

| Sujet                      | Constat                                                                                                                | Preuve                                    |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Intégrité                  | Contraintes et RLS testées (850 tests pgTAP)                                                                           | Exécuté                                   |
| Migrations                 | Séquentielles `0001` à `0102` sur dev ; numéros attribués par le coordinateur pour éviter les collisions (0103 à 0117) | Mémoire projet                            |
| Risque de migration        | `0002` (lignes 150-154) porte les valeurs de `session_result_status` que PR #67 étend                                  | Plan de combler                           |
| Sauvegarde et restauration | Procédure et preuve du 18/12 (synthétique) ; pgTAP sur base restaurée et retour arrière **à faire**                    | `RESTORE-PREUVE-2026-12-18.md`, issue #18 |
| Export                     | JSON intégré (« Mes données »), pseudonymisation `P01..` pour la recherche                                             | Lu dans le code                           |
| Suppression                | Choix à l'arrêt de l'étude (supprimer ou garder anonymisé), suppression de compte (PR #66)                             | PR ouverte                                |
| Local-first                | Hors-ligne avec file de rejeu et expiration 7 jours                                                                    | Lu dans le code                           |
| Conflits hors ligne        | Stratégie finale à arrêter (issue #7)                                                                                  | Issue ouverte                             |
| Portabilité                | Pas d'export CSV, pas d'import                                                                                         | Écart mineur (WWCDB-023)                  |

**Risque spécifique** : `0104` fait 717 lignes et `0105` 661. Ce sont de grosses migrations V2 à relire attentivement avant fusion, avec un test de montée depuis `main` (WWCDB-019 : « rejeu des migrations depuis un dump de `main` » dans la CI pour voir qu'une migration ne casse pas des données existantes).

## Recommandations liées

WWCDB-017 (unifier les moteurs métier), WWCDB-018 (découpage au fil de l'eau), WWCDB-019 (test de migration sur données), WWCDB-023 (export CSV facultatif). Détail dans [11-Improvement-Backlog.md](11-Improvement-Backlog.md).
