# Prototype Myrte : la liste des écrans

- **Date :** 14 décembre 2026
- **Statut :** à valider par Axel avant le code
- **Sources :**
  - CDC V2, §4.3, §5, §6, §8, §9, §12, §13, §14 et §15 ;
  - la DA retenue, « Myrte en mouvement » (`docs/da/maquettes/it3/mouvement.html`) ;
  - le retour du 14 décembre : moins de boutons sur Aujourd'hui, Coup de mou toujours accessible, plus de plante.

Le but est d'avoir une maquette 100 % fonctionnelle sans serveur, déployée sur Netlify, pour recueillir les retours des pré-testeurs.

- **Données :** fictives, celles du « Cercle d'Axel », gardées dans le navigateur.
- **Actions :** chaque bouton fait vraiment ce qu'il annonce.
- **Écrans :** chacun existe en version PC et en version téléphone.

## 1. Règles communes à tous les écrans

| Règle                                     | Ce que ça veut dire concrètement                                                                                                                                            |
| :---------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Une action principale par écran           | Un seul bouton plein par zone. Le reste est secondaire ou dans un tiroir (CDC §12.2, règle 7).                                                                              |
| 3 à 5 repères en haut, pas plus           | Niveau 1 de la divulgation progressive (CDC §12.1).                                                                                                                         |
| Pas de défilement sur l'écran Aujourd'hui | PC et téléphone, de 360×640 à 1440×900. On change la forme, pas l'information. Les autres écrans peuvent défiler s'il le faut, mais on vise des sous-onglets sur téléphone. |
| PC et téléphone sont deux mises en page   | Pas un téléphone posé au milieu d'un écran PC : sur PC, on occupe la largeur.                                                                                               |
| Couleurs = sens                           | Violet = maintenant et Plan B ; vert = fait ; ambre = adapté ; ardoise = repos ; corail = annulé. Toujours avec une icône et un mot.                                        |
| Le myrte dans les signes                  | Baie = Plan B ; fleur de myrte = logo. Pas de plante qui pousse (retirée de la version étude).                                                                              |
| Zéro culpabilité                          | Aucun texte qui reproche, aucun compteur qui redescend, pas de classement.                                                                                                  |
| Accessibilité                             | Cibles ≥ 44 px, contraste ≥ 4,5:1, focus visible, clavier, `prefers-reduced-motion`.                                                                                        |
| Données de santé                          | Poids et mensurations privés, masqués par défaut, avec une phrase de confidentialité à l'endroit de la saisie.                                                              |

### Ce qui est toujours visible

- **Barre du haut :**
  - logo et titre de l'écran ;
  - bouton **Coup de mou**, accessible partout (retour du 14 décembre) ;
  - bouton **Bug ou idée ?** ;
  - thème jour ou soir ;
  - avatar, qui ouvre le Profil.
- **Navigation :** 5 entrées par intention (CDC §12.2, règle 8) : Aujourd'hui, Cercle, Objectifs, Bilan, Profil. Sur téléphone c'est la barre du bas en verre avec la goutte ; sur PC, la même barre, centrée en bas.
- **Toast d'annulation :** après chaque action qui enregistre quelque chose, avec le bouton « Annuler » pendant 5 s.

### Barre de démo (prototype seulement)

Elle est séparée de l'appli et repliable :

- **Vue :** PC ou téléphone. La vue téléphone simule 390×844 sur un ordinateur ; sur un vrai téléphone, l'appli s'affiche en plein écran.
- **Persona :**
  - Axel, 4 séances par semaine ;
  - Prisca, amie proche ★ ;
  - Stéphane, horaires chargés et Plan B ;
  - Nouvel inscrit, qui part de la vitrine et du parcours J0 ;
  - Admin chercheur.
- **Jour simulé :** J3, J14, J24, J28 ou dimanche soir, pour tester les questionnaires et le rattrapage.
- **Remise à zéro** des données.

## 2. La vitrine

**But :** comprendre Myrte en 10 secondes, puis entrer dans la démo ou laisser son e-mail.

| Bloc              | Contenu                                                                                        | Action                                 |
| :---------------- | :--------------------------------------------------------------------------------------------- | :------------------------------------- |
| Accroche          | « Votre semaine a un Plan B(aies) », plus une phrase sur ce que fait Myrte                     | **Essayer la démo** (bouton principal) |
| Comment ça marche | 3 temps : on prévoit sa semaine et son Plan B, on s'adapte le jour J, on voit ce qu'on a sauvé | Aucune                                 |
| Aperçu vivant     | Une vraie carte de séance qui se valide, et un Sankey qui se dessine                           | Cliquable                              |
| Le cercle         | « On se pousse, on ne se classe pas »                                                          | Aucune                                 |
| L'étude           | MBA EPITECH, 4 semaines, facultatif, ce qui est collecté et ce qui ne l'est pas                | Lien vers la notice                    |
| Liste d'attente   | Champ e-mail avec consentement explicite                                                       | Netlify Forms `myrte-waitlist`         |
| Pied de page      | Mentions légales, confidentialité, contact                                                     | Liens                                  |

- **États :** envoi en cours, envoi réussi (« C'est noté »), erreur réseau (on garde la saisie et on propose de réessayer).
- **PC :** l'accroche et l'aperçu vivant côte à côte, puis les sections en largeur.
- **Téléphone :** une colonne. Le bouton « Essayer la démo » reste accessible en bas.

## 3. L'inscription (parcours J0)

**But :** créer un compte en 2 minutes, ou en 4 à 5 minutes si la personne accepte l'étude. Le compte et l'étude sont séparés (CDC §9.2). Les étapes sont numérotées, avec Retour et Continuer, et chacune se reprend si on quitte.

| Étape               | Contenu                                                                                                                                                                                 | Règles                                                                                                                                         |
| :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Compte           | Prénom, nom, e-mail, mot de passe, photo facultative                                                                                                                                    | Erreurs sous le champ concerné, jamais en haut                                                                                                 |
| 2. Étude            | Notice courte et lien vers la notice complète, puis **2 cases non cochées**                                                                                                             | Si une case n'est pas cochée, on saute l'étape 3 et toutes les relances de questionnaires                                                      |
| 3. Questionnaire T0 | Profil (Q1–Q4), puis les 7 affirmations A1–A7, notées de 1 à 5                                                                                                                          | Consigne neutre en haut : « Il n'y a ni bonne ni mauvaise réponse ». Une question par écran sur téléphone, 3 à 4 sur PC. Barre de progression. |
| 4. Objectifs        | Au moins un objectif : régularité, cap sportif ou repère sur 10 ; poids et mensurations facultatifs. Puis l'échéance (à mon rythme, période souple ou date précise), et B1–B3 si étude. | Poids : consentement explicite, privé par défaut                                                                                               |
| 5. Semaine-type     | Sports, créneaux (jour fixe ou flottant ; moment relatif ou heure précise), avec qui, et le Plan B de chaque créneau                                                                    | « Je compléterai plus tard » est possible                                                                                                      |
| 6. Cercle           | Demande d'ami pré-remplie si la personne arrive par un lien d'invitation, puis son propre lien à partager                                                                               | Aucun lien d'ami sans acceptation                                                                                                              |
| Fin                 | « Ta semaine est prête » : on arrive sur Aujourd'hui                                                                                                                                    | Aucune                                                                                                                                         |

## 4. Aujourd'hui

**But :** répondre en 3 secondes à « où en est ma semaine ? », « qu'est-ce qui m'attend ? » et « qu'est-ce que je fais ce soir ? ».

### Niveau 1 : ce qu'on voit tout de suite

- **Bandeau des proches**, seulement s'il y a quelque chose : « Prisca a un coup de mou », avec le bouton « Lui écrire un mot ». Ou bien : « Prisca a bougé aujourd'hui ».
- **Carte de la séance du jour**, en affiche :
  - l'heure ou le moment, le lieu, le titre ;
  - les faits (sport, distance, allure) ;
  - qui vient ;
  - un petit bouton **Comprendre** sur l'étiquette (par exemple « EF »).
- **2 boutons, pas plus** :
  - **J'ai bougé** (principal, plein) : enregistre « Fait comme prévu » en 1 clic, sans fenêtre qui bloque.
  - **Pas ce soir** (secondaire) : ouvre le choix.
- **La semaine** : 7 jours, avec le même rond partout et le Plan B déjà prévu visible sur ses jours. Sur téléphone, une frise de 7 ronds.
- **Semaine-type en anneau** : par exemple « 2 séances sur 4 », avec ce qui reste possible.

### Après « J'ai bougé » : une question dans la carte, sans bloquer

La carte passe au vert et demande « C'était comme prévu ? » avec 3 réponses : **Oui**, **J'ai fait plus**, **Adaptée**. Sans réponse, la séance reste « comme prévu ».

- **J'ai fait plus :** on ajuste les chiffres. Ensuite, Myrte propose de mettre à jour la routine (CDC §4.3).
- **Adaptée :** tiroir en 3 touches maximum :
  - ce qui a changé (plus courte, plus douce, en EF au lieu du fractionné, autre sport) ;
  - les conditions du jour (météo, retard travail, fatigue, légère gêne), facultatives ;
  - la case « Sans cette adaptation, j'aurais probablement annulé ».
- **Ensuite, en option :** le ressenti de −5 à +5, une photo, et la carte visuelle à partager.

### « Pas ce soir » : 4 choix, sans culpabilité

| Choix             | Effet                                                                                                              |
| :---------------- | :----------------------------------------------------------------------------------------------------------------- |
| **Plan B** (baie) | Active le créneau de secours prévu, par exemple « Jeudi 7:00, footing souple 30 min ». La séance part sur ce jour. |
| **Décaler**       | On choisit un autre jour de la semaine.                                                                            |
| **Repos choisi**  | Écouter son corps fait partie du plan. Sort du calcul de la régularité.                                            |
| **Annuler**       | Sans motif obligatoire. Le motif est une case facultative.                                                         |

Chaque choix propose les conditions du jour, facultatives. Coup de mou n'est pas dans cette liste : il est dans la barre du haut.

### Le reste de l'écran

- **Coup de mou** (barre du haut) : un message écrit par soi, envoyé aux amis proches ★.
- **Ajouter une séance** : spontanée ou bonus. Si une séance prévue reste à faire, Myrte propose de l'utiliser pour la remplacer (CDC §8.2).
- **Alléger ma semaine** : pause ou semaine allégée, pour réduire le contrat sans compter d'annulation (CDC §8.1).
- **Rattrapage du dimanche soir** : cocher en 1 clic les séances oubliées.
- **Modifier une saisie** : un crayon discret sur toute séance déjà validée.

### Mise en page

- **PC :** lecture en Z. En haut à gauche la séance et les 2 boutons ; en dessous la semaine ; à droite l'anneau de la semaine-type et le bandeau des proches.
- **Téléphone :** dans l'ordre, la frise, la carte, l'anneau en ligne, puis les 2 boutons à portée de pouce.
- **Petits écrans :** sous 700 px de haut, version compacte.

### États

- séance à venir ;
- faite, avec ses variantes Fait +, adaptée et Plan B ;
- repos choisi ;
- annulée ;
- pas de séance aujourd'hui (« Rien de prévu, profite », avec le bouton Ajouter une séance) ;
- semaine en pause ;
- nouvel inscrit sans semaine-type.

## 5. Cercle

**But :** voir qui a bougé et s'encourager, sans jamais se classer. Le cercle est facultatif. Sur PC, les sous-onglets sont des colonnes ou des onglets ; sur téléphone, des sous-onglets en haut.

| Sous-onglet | Contenu                                                                                                                       | Actions                                                                                                                                                                       |
| :---------- | :---------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Le fil**  | Cartes de séances, bilans de semaine, caps franchis, posts libres avec photo                                                  | Publier (visibilité : tous mes amis ou amis proches), réagir (Ça me motive, Solide la régularité, Bien joué d'avoir adapté), commenter, modifier ou supprimer son commentaire |
| **Défis**   | Défi en cours : effort relatif plafonné à 110 ou 115 %, bingo 5 cases, caps croisés, équipe contre équipe, défi communautaire | Rejoindre, voir sa part, quitter. Toujours en % de son propre contrat, jamais en volume brut.                                                                                 |
| **Sorties** | Sorties locales par ville et rayon en km, sans GPS (par exemple Lun&Run, mercredi 18:30)                                      | Choisir ville et rayon, « Je participe » (la sortie s'ajoute à la semaine)                                                                                                    |
| **Amis**    | Amis et amis proches ★, demandes reçues                                                                                       | Rechercher par nom, lien d'invitation, QR code, suggestions, mettre ou retirer l'étoile (réciproque)                                                                          |

- **États :** cercle vide pour un nouvel inscrit (avec le lien d'invitation mis en avant), aucune réaction, demande en attente.

## 6. Objectifs et routine

**But :** voir où on en est par rapport à soi, et régler sa semaine-type.

| Sous-onglet      | Contenu                                                                                                             | Actions                                                                                               |
| :--------------- | :------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------- |
| **Objectifs**    | Régularité, caps sportifs (par exemple 2 tractions sur 3, 8 km sur 10), repère sur 10 avec sa courbe J0 → J14 → J28 | Créer, modifier, archiver, changer l'échéance, choisir la visibilité (privé, amis proches, amis)      |
| **Corps**        | Poids et mensurations, masqués par défaut                                                                           | Afficher ou masquer, ajouter une mesure, tout supprimer                                               |
| **Semaine-type** | Les créneaux de la semaine, chacun avec son Plan B                                                                  | Ajouter ou modifier un créneau : sport (7), étiquettes, durée, distance, D+, avec qui, moment, Plan B |

- **États :** aucun objectif (proposition guidée), objectif atteint (« Cap franchi », avec le choix de le relever ou de l'archiver).

## 7. Bilan

**But :** comprendre ce qu'on a fait et ce qu'on a sauvé.

- **Repères en haut (4 au maximum) :**
  - la régularité du mois ;
  - le cumul en mouvement, qui ne redescend jamais ;
  - les séances sauvées (Plan B et adaptées) ;
  - les encouragements.
- **Barres de S1 à S4**, empilées par état, avec la ligne du contrat.
- **Le Sankey « Du prévu au réel »** :
  - au-dessus, une phrase de lecture : « Ce schéma suit vos séances de gauche à droite. Plus un ruban est épais, plus il compte de séances » ;
  - au-dessus aussi, une phrase de synthèse : « Sur 6 séances perturbées, vous en avez sauvé 4 » ;
  - sous chaque colonne, son numéro et son nom : 1 Prévu, 2 Le jour J, 3 Résultat ;
  - **cliquer sur un ruban filtre la liste des séances** juste en dessous ;
  - sur téléphone, version verticale et compacte.
- **Courbes des objectifs** de J0 à J28.
- **Seul, à deux ou en groupe** : taux de maintien selon le contexte.
- **Carte bilan** de la semaine ou du mois, téléchargeable en image.
- **Mise en page :** sur PC, 3 colonnes ; sur téléphone, des sous-onglets Repères, Flux, Objectifs et Contexte.

## 8. Profil

- Prénom, nom, photo, mot de passe.
- Confidentialité par défaut : visibilité des publications, commentaires entre non-amis.
- Notifications, les 3 seulement : alertes des proches, rappel doux du dimanche, jalons de l'étude.
- **Mes données :** export JSON, retrait de l'étude en 1 clic (avec confirmation), suppression du compte.
- **Mes retours envoyés :** la liste des « Bug ou idée ? », avec l'export JSON.
- Mentions légales, confidentialité, à propos de l'étude.

## 9. Questionnaires de l'étude (seulement si `study_opt_in`)

| Moment                    | Contenu                                                   | Durée     | Entrée                                                          |
| :------------------------ | :-------------------------------------------------------- | :-------- | :-------------------------------------------------------------- |
| J14 à J18                 | Volets A, B et C                                          | 4 à 5 min | Carte douce sur Aujourd'hui, « Me le rappeler demain » une fois |
| J28 à J32                 | Volets A, B, C et D (D2 : 4 situations face à un imprévu) | 5 à 8 min | Même carte                                                      |
| Tous les 14 jours ensuite | Volets A, B et C                                          | 4 min     | Même carte                                                      |
| Volet E                   | 1 question, 6 choix, après 14 jours sans connexion        | 30 s      | Au retour dans l'appli, en priorité                             |

- **Règles :**
  - la consigne neutre en haut ;
  - les intitulés des objectifs choisis à J0 repris dans les questions ;
  - la saisie gardée si on quitte ;
  - le Bilan n'est jamais bloqué.
- **Mise en page :** une question par écran sur téléphone, un volet par écran sur PC.

## 10. Bug ou idée ?

Ce module suit le CDC §14 et le skill `ux-feedback-module`. Il est accessible depuis la barre du haut sur tous les écrans, vitrine comprise, et depuis le Profil.

1. **Ciblage :** un bandeau « Touchez l'élément à signaler » apparaît, avec « Pas d'élément précis » et « Annuler (Échap) ».
   - Au survol, au focus ou au toucher, l'élément s'entoure d'orange (`#F08A24`) et son chemin s'affiche, par exemple « Aujourd'hui → Carte séance → J'ai bougé ».
   - Le clic est intercepté : l'action du bouton ne se déclenche pas.
2. **Formulaire :** l'élément visé est rappelé en haut, avec « Changer d'élément ». On choisit **Un bug** ou **Une idée**, puis on remplit un titre court, l'accordéon « Préciser » (facultatif) et le message principal en bas.
3. **Contexte capté sans donnée personnelle :**
   - écran ;
   - type et libellé de l'élément, pris dans `data-myrte-label` et jamais dans le texte saisi ;
   - vue PC ou téléphone, taille, thème, version.
4. **Aperçu** de tout ce qui part, puis **Envoyer**.
5. **Envoi :** Netlify Forms `myrte-feedback`, avec une copie gardée dans le navigateur (« Mes retours envoyés », exportable).

- **États :** envoi en cours, envoyé, hors ligne (gardé et renvoyé plus tard), erreur.

## 11. Vue chercheur (persona Admin, démo)

- Entonnoir J0 → S1 à S4 → J14 → J28.
- Sankey de groupe.
- Classement H1 dans les 4 catégories exclusives.
- Décomptes H2 par mécanisme (exposés, utilisateurs, effet).
- Export JSON pseudonymisé (P01, P02…).
- Pensée pour PC ; sur téléphone, en lecture seule et en une colonne.

## 12. États transverses

- **Chargement :** squelettes à la forme du contenu.
- **Hors ligne :** bandeau discret, les actions sont gardées et rejouées.
- **Erreur :** message clair et une action pour réessayer.
- **Vide :** chaque liste a son état vide avec l'action utile.
- **Mouvement :** il est réduit si le système le demande.

## 13. Ce qu'on garde de l'existant et ce qu'on refait

`apps/prototype` contient déjà une première version.

- **On garde la logique :**
  - l'état et le store ;
  - les données du Cercle d'Axel ;
  - les calculs du Bilan et du Sankey ;
  - le score des défis ;
  - le module de retours (types, export, diagnostic) ;
  - les tests unitaires qui vont avec.
- **On refait l'interface :**
  - les composants et le CSS, dans le style « Myrte en mouvement » ;
  - les jetons passent dans `@myrte/ui`, pour resservir dans `apps/web`.

## 14. Ordre de construction (lots)

| Lot | Contenu                                                                                                                                                        | Livré quand                                      |
| :-- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------- |
| 1   | Jetons et composants de base dans `@myrte/ui` (verre, boutons, carte, tiroir, toast, nav, marques d'état, icônes, baie, logo), coque de l'appli, barre de démo | La coque tourne sur PC et téléphone              |
| 2   | Aujourd'hui complet : J'ai bougé et sa question, Pas ce soir, tous les tiroirs, Coup de mou, ajouter une séance, alléger la semaine, rattrapage, modifier      | 0 défilement de 360×640 à 1440×900               |
| 3   | Bilan avec le Sankey expliqué et filtrant, puis Objectifs et routine                                                                                           | Idem                                             |
| 4   | Cercle : fil, défis, sorties, amis                                                                                                                             | Idem                                             |
| 5   | Vitrine, inscription J0 et questionnaires                                                                                                                      | Parcours « Nouvel inscrit » de bout en bout      |
| 6   | Bug ou idée, Profil, vue chercheur                                                                                                                             | Un retour envoyé et visible dans « Mes retours » |
| 7   | Recette (tailles, thèmes, clavier, contrastes, tests), puis mise en ligne Netlify **avec ton feu vert**                                                        | URL partageable                                  |

Chaque lot passe par une branche courte depuis `dev`, une PR vers `dev`, une recette en captures, puis un retour.

## 15. Ajouts du 18 décembre 2026

- **Retour sur l'interface (fin de test)** : 3 étapes dans `flows/InterfaceFeedback.tsx`.
  - Les champs : un exemple vivant de chaque type de champ du kit (liste à choix unique, liste à cases, segmenté, curseur, pas à pas, interrupteur, champ texte), puis « Clair / J'ai hésité / Pas clair ». Ce que le testeur choisit n'est ni gardé ni envoyé ; seuls la clarté et le fait d'avoir essayé le champ sont mesurés.
  - Les repères : « Où irais-tu pour… ? » sur 5 tâches, comparé à l'onglet attendu (`findability`).
  - L'avis global (UMUX-Lite), les mots libres et le contact facultatif.
  - La console chercheur affiche la part de champs clairs et de repères trouvés, et l'export CSV les reprend (`Champs_clairs_pct`, `Reperes_trouves_pct`).
- **Partager en image** : `share/` (modèle pur, dessin sur `<canvas>`, tiroir). Séance (après « J'ai bougé »), semaine et mois (Bilan). Formats story 9:16 et carré 1:1 pour Strava ou un post, thème violet ou clair, prénom facultatif. Jamais de lieu, de GPS ni de ressenti.
- **Pages de compte** : `flows/AccountPages.tsx`. Mot de passe oublié de bout en bout (e-mail, boîte de réception simulée, nouveau mot de passe), changement de mot de passe dans le Profil, aperçu des 4 e-mails du CDC §16.1, pages légales. Chaque écran simulé le dit (« c'est normal »).
- **Retrait de l'étude** : la personne choisit entre supprimer ses réponses des analyses ou les garder anonymisées (issue #8).
- **Vitrine** : e-mail pour la bêta et intérêt pour l'étude dès le hero (`study_interest` dans le formulaire Netlify `myrte-waitlist`).
