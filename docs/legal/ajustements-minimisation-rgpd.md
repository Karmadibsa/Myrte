# Ajustements de minimisation RGPD entre le Livrable 2 et J0

> Encadré destiné au **Livrable 3** et à l'**AIPD** (`aipd.md`). Le Livrable 2 est archivé et n'est pas modifié : ce document dit en quoi le produit livré s'écarte volontairement de ce qu'il annonçait, et pourquoi. À compléter à chaque nouvel ajustement avant J0.

| #   | Date       | Ce que disait le Livrable 2                                                                                              | Ce qui est fait à la place                                                                                                                                                                                                                                                                                           | Raison                                                                                                                                    | Effet sur l'étude                                                                                                              |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 19/12/2026 | Suivi privé facultatif du **poids (kg) et des mensurations (cm)**, mesures à renseigner à `T0` et à suivre dans le Bilan | **Poids seul.** Les mensurations (tour de taille) sont retirées du CDC V2, du protocole, de la maquette, de la base (migration `0123`) et du registre (`TR-10`)                                                                                                                                                      | Minimisation (RGPD art. 5.1.c) : une seconde donnée de santé n'apporte rien aux hypothèses H1 et H2 et élargit le risque. Décision d'Axel | `T0` et le volet B ne demandent plus de mensuration ; le KPI 5 s'appuie sur le poids, quand la personne l'a choisi             |
| 2   | 19/12/2026 | Liste d'attente non prévue                                                                                               | Liste d'attente déclarée au registre (`TR-09`), consentement explicite non pré-coché, suppression 30 jours après le message d'ouverture (paramétrable, migration `0118`, planifiée par `0124`), désinscription immédiate par lien                                                                                    | Collecte d'adresses avant l'ouverture : base légale, finalité et durée à fixer                                                            | Aucun : hors données de l'étude                                                                                                |
| 3   | 19/12/2026 | Case « Sans ce Plan B, j'aurais probablement abandonné cette séance » (contrefactuel de H1)                              | **Question neutre, facultative, à 6 réponses** : « Sans cette possibilité d'adaptation, qu'auriez-vous probablement fait ? » (comme prévu, adapté autrement, reporté, annulé, je ne sais pas, je préfère ne pas répondre). Migration `0134` ; `counterfactual_saved` devient dérivé (vrai seulement pour « annulé ») | Formulation orientée : elle suggérait déjà que le Plan B avait sauvé la séance. Décision d'Axel                                           | Réponse déclarative, jamais une preuve causale ; les anciennes réponses « oui » sont reprises comme « annulé »                 |
| 4   | 19/12/2026 | Profil à l'inscription avec situation actuelle présélectionnée et identifiant social                                     | Aucune situation présélectionnée (choix obligatoire) ; l'identifiant social n'est demandé qu'à la première utilisation du Cercle                                                                                                                                                                                     | Pas de réponse par défaut qui pourrait être prise pour un choix ; ne pas collecter un identifiant avant qu'il serve. Décisions d'Axel     | La situation de départ est toujours une réponse active ; l'identifiant n'existe que pour les personnes qui utilisent le Cercle |
| 5   | 19/12/2026 | J0 bloquant, expliqué dans le consentement                                                                               | J0 reste bloquant, mais l'écran de proposition de l'étude l'explique avant l'accord, avec la sortie « renoncer à l'étude et garder Myrte »                                                                                                                                                                           | Consentement éclairé : la contrainte est connue avant de cocher. Décision d'Axel                                                          | Aucun changement de protocole ; information renforcée                                                                          |

## Ce qui reste de santé dans le produit

- **Poids (kg), facultatif** : consentement explicite et séparé (art. 9.2.a, version de notice `body-metrics-v1`), privé par défaut, visible de la seule personne, **jamais partagé, jamais exporté en valeurs brutes (kg) pour la recherche (seul le statut d'activation est exporté)**, supprimé au retrait du consentement et à la suppression du compte.
- Ressenti (`-5` à `+5`) et conditions du jour (gêne légère) : données d'organisation de la pratique, sans diagnostic.

## Vérification

Aucune mensuration ne subsiste dans `apps/`, `supabase/` ni dans les documents vivants. Les mentions du Livrable 2 archivé (`docs/memoire/livrable-2/`) et des planches historiques (`docs/da/`) restent telles quelles : elles documentent l'état de départ.

## Propositions non tranchées (20/12/2026) : 4 changements possibles liés à l'étude

> Issues des retours d'Axel sur le site unique. **Rien de ce qui suit n'est appliqué** : Axel a décidé de traiter l'étude plus tard. Chaque fiche dit si c'est contraire au Livrable 2, si c'est mieux, si on a le droit de le changer, et ce que je recommande. Les renvois au Livrable 2 passent par le CDC V2 (§6.1 renvoie aux Annexes C et D du L2) : **à vérifier dans le L2 archivé avant de les citer dans le L3.**

### A. Guidage d'arrivée en 3 écrans au lieu de 7

- **Contraire au L2 ?** Non. Le L2 décrit le protocole, pas le nombre d'écrans d'explication. Le CDC V2 §9.2 (étapes 1 à 4) n'impose aucun nombre d'écrans de guidage.
- **Mieux ?** Oui, probablement : entrée plus courte, et l'aide arrive au moment où on en a besoin. Risque : moins d'explications au départ, d'où l'importance de garder le consentement et l'explication de l'étude complets et séparés.
- **A-t-on le droit ?** Oui. Aucune règle RGPD ou de protocole n'est touchée si les informations obligatoires (notice, deux cases de consentement) restent affichées avant le choix.
- **Recommandation :** oui. À tracer comme amélioration d'interface sans effet sur le protocole.

### B. Installation de l'appli facultative, proposée après la première séance

- **Contraire au L2 ?** Non. Le CDC V2 §10.2 traite du hors-ligne (PWA), pas d'une installation obligatoire.
- **Mieux ?** Oui pour des inconnus : un mur d'installation avant d'avoir vu l'appli fait partir des gens (cela biaiserait aussi le recrutement vers les plus motivés). Contrepartie : sur iPhone, les notifications ne marchent que depuis l'appli installée, donc moins de rappels avant l'installation, et l'appli installée ne reprend pas la connexion faite dans Safari.
- **A-t-on le droit ?** Oui. Seule précaution : l'invitation à installer ne doit pas dépendre du consentement à l'étude.
- **Recommandation :** oui, avec le guidage en 3 gestes et le cas WhatsApp. À noter dans le L3 : le mode d'accès (navigateur ou installée) peut influencer la réception des rappels, donc la comparabilité des groupes.

### C. Questionnaire d'arrivée (T0) modifié

Changements demandés : aucune réponse pré-remplie, explication « il n'y a ni bonne ni mauvaise réponse » avant de commencer, objectif en chiffre libre (« courir 10 km » peut être « 5 km »), « pourquoi on te pose cette question » pour chaque question, répondre « ok, je note » entre les questions, éventuellement demander les sports pratiqués.

- **Contraire au L2 ?** Cela dépend du point.
  - Ne rien pré-remplir : **conforme**, et même déjà acté (écart n°4 ci-dessus).
  - Introduction et « pourquoi » : **conforme**, ils ne changent pas les énoncés.
  - Objectif en chiffre libre : conforme à CDC V2 §9.2 étape 3 (« au moins un objectif », valeur actuelle libre en B2).
  - Réponses de reconnaissance entre les questions : **à surveiller**, un accusé neutre est sans effet, un commentaire évaluatif pourrait influencer les réponses suivantes.
  - Sports pratiqués : **pas dans le protocole** (l'étape 4 les demande pour la Semaine-Type, pas dans T0). Les ajouter à T0 serait un écart.
  - Énoncés des échelles A1 à A7 (1 à 5) : **ne pas toucher**, ce sont les items du L2. L'échelle −5 à +5 est celle du ressenti de séance, pas du questionnaire.
- **Mieux ?** Oui pour tout sauf les accusés évaluatifs : moins d'effet de guidage, meilleure compréhension, réponses moins faussées.
- **A-t-on le droit ?** Oui pour les formulations d'accompagnement. Les questions et échelles des instruments restent figées pendant l'étude. Tout écart par rapport au L2 est à écrire dans ce document pour le L3 et l'AIPD, avant J0.
- **Recommandation :** faire tout sauf « sports pratiqués » (à décider à part) et n'utiliser que des accusés neutres (« Merci, c'est noté »).

### D. Avis sans compte, prénom et e-mail pour être prévenu de l'ouverture, notice d'information en résumé

- **Contraire au L2 ?** Non pour l'avis sans compte. Pour l'e-mail : la **liste d'attente existe déjà** (écart n°2, `TR-09`, consentement non pré-coché, suppression 30 jours après le message d'ouverture). Il suffirait de la relier au formulaire d'avis plutôt que d'ouvrir une nouvelle collecte.
- **Mieux ?** Oui : on peut donner un avis sans créer de compte, et être prévenu sans lien avec l'étude.
- **A-t-on le droit ?** Oui, à condition que : le champ soit facultatif et séparé de l'avis ; une case de consentement dédiée non pré-cochée soit présente ; les données restent dans la liste d'attente, sans lien avec les réponses de l'étude. Pour la notice, un **résumé en 5 lignes au-dessus de la version complète** est autorisé (information à plusieurs niveaux, recommandée par la CNIL), à condition que la version complète reste à un clic. La notice actuelle, jugée trop courte par Axel, doit couvrir au minimum : responsable, finalités, base légale, destinataires, durées, droits, réclamation CNIL (Annexe B du L2).
- **Recommandation :** oui, via la liste d'attente existante. Étoffer la notice.

### À reporter dans le L3 si accepté

Lignes à ajouter au tableau des écarts : (A) guidage réduit, (B) installation facultative, (C) T0 : introduction, « pourquoi » par question, accusés neutres, objectif libre, (D) avis sans compte et prévenance via la liste d'attente, notice en deux niveaux.
