# 14 · Amélioration continue et journal des décisions

## Cadence proposée (légère, proportionnée à un projet à un mainteneur)

| Fréquence                                                 | Quoi                                                                              | Qui                        |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------- |
| À chaque PR vers `main`                                   | Mettre à jour `docs/audit/…-gate-p0-etat.md` si le périmètre testé change         | Auteur de la PR            |
| Chaque semaine pendant l'étude                            | Relire les journaux Supabase sans PII, vérifier la sonde, trier « Bug ou idée ? » | Axel                       |
| Avant J0, avant l'ouverture publique, avant la soutenance | Relancer ce dossier : maturité, risques, couverture                               | Claude à la demande d'Axel |
| Chaque trimestre après le mémoire                         | Veille : dépendances, réglementation, concurrents                                 | Axel                       |

## Comment rejouer l'audit

1. Copier `10-Maturity-Matrix.md` dans une nouvelle ligne datée du tableau ci-dessous.
2. Relancer `pnpm audit`, `pnpm check`, la gate P0, et noter le résultat.
3. Pour chaque recommandation réalisée : comparer **état initial, état cible et résultat obtenu** dans `11-Improvement-Backlog.md` (colonne « Résultat » à ajouter). Une recommandation n'est « réussie » que si son critère d'acceptation est vérifié, pas quand le code est fusionné.
4. Mettre à jour [13-Coverage-And-Limitations.md](13-Coverage-And-Limitations.md).

## Historique des évaluations

| Date       | Score pondéré       | Notes                                                |
| ---------- | ------------------- | ---------------------------------------------------- |
| 18/12/2026 | 2,9 / 5 (cible 3,9) | Premier audit, sur `dev`, sans exécution applicative |

## Journal des décisions (reprises sans les rouvrir)

> Journal arrêté au 19/12/2026. La suite, avec les options et les justifications, est dans le [registre des décisions](../memoire/REGISTRE-DECISIONS.md).

| Date       | Décision                                                                                                                    | Source       | Conséquence                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------- |
| 18/12/2026 | Maquette = finition de production ; testeurs d'abord, appli réelle ensuite                                                  | Axel         | Priorité du fil maquette                      |
| 18/12/2026 | Garder poids ; consentement art. 9 à faire                                                                                  | Axel         | WWCDB-001, D2                                 |
| 18/12/2026 | Au retrait de l'étude, la personne choisit supprimer ou garder anonymisé                                                    | Axel         | PR #66                                        |
| 18/12/2026 | Tout le CDC livré, cible 1er février, limite 10                                                                             | Axel         | WWCDB-006                                     |
| 18/12/2026 | H1 en version large                                                                                                         | Axel         | WWCDB-012                                     |
| 18/12/2026 | Pas de plafonds dans #12 ; modération dans `/moderation`                                                                    | Axel         | WWCDB-007                                     |
| 18/12/2026 | Non-consentants à l'étude : pas de J0, accès à l'app, exclus des stats                                                      | Axel         | Documenter pour l'entonnoir                   |
| 18/12/2026 | Netlify seulement sur feu vert d'Axel                                                                                       | Axel         | Dépend de #70                                 |
| 18/12/2026 | Garder les vrais prénoms du Cercle (prénoms seuls)                                                                          | Axel         | Accord des proches avant mise en ligne        |
| 18/12/2026 | Premier audit WhatWeCanDoBest, issues non publiées                                                                          | Axel         | Ce dossier                                    |
| 18/12/2026 | Liste d'attente : déclarer (registre, notice) avant d'ouvrir                                                                | Axel (23:33) | `TR-09`, `notice-liste-attente.md`            |
| 18/12/2026 | Poids : corriger l'AIPD, consentement séparé ; question ouverte : retirer les mensurations ?                                | Axel (23:33) | AIPD corrigée ; tranché le 19/12 : poids seul |
| 18/12/2026 | Pas d'échelle de repli : tout sera livré                                                                                    | Axel (23:33) | WWCDB-006 écartée                             |
| 18/12/2026 | Le dépôt reste public, licence inchangée                                                                                    | Axel (23:33) | WWCDB-022 réduite                             |
| 18/12/2026 | Contact : `mail@axel-momper.fr`                                                                                             | Axel (23:33) | Remplacé partout, historique conservé         |
| 18/12/2026 | J14 et J28 comptés depuis le premier lundi de suivi                                                                         | Axel (23:33) | À coder par le fil CDC/questionnaires         |
| 18/12/2026 | Conditions du jour : liste du Livrable 2 partout, question à la validation de séance, option « saisie trop longue » dans E1 | Axel (23:33) | À coder par le fil CDC/questionnaires         |

## Mise à jour du 19/12/2026

- Issues créées après le « continue » d'Axel : #90 (WWCDB-001), #91 (003, 004, 005), #92 (012), #95 (014), #96 (015). L'issue sur l'échelle de repli n'a pas été créée (décision : tout sera livré).
- WWCDB-003 : sur `dev`, `pnpm audit --prod` ne trouve plus aucun avis (PR #61 fusionnée). Restent 9 avis dans les outils de build, dont 1 critique sous `vite-plugin-pwa` de l'admin.
- WWCDB-004 : audit de dépendances non bloquant et `.github/dependabot.yml` en place ; les réglages GitHub (alertes, secret scanning) restent à activer par Axel.
- WWCDB-001 : registre (`TR-09` liste d'attente, `TR-10` poids), AIPD et notice à jour ; la fonction de purge de la liste d'attente existe (migration 0118), son appel planifié reste à confirmer.
- WWCDB-012 : projet `docs/memoire/DEFINITIONS-ETUDE-v1.md` rédigé, à relire et figer.

### Corrections faites le 19/12/2026 (PR #97)

- #91 : `pnpm audit --prod` bloquant en CI, budget de bundle initial (`scripts/check-bundle-budget.mjs`, 124 Ko gz mesurés pour 150 Ko), workflow `e2e.yml` nocturne et manuel (**non exécuté** : à lancer une fois en manuel après fusion), surcharges `cross-spawn`, `terser`, `zod` (9 avis → 4 modérés, `glob` et `minimatch` de `workbox-build` exigent un saut majeur).
- Migration 0123 (poids seul, consentement séparé, retrait qui supprime les mesures) et 0124 (purge planifiée par `pg_cron`, avertissement si absent). Tests pgTAP 0123 et 0124 passés sur un Postgres 16 de bac à sable avec pgTAP ; la suite complète n'a pas pu être rejouée hors Supabase (CI).
- **Poids seul** (Axel, 19/12/2026) : mensurations retirées du CDC V2, du protocole, de la maquette, de la migration 0123 et du registre `TR-10`. Encadré pour le Livrable 3 et l'AIPD : `docs/legal/ajustements-minimisation-rgpd.md`.
