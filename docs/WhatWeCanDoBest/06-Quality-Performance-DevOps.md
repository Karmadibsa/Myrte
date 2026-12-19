# 06 · Tests, performance, éco-conception, DevOps, résilience, observabilité

## Tests

| Niveau                         | État                                                                                                            | Preuve                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Base (pgTAP)                   | 850 tests, 102 fichiers, PASS                                                                                   | Exécuté (gate P0, 18/12)       |
| Unitaires                      | 448 PASS                                                                                                        | Idem                           |
| E2E web et admin (Playwright)  | **Non exécutés** ; la PR #75 répare des tests cassés sur dev (hors ligne, brouillons multi-onglets, onboarding) | Gate P0, PR #75                |
| Accessibilité automatisée      | `axe` installé, parcours non listés                                                                             | Lu dans le code                |
| Tests visuels                  | Aucun                                                                                                           | Constat                        |
| Tests de migration sur données | Aucun (seulement reset complet)                                                                                 | Constat                        |
| Tests de restauration          | Partiels                                                                                                        | `RESTORE-PREUVE-2026-12-18.md` |
| Appareils réels                | Aucun                                                                                                           | Non fait                       |

**Lecture** : très bonne couverture de la base et des règles métier, couverture navigateur fragile (des E2E sont cassés sur dev, c'est la preuve que la CI ne les exécute pas). La couverture de code en pourcentage n'est pas mesurée et n'a pas à l'être : ce qui compte, ce sont les parcours critiques (valider une séance, plan de secours, retrait de l'étude, hors-ligne puis resynchronisation).

**Critères d'acceptation mesurables proposés** (WWCDB-005) :

- Les E2E des 5 parcours critiques passent en CI à chaque PR vers `dev` (ou au minimum chaque nuit).
- Aucun nouvel avis `pnpm audit` de niveau high en production.
- Budget : bundle initial web inférieur à 150 Ko gzippé (CDC §11.5), Lighthouse performance au moins 90 sur 2 pages clés.

## Performance et éco-conception

- Lighthouse : performance 92 à 100, accessibilité 100, bonnes pratiques 100 ; EcoIndex A (85 à 94) sur 3 écrans d'entrée. [Exécuté, rapport déjà dans `DEPLOIEMENT.md`.]
- Aucune mesure sur appareil modeste ni connexion lente, aucune mesure d'animation (60 FPS) : **non faites**.
- Le **budget n'est pas dans la CI** : une régression de poids ou de LCP passera inaperçue jusqu'à la prochaine mesure manuelle.
- Écoconception (RGESN) : pas de traceur, pas d'autoplay, pas d'IA ; photos futures en WebP ≤ 100 Ko avec pagination par 15 : bons principes, **à tenir** quand le social arrivera. Durée de conservation des données à confirmer dans le registre.

## CI/CD et déploiement

| Point          | Constat                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Pipeline       | 1 workflow (`ci.yml`) : audit statique, format, lint, types, unitaires, build, pgTAP                                                  |
| Manques        | E2E, Lighthouse, audit de dépendances, scan de secrets, test de migration, génération de types vérifiée                               |
| Environnements | Local, `dev`, `main`. Production Supabase et domaine `myrte-app.axel-momper.fr` pas encore provisionnés (AIPD)                        |
| Rollback       | Netlify permet de republier un déploiement précédent ; la base n'a pas de retour arrière documenté pour les migrations V2 (WWCDB-019) |
| Secrets        | Non lus dans le dépôt ; pas de scan automatique (WWCDB-004)                                                                           |
| Coûts          | 0 € annoncé ; Resend et région Supabase à confirmer                                                                                   |

Le flux Git (branches courtes depuis `dev`, PR, jamais de push sur `main`) est clair et appliqué. Un risque d'organisation vient du fait que plusieurs fils d'IA poussent en parallèle : le registre des numéros de migration et la prévenance du coordinateur avant de pousser sont de bons garde-fous à conserver.

## Fiabilité et résilience

Points forts : file de rejeu, idempotence (`client_request_id`), expiration des brouillons, purge à la déconnexion. Points à fermer : stratégie de conflit hors ligne (#7), push web de bout en bout (#5, jamais validé), indisponibilité de Resend ou Supabase (message utilisateur et reprise), pannes en mode dégradé de la liste d'attente (secours Netlify déjà prévu, bon réflexe). Point unique de défaillance : un seul projet Supabase et un seul mainteneur.

## Observabilité

- Aucun rapport d'erreur, aucune alerte, aucune sonde de disponibilité. Journaux = ceux de la plateforme.
- Pas d'identifiant de corrélation de bout en bout (seul `client_request_id` existe).
- **Proportion** : pour 7 à 15 testeurs, une sonde de disponibilité gratuite sur la page d'accueil, la relecture hebdomadaire des journaux Supabase (sans e-mails ni jetons) et la remontée « Bug ou idée ? » suffisent. Ne pas installer de télémétrie utilisateur (WWCDB-010).
