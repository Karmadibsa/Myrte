# Plan de fin de l'app (#72)

> Proposition à valider par Axel. Rien n'est codé ni déclenché. Les dates suivent le calendrier de l'étude : inclusions jusqu'au 29/03/2027, collecte jusqu'au 30/04/2027.

## Déroulé proposé

| Moment                     | Action                                                                                                                                                                              | Qui               |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 29/03/2027                 | Fermer l'inscription à l'étude depuis l'admin                                                                                                                                       | Axel              |
| 30/04/2027                 | Fin de la collecte. Dernier export pseudonymisé pour le mémoire                                                                                                                     | Axel              |
| Mai 2027                   | Remercier les participants et rappeler leurs droits. Quitter l'offre Pro de Supabase si elle a été prise                                                                            | Axel, puis un fil |
| À la décision d'arrêter    | Annoncer l'arrêt par e-mail et dans l'app, au moins 30 jours avant. Rappeler « Mes données » pour l'export. Fermer les comptes                                                      | Axel, puis un fil |
| Jour de l'arrêt            | Couper les envois : `cron.unschedule` des tâches `myrte-worker-*`, retrait des deux secrets du coffre. Remplacer le site par une page de fin avec le contact RGPD                   | Un fil            |
| Dans les 30 jours suivants | Supprimer le projet Supabase, qui contient aussi la correspondance entre comptes et codes, puis les clés Resend, VAPID et Netlify                                                   | Axel, en personne |
| 30 jours plus tard         | Supprimer les dernières sauvegardes chiffrées (`backup-prod.mjs purge`, puis vérifier que le dossier est vide). Mettre à jour le registre et noter la date, sans donnée personnelle | Axel              |

Les données de l'étude ont leur propre échéance, au plus tard le 1er mars 2028, même si l'app continue.

## Ce qui reste après l'arrêt

- Les résultats agrégés du mémoire. Aucune donnée personnelle.
- Le dépôt GitHub, archivé en lecture seule.
- L'adresse `mail@axel-momper.fr` pour les demandes RGPD.

## À décider

- Continuer ou arrêter l'app après la soutenance. Conseil : décider en mai 2027, une fois la collecte finie.
- Durée de la page de fin. Conseil : un an.

## À vérifier avant de supprimer le projet Supabase

- [ ] Le dernier export de recherche s'ouvre et contient le nombre attendu de participants.
- [ ] Aucune demande de droits en attente.
- [ ] Le délai annoncé est écoulé.

La suppression d'un projet Supabase est **définitive**, sauvegardes comprises.
