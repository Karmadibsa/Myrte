# Cercle : décision anti-abus et modération depuis l'admin

Issue #12. **Décision d'Axel du 18/12/2026 : pas de plafonds sur les demandes d'ami ni sur les invitations.** La modération se fait depuis `apps/admin`, qui est construit par le fil admin. Ce document remplace la première proposition de plafonds chiffrés.

## Ce qui est décidé

- Aucun quota, aucune pause ni limite glissante sur les demandes d'ami et les invitations privées. Le code actuel (voir `0098`, « no social quotas or cooldowns ») reste tel quel.
- Les encouragements et les demandes de soutien n'ont pas non plus de plafond tant qu'Axel n'en demande pas. Ils restent protégés par l'idempotence (même `clientRequestId`, pas de doublon) et les verrous par paire déjà en place.
- On garde les principes de l'issue : jamais de score caché, jamais de profilage, on ne limite jamais recevoir, refuser, bloquer ou retirer un ami.

## Ce qu'on met à la place : des outils de modération dans l'admin

Besoins exprimés par Axel : voir ces informations, annuler des demandes d'ami et d'autres éléments, et bloquer les inscriptions.

| Besoin                                                        | Proposition                                                                                                                                                                                         |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voir les demandes d'ami en attente et les invitations actives | Écran admin en lecture seule : nombre par personne pseudonymisée (`P01`…), ancienneté, statut. Pas de contenu libre.                                                                                |
| Annuler une demande d'ami ou révoquer une invitation          | Actions explicites avec confirmation, qui réutilisent les RPC existantes (`revoke_friend_invite`, retrait de relation) via des RPC admin dédiées.                                                   |
| Bloquer les inscriptions                                      | Interrupteur « inscriptions ouvertes / fermées » côté serveur. Fermé : la page d'inscription affiche un message clair, les comptes existants et les invitations déjà acceptées ne sont pas touchés. |
| Retirer ou suspendre un compte                                | Action admin distincte, jamais silencieuse, avec journal. À cadrer avec la suppression de compte (#8).                                                                                              |

## Garde-fous à prévoir

- **Rôle et MFA :** réservé à `researcher_admin` avec AAL2, comme le reste de l'admin. Chaque action est inscrite dans un journal d'audit sans donnée personnelle superflue.
- **Vie privée :** voir les liens sociaux est plus intrusif que voir des indicateurs agrégés. Il faut le déclarer dans la notice et le registre des traitements, et le faire valider par le référent ou DPO. Proposition : afficher des identifiants pseudonymisés par défaut, et ne lever le pseudonyme que pour traiter un signalement précis.
- **Pas de surveillance :** l'écran sert à intervenir sur un problème, pas à observer le comportement des participants. Aucun classement ni score.
- **Tests :** pgTAP pour chaque RPC admin (refus d'un compte non admin, refus sans AAL2, journal écrit) et un E2E admin.

## Suite

1. Axel confirme si les encouragements et demandes de soutien restent sans plafond.
2. Le fil admin ajoute l'écran de modération et l'interrupteur d'inscriptions à son périmètre. Je lui transmets ce document.
3. #12 est fermée quand ces outils existent et que la notice les mentionne. Le « Point de coordination » avec le social V2 devient : aucun quota à prévoir, mais chaque nouvelle action sociale doit pouvoir être annulée depuis l'admin.
