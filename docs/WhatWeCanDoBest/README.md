# WhatWeCanDoBest : audit 360° de Myrte

Date de l'audit : 18 décembre 2026. Base lue : branche `dev` (migrations `0001` à `0102` fusionnées, PR #57 à #76 ouvertes ou en cours de fusion, non comptées sauf mention). Auteur : Claude, à la demande d'Axel. Aucune ligne de code applicatif n'a été modifiée : ce dossier est de la documentation.

## Comment lire ce dossier

Commencer par [00-Executive-Summary.md](00-Executive-Summary.md) (10 minutes, lisible sans connaissance technique). Le reste est organisé par thème, chaque fichier est autonome.

| Fichier                                                                  | Contenu                                                                              |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| [00-Executive-Summary.md](00-Executive-Summary.md)                       | Situation, forces à garder, 10 améliorations à plus fort impact, décisions à prendre |
| [01-Understanding-And-State.md](01-Understanding-And-State.md)           | Raison d'être, périmètre, ce qui est réel, partiel, maquette ou absent               |
| [02-Product-Strategy-And-Domain.md](02-Product-Strategy-And-Domain.md)   | Stratégie, fonctionnalités, simplification, validité scientifique de l'étude         |
| [03-UX-Design-Accessibility.md](03-UX-Design-Accessibility.md)           | UX, direction artistique, mouvement, accessibilité                                   |
| [04-Architecture-Code-Data.md](04-Architecture-Code-Data.md)             | Architecture, code, données, interopérabilité                                        |
| [05-Security-Privacy.md](05-Security-Privacy.md)                         | Sécurité, RGPD, éthique, licences                                                    |
| [06-Quality-Performance-DevOps.md](06-Quality-Performance-DevOps.md)     | Tests, performance, éco-conception, CI/CD, résilience, observabilité                 |
| [07-Docs-Adoption-Sustainability.md](07-Docs-Adoption-Sustainability.md) | Documentation, adoption, open source, IA, SEO, i18n                                  |
| [08-Benchmark-And-Innovation.md](08-Benchmark-And-Innovation.md)         | Benchmark (partiel, voir limites) et pistes prospectives                             |
| [09-Risk-Register.md](09-Risk-Register.md)                               | Registre des risques                                                                 |
| [10-Maturity-Matrix.md](10-Maturity-Matrix.md)                           | Grille de maturité 0 à 5, niveau actuel et cible                                     |
| [11-Improvement-Backlog.md](11-Improvement-Backlog.md)                   | Recommandations WWCDB-001 à 028, priorisées, au format imposé                        |
| [12-Roadmap-And-Issues-Plan.md](12-Roadmap-And-Issues-Plan.md)           | Feuille de route par horizon et plan d'issues (non publié)                           |
| [13-Coverage-And-Limitations.md](13-Coverage-And-Limitations.md)         | Matrice de couverture, limites, sources, ce qui n'a pas été vérifié                  |
| [14-Continuous-Improvement.md](14-Continuous-Improvement.md)             | Cadence de réévaluation, journal des décisions, historique des scores                |

## Légende commune

Niveaux de preuve : **Exécuté** (lancé le 18/12, résultat noté), **Lu dans le code** (fichier cité), **Lu dans la doc** (déclaré mais non vérifié), **Hypothèse** (à vérifier), **Non fait** (raison donnée).

Priorités : **P0** bloque l'ouverture aux testeurs ou expose des données ; **P1** importante ; **P2** amélioration significative ; **P3** secondaire ; **P4** exploration.

Échelle de maturité : 0 inexistant, 1 embryonnaire, 2 partiel, 3 satisfaisant, 4 excellent, 5 niveau de référence démontré.

## Règles suivies

Rien n'est publié ni supprimé sans validation d'Axel. Les issues proposées sont décrites dans `12-Roadmap-And-Issues-Plan.md` et ne sont pas créées. Les décisions déjà prises par Axel (garder poids et mensurations, tout le CDC livré, pas de plafonds anti-abus dans #12, Netlify après feu vert) ne sont pas rouvertes : l'audit ne les discute que pour en signaler les conséquences.
