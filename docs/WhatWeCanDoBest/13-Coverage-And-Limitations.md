# 13 · Couverture, limites et sources

## Matrice de couverture

| Axe                        | Analysé        | Méthode et ressources                                                             | Vérifié (exécuté)                              | Reste à vérifier                          | Confiance |
| -------------------------- | -------------- | --------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------- | --------- |
| Compréhension du projet    | Oui            | `CLAUDE.md`, mémoire projet, `docs/HANDOFF.md` (en-tête), inventaire des dossiers | Volumétrie (`wc`)                              | Lecture complète du HANDOFF et du CDC     | M         |
| Conformité CDC             | Reprise        | `revues/matrice-conformite-CDC-V2.md`, `couverture-tests-et-logs.md`              | Non                                            | Relecture après fusion des PR             | M         |
| Stratégie et fonctionnel   | Oui            | CDC, plan de combler                                                              | Non                                            | Tests d'usage                             | M         |
| UX et DA                   | Partiel        | Audits UX existants cités mais non relus à fond                                   | Non                                            | Parcours réels sur téléphone, DA visuelle | B         |
| Accessibilité              | Partiel        | Lighthouse (rapport déjà fait), config du lint                                    | Non                                            | Recette manuelle                          | B         |
| Architecture et code       | Oui            | Taille de fichiers, structure, grep ciblés                                        | Oui (script lexical sur 206 fonctions SQL)     | Revue par module                          | M         |
| Données                    | Oui            | Migrations, procédures, preuves du 18/12                                          | Non                                            | Montée de migrations sur données          | M         |
| Sécurité                   | Partiel        | En-têtes lus, `pnpm audit` exécuté, grep                                          | Oui (`pnpm audit`, `search_path`, `innerHTML`) | ASVS, RPC une à une, en-têtes réels       | M         |
| Confidentialité            | Oui            | AIPD, registre, notices                                                           | Non                                            | Validation juridique, DPA                 | M         |
| Performance                | Reprise        | `DEPLOIEMENT.md` §5                                                               | Non (non relancé)                              | Appareil modeste, 60 FPS                  | M         |
| Tests et CI                | Oui            | `ci.yml`, gate P0, PR #75                                                         | Non (E2E non lancés)                           | E2E                                       | M         |
| DevOps                     | Partiel        | `netlify*.toml`, runbooks                                                         | Non                                            | Déploiement de préproduction              | B         |
| Documentation              | Oui            | Comptage et lecture partielle                                                     | Oui (comptage)                                 | Essai de reprise                          | M         |
| Benchmark                  | **Non fait**   | Aucune source externe consultée                                                   | Non                                            | Voir WWCDB-026                            | B         |
| État de l'art              | Partiel        | Références du mémoire citées, non rouvertes                                       | Non                                            | Dates et liens à vérifier                 | B         |
| IA, SEO, i18n              | Oui (raisonné) | Constats de code et de politique                                                  | Non                                            | Vitrine en ligne                          | M         |
| Risques, maturité, backlog | Oui            | Synthèse de tout ce qui précède                                                   | n/a                                            | Révision après chaque lot                 | M         |

## Limites et angles morts

1. **Aucune exécution de l'application, aucun test navigateur, aucun appareil réel.** Les seules exécutions de cet audit : lecture du dépôt, `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm audit`, un script lexical SQL, des recherches `grep`.
2. **PR non fusionnées** (#57 à #76) : non lues en détail. Ce dossier s'appuie sur `dev` au 18/12 ; leurs effets sont signalés mais pas comptés.
3. **Benchmark externe non réalisé** : aucune recherche web. Les produits cités sont des pistes à vérifier.
4. **Exploitabilité des avis de dépendances** : jugée par lecture de l'avis, non testée.
5. **Documentation juridique** : lue, non validée ; ce dossier n'est pas un avis juridique.
6. **Skills d'audit** : la fiche principale `full-project-audit` a été lue ; ses dossiers `references/` ne sont pas disponibles dans le dossier du projet, donc la grille CHK-UX et le bloc G n'ont pas été appliqués ligne à ligne.
7. **Fils parallèles** (sécurité, UI, tests navigateur, déploiement, fusion) : leurs résultats arrivés après le 18/12 ne sont pas intégrés. Réconcilier avant publication des issues.
8. **Nombre de lignes et de fichiers** : calculés sur `*.ts` et `*.tsx` hors `node_modules`, sans les fichiers CSS ni SQL.

## Sources

Internes (dépôt, `dev` au 18/12/2026) : `CLAUDE.md`, `docs/HANDOFF.md`, `docs/audit/2026-12-18-gate-p0-etat.md`, `docs/audit/2026-12-18-couverture-tests-et-logs.md`, `docs/legal/aipd.md`, `docs/legal/registre-traitements.md`, `docs/operations/*`, `docs/memoire/PROTOCOLE-4-SEMAINES.md`, `docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`, `.github/workflows/ci.yml`, `netlify.toml`, issues #3 à #76. Dossier de projet : `revues/matrice-conformite-CDC-V2.md`, `revues/plan-combler-app-reelle.md`.

Externes citées par nom, **liens et dates à vérifier au moment de l'usage dans le mémoire** (je ne les ai pas rouvertes pendant cet audit) : WCAG 2.2 (W3C) ; RGAA 4.1 ; OWASP ASVS et Top 10 ; RGPD art. 9, 25, 30, 35 ; guides CNIL (AIPD, registre) ; RGESN ; Nielsen Norman Group (divulgation progressive, heuristiques) ; loi de Hick, loi de Fitts ; Apple Human Interface Guidelines ; Lewis, Utesch et Maher (2013), UMUX-Lite ; avis GitHub GHSA-2rq8-3rm6-2w8f et GHSA-qhgm-jj2j-75wj (react-router).
