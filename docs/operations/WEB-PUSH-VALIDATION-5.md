# Issue #5 : preuves Web Push (état au 18 décembre 2026)

Statut : **non clôturable sans exécution réelle** (navigateur, Edge Function, clés VAPID de test). Ce tableau sépare ce qui est prouvé dans le dépôt de ce qui reste à exécuter.

| Scénario                                          | Preuve disponible                                       | Reste à faire                             |
| ------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------- |
| Aucune clé VAPID privée dans le frontend          | `static-audit`, seule `VITE_VAPID_PUBLIC_KEY` côté web  | Aucun                                     |
| Claim atomique des jobs                           | pgTAP 0016, 0025, 0026                                  | Aucun                                     |
| Reprise des jobs bloqués                          | pgTAP 0026                                              | Aucun                                     |
| Catégorie désactivée : job non envoyé             | pgTAP 0024, 0025 (`notification_job_still_deliverable`) | Test de bout en bout                      |
| Heures calmes côté serveur                        | pgTAP 0024, 0080                                        | Test de bout en bout avec horloge simulée |
| Déplacement d'une séance : ancien rappel remplacé | pgTAP 0020                                              | Aucun                                     |
| 404 ou 410 : abonnement révoqué                   | Code du worker (`index.ts`)                             | **Exécution contre un endpoint factice**  |
| Payload générique (catégorie + URL seulement)     | Code du worker                                          | Capture réelle d'une notification         |
| Permission accordée, refusée, bloquée             | `push.test.ts` (codec et erreurs)                       | **Essai navigateur**                      |
| Abonnement et désabonnement via RPC               | pgTAP 0071, 0077, 0079                                  | **Essai navigateur**                      |
| Local puis staging                                | Runbook `NOTIFICATION-WORKER.md`                        | **Exécuter avec clés VAPID de test**      |

## Procédure d'exécution (à lancer sur un poste avec Supabase local ou staging)

1. `supabase start`, puis `pnpm notifications:serve` avec des clés VAPID de test générées pour l'occasion.
2. Dans Chrome, activer les notifications depuis Réglages, vérifier la ligne dans `push_subscriptions`.
3. Créer un job dû, appeler le worker en POST avec `x-myrte-worker-secret`, vérifier la notification et son texte générique.
4. Remplacer l'endpoint de l'abonnement par une URL répondant 410, relancer, vérifier `revoked_at`.
5. Activer des heures calmes couvrant l'heure courante, relancer, vérifier qu'aucun envoi n'a lieu.
6. Consigner les résultats ici (date, version, capture) avant de fermer l'issue.
