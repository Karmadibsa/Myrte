# Arbitrage : suppression du compte, retrait de l'étude, conservation recherche

Issue #8. **Proposition à valider par Axel (responsable du traitement) puis par le référent ou DPO.** Rien ici n'est implémenté ni décidé. Les durées viennent du CDC V2 (§ RGPD, « Durées de conservation dissociées »).

## 1. Deux actions distinctes

|                                  | Quitter l'étude                                                                                         | Supprimer mon compte                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Effet sur l'app                  | aucun, l'accès est conservé                                                                             | le compte et ses données personnelles disparaissent |
| Existe déjà                      | oui : RPC `withdraw_from_study()` (migration 0087, idempotente, étapes à venir passées en « ignorées ») | non : aucune RPC ni écran                           |
| Questionnaires                   | arrêtés                                                                                                 | arrêtés                                             |
| Données d'étude déjà recueillies | **à trancher (point A)**                                                                                | **à trancher (point A)**                            |

## 2. Points à trancher

**A. Que deviennent les données d'étude déjà pseudonymisées (`P01…`) ?**

- Option 1 (recommandée) : le retrait arrête toute nouvelle collecte et exclut la personne des analyses à venir ; les réponses déjà recueillies sont supprimées sur demande explicite (case « supprimer aussi mes réponses d'étude »), sinon conservées jusqu'à l'échéance commune (six mois après la soutenance ou douze mois après la fin de la collecte). Raison : le consentement est retirable à tout moment, mais l'effacement des données déjà analysées peut compromettre l'intégrité d'une étude de quatre semaines.
- Option 2 : le retrait supprime toujours tout. Plus simple et plus protecteur, mais fait varier l'échantillon après coup (important pour H1 avec 7 à 10 personnes).
- Dans les deux cas : la table de correspondance compte ↔ `P0x` est détruite à la suppression du compte, ce qui rend les données restantes non rattachables.

**B. Suppression du compte : quoi supprimer, quoi garder ?**

- Supprimé : profil, séances, objectifs, poids et mensurations, posts, photos, commentaires écrits par la personne, abonnements Push, relations et invitations, brouillons côté serveur.
- Les commentaires laissés sous les posts d'autres personnes : suppression (ou anonymisation en « ancien membre », à choisir).
- Gardé sans lien avec la personne : journaux d'audit techniques sans identité, agrégats déjà publiés dans le mémoire.

**C. Délais.** Proposition : effacement immédiat côté application (en un clic, comme l'AIPD l'annonce), puis purge des sauvegardes Supabase à leur rotation (durée à reporter dans la notice), au plus tard un mois après la demande.

**D. Inactivité.** Le CDC prévoit la suppression après 12 mois d'inactivité totale. Il faut décider de l'e-mail d'avertissement préalable (proposé : un rappel sobre un mois avant).

**E. Exports et audit.** L'export JSON personnel reste disponible avant suppression, avec un rappel proposé avant la confirmation. Les journaux d'administration gardent l'action « compte supprimé » sans donnée personnelle.

**F. Nettoyage Push et relations.** À la suppression : révocation des abonnements Push, fin des relations (la visibilité mutuelle est coupée comme pour un blocage), invitations révoquées.

## 3. UX sans manipulation

Confirmation en deux temps avec rappel de ce qui est supprimé, aucun texte culpabilisant, bouton d'export proposé juste avant, et retour possible sans conséquence jusqu'à la confirmation finale.

## 4. Une fois validé

1. Reporter les règles dans la notice (`/confidentialite`), `registre-traitements.md` et `aipd.md`.
2. Écrire la RPC idempotente `delete_my_account()` (migration après `0105`) et ses tests pgTAP : accès croisé refusé, rejouable, aucune donnée restante rattachable.
3. Ajouter l'écran dans Profil / Mes données, et un test E2E.
