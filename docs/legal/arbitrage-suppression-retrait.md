# Arbitrage : suppression du compte, retrait de l'étude, conservation recherche

Issue #8. **Le point A est arrêté par Axel ; le reste reste à valider, puis le tout par le référent ou DPO.** Ce document n'est pas un avis juridique. **État au 21/12/2026 :** les points A, B, C (côté application) et F sont en place (migrations 0111 et 0137) ; le point D (inactivité) est codé depuis le 22/12/2026 (migration 0142), avec le rappel un mois avant. Le tableau ci-dessous décrit la situation d'avant ces migrations. Les durées viennent du CDC V2 (§ RGPD, « Durées de conservation dissociées »).

## 1. Deux actions distinctes

|                                  | Quitter l'étude                                                                                         | Supprimer mon compte                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Effet sur l'app                  | aucun, l'accès est conservé                                                                             | le compte et ses données personnelles disparaissent |
| Existe déjà                      | oui : RPC `withdraw_from_study()` (migration 0087, idempotente, étapes à venir passées en « ignorées ») | non : aucune RPC ni écran                           |
| Questionnaires                   | arrêtés                                                                                                 | arrêtés                                             |
| Données d'étude déjà recueillies | **au choix de la personne (point A)**                                                                   | **à trancher (point A)**                            |

## 2. Points de l'arbitrage

**A. Que deviennent les données d'étude déjà recueillies ? (décision d'Axel : on demande à la personne)**

- Au retrait, la personne choisit entre deux options, aucune n'étant pré-cochée : **supprimer mes réponses déjà données**, ou **les garder de façon anonymisée pour l'étude**.
- Le retrait lui-même reste immédiat, en un clic, sans condition. Le choix est demandé juste après, sur un écran distinct : retirer son consentement doit être aussi simple que le donner (RGPD art. 7.3), donc on ne bloque pas le retrait tant que la personne n'a pas répondu.
- Sans réponse sous 30 jours, on applique l'option la plus protectrice : exclusion des analyses puis suppression des réponses.
- La même information figure dans la notice avant le consentement (art. 13), avec les deux options.

Vérification RGPD (à confirmer par le référent ou DPO) :

- Le retrait du consentement ne remet pas en cause ce qui a été fait avant (art. 7.3), et la personne peut demander l'effacement (art. 17.1.b) : proposer la suppression est donc obligatoire. Proposer en plus la conservation anonymisée est licite, car la personne la choisit explicitement.
- **« Anonymisé » a un sens strict.** Tant qu'une table de correspondance relie `P01` à un compte, les données sont **pseudonymisées**, donc encore des données personnelles. Elles ne sont anonymes qu'après destruction irréversible de cette table et retrait des textes libres.
- Avec 7 à 10 participants, la ré-identification est possible par recoupement (âge, sport, rythme, textes libres). Proposition : en cas de conservation, garder seulement les réponses chiffrées et les indicateurs `H1`/`H2`, supprimer les textes libres, détruire la table de correspondance, et l'écrire clairement à la personne. Si on ne peut pas garantir l'absence de ré-identification, il faut le dire et ne pas parler d'« anonymisation ».
- La conservation après retrait ne peut pas servir à une autre finalité que l'étude décrite, et prend fin à l'échéance commune (six mois après la soutenance ou douze mois après la fin de la collecte).
- Le choix est enregistré (date, option) pour pouvoir le prouver, sans autre donnée.

**B. Suppression du compte : quoi supprimer, quoi garder ?**

- Supprimé : profil, séances, objectifs, poids, posts, photos, commentaires écrits par la personne, abonnements Push, relations et invitations, brouillons côté serveur.
- Les commentaires laissés sous les posts d'autres personnes : suppression (ou anonymisation en « ancien membre », à choisir).
- Gardé sans lien avec la personne : journaux d'audit techniques sans identité, agrégats déjà publiés dans le mémoire.

**C. Délais.** Proposition : effacement immédiat côté application (en un clic, comme l'AIPD l'annonce), puis purge des sauvegardes Supabase à leur rotation (durée à reporter dans la notice), au plus tard un mois après la demande.

**D. Inactivité.** Le CDC prévoit la suppression après 12 mois d'inactivité totale. Il faut décider de l'e-mail d'avertissement préalable (proposé : un rappel sobre un mois avant). **Codé ainsi (migration 0142)** : rappel à 11 mois, suppression à 12 mois et au moins 30 jours après le rappel.

**E. Exports et audit.** L'export JSON personnel reste disponible avant suppression, avec un rappel proposé avant la confirmation. Les journaux d'administration gardent l'action « compte supprimé » sans donnée personnelle.

**F. Nettoyage Push et relations.** À la suppression : révocation des abonnements Push, fin des relations (la visibilité mutuelle est coupée comme pour un blocage), invitations révoquées.

## 3. UX sans manipulation

Confirmation en deux temps avec rappel de ce qui est supprimé, aucun texte culpabilisant, bouton d'export proposé juste avant, et retour possible sans conséquence jusqu'à la confirmation finale.

## 4. Une fois validé

1. Reporter les règles dans la notice (`/confidentialite`), `registre-traitements.md` et `aipd.md`.
2. Écrire la RPC idempotente `delete_my_account()` (migration après `0105`) et ses tests pgTAP : accès croisé refusé, rejouable, aucune donnée restante rattachable.
3. Ajouter l'écran dans Profil / Mes données, et un test E2E.
