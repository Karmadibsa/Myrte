# 01 · Compréhension du projet et état actuel

## Raison d'être et problème

Aider des adultes qui reprennent une activité physique à tenir leur rythme malgré les imprévus (météo, travail, fatigue, gêne) grâce à un plan de secours, et observer pendant 4 semaines si cela change la régularité (étude H1) et comment les gens s'adaptent (H2). Source : `CLAUDE.md`, `docs/memoire/PROTOCOLE-4-SEMAINES.md` [Lu dans la doc].

Particularité : le produit est aussi un **instrument de recherche** (mémoire MBA2). Il doit donc être jugé à la fois comme appli et comme protocole de mesure.

## Utilisateurs et contraintes

- Cible : proches d'Axel et collègues, 7 à 10 participants visés, plafond 15 (AIPD §1). Usage mobile d'abord.
- Contraintes non négociables : budget 0 € ou presque (Netlify, Supabase, Resend), RGPD, échéance du 10 février 2027, tout le CDC V2 livré (décision d'Axel), déploiement Netlify seulement sur feu vert explicite.
- Hypothèses non vérifiées : que les testeurs préfèrent 5 onglets à 16 entrées (supposé par le CDC, pas mesuré) ; que le plan de secours augmente la régularité (c'est précisément ce que l'étude teste).

## Inventaire (exécuté ou lu le 18/12)

| Élément       | Constat                                                                                                       | Preuve                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Monorepo pnpm | `apps/web`, `apps/admin`, `apps/prototype`, `packages/{config,database,domain,test-utils,ui}`, `supabase/`    | Lu dans le code                         |
| Volumétrie TS | web 205 fichiers (29 536 lignes), admin 45 (3 470), prototype 60 (20 251), ui 10 (2 833), database 22 (4 325) | Exécuté (`wc`)                          |
| Base          | 102 migrations sur dev (105 avec PR #57), 105 fichiers pgTAP                                                  | Lu dans le code                         |
| Tests         | 850 tests pgTAP, 448 unitaires verts ; E2E Playwright non exécutés                                            | `docs/audit/2026-12-18-gate-p0-etat.md` |
| CI            | un seul workflow : audit statique, qualité (format, lint, types, unitaires, build), base (pgTAP)              | Lu dans le code                         |
| Déploiement   | 3 fichiers `netlify*.toml`, rien en ligne sans feu vert                                                       | Lu dans le code                         |
| Dépendances   | versions exactes figées, Node 24.21.0, pnpm 12.9.1                                                            | Lu dans le code                         |

## Réel, partiel, maquette, absent

Reprise de la matrice `revues/matrice-conformite-CDC-V2.md` (18/12, base PR #58), recoupée avec `docs/audit/2026-12-18-couverture-tests-et-logs.md` :

| Domaine                                                                | Réel (web + base)                              | Maquette seulement | Absent partout                                             |
| ---------------------------------------------------------------------- | ---------------------------------------------- | ------------------ | ---------------------------------------------------------- |
| Plan de secours, Semaine-Type, hors-ligne, amis, notifications, export | Oui                                            | Oui                |                                                            |
| Objectifs V2, questionnaires J0 à J42+                                 | PR #57 (non fusionnée au moment de la matrice) | Oui                |                                                            |
| Statuts Fait +, Repos choisi, Décalé                                   | PR #67                                         | Oui                |                                                            |
| 5 onglets                                                              | PR #74 en cours                                | Oui                |                                                            |
| Posts, commentaires, photos                                            |                                                | Oui                | Aucune table                                               |
| Six formats de défis, sorties locales                                  |                                                | Oui                | Aucune table                                               |
| Poids privés                                                           |                                                | Oui                | Décision prise de les garder, consentement art. 9 à écrire |
| Admin : entonnoir, H1 large, H2                                        | PR #63                                         | Oui                |                                                            |
| E-mails transactionnels                                                | PR #68                                         |                    |                                                            |
| Liste d'attente                                                        | PR #73 (migration 0117)                        | Oui                |                                                            |

Les statuts « PR » sont à jour au moment de l'audit mais **ne sont pas de l'implémenté sur `dev`** : ne pas les compter avant fusion et recette.

## Zones d'incertitude

Fuseaux horaires et changement d'heure (semaine qui commence le lundi 00h : en quelle zone ?), taille réelle du panel, région d'hébergement Supabase non confirmée (AIPD), comportement réel sur téléphones, en-têtes HTTP en production. Tout cela est **Non vérifié**, voir [13-Coverage-And-Limitations.md](13-Coverage-And-Limitations.md).
