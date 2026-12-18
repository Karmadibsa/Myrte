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

| Date       | Décision                                                                   | Source | Conséquence                            |
| ---------- | -------------------------------------------------------------------------- | ------ | -------------------------------------- |
| 18/12/2026 | Maquette = finition de production ; testeurs d'abord, appli réelle ensuite | Axel   | Priorité du fil maquette               |
| 18/12/2026 | Garder poids et mensurations ; consentement art. 9 à faire                 | Axel   | WWCDB-001, D2                          |
| 18/12/2026 | Au retrait de l'étude, la personne choisit supprimer ou garder anonymisé   | Axel   | PR #66                                 |
| 18/12/2026 | Tout le CDC livré, cible 1er février, limite 10                            | Axel   | WWCDB-006                              |
| 18/12/2026 | H1 en version large                                                        | Axel   | WWCDB-012                              |
| 18/12/2026 | Pas de plafonds dans #12 ; modération dans `/moderation`                   | Axel   | WWCDB-007                              |
| 18/12/2026 | Non-consentants à l'étude : pas de J0, accès à l'app, exclus des stats     | Axel   | Documenter pour l'entonnoir            |
| 18/12/2026 | Netlify seulement sur feu vert d'Axel                                      | Axel   | Dépend de #70                          |
| 18/12/2026 | Garder les vrais prénoms du Cercle (prénoms seuls)                         | Axel   | Accord des proches avant mise en ligne |
| 18/12/2026 | Premier audit WhatWeCanDoBest, issues non publiées                         | Axel   | Ce dossier                             |
