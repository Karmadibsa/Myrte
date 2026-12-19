# Définitions de l'étude, version 1 (projet à valider)

> **Statut : projet du 19/12/2026 (WWCDB-012), à relire par Axel puis par le directeur de mémoire, puis à dater et figer avant `J0`.** Ce document ne remplace pas le protocole : il fixe **quelle version de chaque définition** s'applique, et où elle est codée. Toute modification après le début de la collecte crée une version `v2` avec la raison et l'effet attendu sur les résultats.

## 1. Où vit chaque définition

| Définition                                                                    | Texte de référence                                                                                                                            | Code                                                                                                             | Version       |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------- |
| Hypothèse H1 et classement exclusif à J28 en 4 catégories                     | `PROTOCOLE-4-SEMAINES.md` §1, Livrable 2 Annexe E.2                                                                                           | `admin_h1_classification()` (migration 0107, aligné J1 par 0122)                                                 | v1            |
| « Imprévu tracé » et « ajustement tracé » (version large)                     | Décision d'Axel du 18/12/2026 : imprévu = séance annulée ou adaptée, plan B, raison saisie ou report ; ajustement = adaptée, plan B ou report | Idem                                                                                                             | v1 (large)    |
| H2 par mécanisme social                                                       | `PROTOCOLE-4-SEMAINES.md` §1                                                                                                                  | `admin_h2_*` (migration 0108) ; sorties locales, défis et défi coopératif sans trace (`trace_available = false`) | v1, partielle |
| A_initial, A_actif                                                            | CDC V2 §7.1 et §7.2 (KPI 1)                                                                                                                   | `admin_contract_adherence()` (migration 0120), contrats hebdomadaires figés (0110)                               | v1            |
| M_adapt, D_adapt                                                              | CDC V2 §7.1                                                                                                                                   | `apps/web/src/trends/*` (à vérifier)                                                                             | v1            |
| J1 = premier lundi de suivi ; J14 et J28 comptés depuis ce lundi              | Décision d'Axel du 19/12/2026                                                                                                                 | Migrations 0121 et 0122                                                                                          | v1            |
| Conditions du jour : liste unique du Livrable 2                               | Décision d'Axel du 19/12/2026                                                                                                                 | Migration 0121                                                                                                   | v1            |
| Question E1 (pause) : option « saisie trop longue » ajoutée                   | Décision d'Axel du 19/12/2026                                                                                                                 | Questionnaires (migration 0104 et suivantes)                                                                     | v1            |
| Non-consentants à l'étude : pas de J0, accès à l'app, exclus des statistiques | Décision d'Axel du 18/12/2026                                                                                                                 | `study_opt_in`, `research_data_allowed`                                                                          | v1            |
| Exclusion du créateur des moyennes                                            | `PROTOCOLE-4-SEMAINES.md` §2                                                                                                                  | À vérifier côté admin                                                                                            | v1            |

## 2. Journal des changements depuis le Livrable 2

| Date       | Changement                                             | Raison                                                                     | Effet attendu sur l'analyse                                                      |
| ---------- | ------------------------------------------------------ | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 18/12/2026 | H1 passe en version « large »                          | Décision d'Axel                                                            | Plus de participants classés « imprévu rencontré » ; à signaler dans les limites |
| 19/12/2026 | J1 au premier lundi de suivi                           | Aligner les semaines de tous les participants (le Livrable 2 le prévoyait) | J14 et J28 identiques pour tous, sans décalage de 0 à 6 jours                    |
| 19/12/2026 | Liste unique des conditions du jour, option E1 ajoutée | Cohérence entre Livrable 2, questionnaire et base                          | Détection fiable d'un imprévu pour H1                                            |

## 3. À faire avant de figer

- [ ] Relire chaque ligne avec le directeur de mémoire et noter les écarts avec le Livrable 2 déposé.
- [ ] Ajouter la formule exacte de chaque KPI (A_initial, A_actif, M_adapt, D_adapt) en copiant le texte du CDC, pas une paraphrase.
- [ ] Créer un jeu de données fictif de référence (une dizaine de personnes), recalculer H1 et A_actif **à la main**, et ajouter un test qui échoue si le résultat codé change.
- [ ] Dater et signer la v1 dans le journal des décisions de `docs/WhatWeCanDoBest/14-Continuous-Improvement.md`.
- [ ] Rappeler dans les limites du mémoire : échantillon de 7 à 15 personnes proches du créateur, biais de sélection et de désirabilité sociale, H1 « large ».
