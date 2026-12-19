# 02 · Stratégie produit, fonctionnalités et analyse métier

## Cœur du produit

Le cœur est : **une séance du jour, un plan de secours, une trace honnête de ce qui s'est passé**. Tout le reste (Cercle, défis, sorties locales, photos, posts) sert l'adhésion mais n'est pas la raison d'être. Le mémoire mesure l'effet du plan de secours, pas celui du réseau social.

## Risque de surfonctionnalité (constat, pas décision)

Le CDC V2 demande 6 formats de défis, sorties locales, posts, commentaires en 3 modes, photos, Bingo, défi communautaire. L'appli réelle n'a aucune de ces tables, et c'est 4 à 5 semaines de travail séquentiel (plan de combler, phase 3).

Deux faits à poser sans rouvrir la décision « tout le CDC » :

- Pour H1 et H2, le social ne mesure rien directement. Il intervient comme variable de contexte (« En solo / À deux / En groupe »).
- Chaque fonction sociale ajoute une surface d'attaque, de modération et de conformité (photos de personnes, commentaires entre non-amis).

**Recommandation** (WWCDB-006) : ne pas supprimer, mais ordonner. Livrer d'abord ce que l'étude utilise (statuts, contrat figé, questionnaires, admin), puis le social par sous-PR indépendantes, avec une échelle de repli écrite à l'avance. Si le 10 février approche, on gèle le dernier palier plutôt que de livrer un palier mal testé.

## Évaluation des fonctionnalités clés

| Fonction                             | Utilité                            | Risque | Commentaire                                                                            |
| ------------------------------------ | ---------------------------------- | ------ | -------------------------------------------------------------------------------------- |
| Plan de secours + conditions du jour | Cœur de H1                         | Faible | Réel, testé                                                                            |
| Statuts Fait +, Repos choisi, Décalé | Nécessaire aux KPI et au Sankey    | Moyen  | Migration touchant des contraintes de `0002` (PR #67)                                  |
| Sankey du Bilan                      | Forte valeur de compréhension      | Faible | Calcul testé ; rendu à tester en navigateur                                            |
| Questionnaires intégrés              | Cœur de la mesure                  | Moyen  | Fenêtres de dates et report « demain » à tester de bout en bout                        |
| Poids                                | Utile à l'objectif B pour certains | Élevé  | Donnée de santé au sens du RGPD, voir [05-Security-Privacy.md](05-Security-Privacy.md) |
| Défis 6 formats                      | Moteur d'adhésion                  | Moyen  | Plafonds 110 % et 115 % du CDC ; moteur de score déjà écrit côté maquette              |
| Posts, commentaires, photos          | Convivialité                       | Élevé  | Modération dans `/moderation` (décision #12) ; photos de personnes                     |
| Sorties locales                      | Convivialité                       | Moyen  | Sans GPS, bon choix                                                                    |
| Bug ou idée ? avec ciblage           | Retours testeurs                   | Faible | Web : modale simple, maquette : ciblage complet                                        |

## Simplification (la meilleure amélioration est parfois une suppression)

Aucune suppression n'est proposée sans validation. Pistes ouvertes à décision :

1. **Fusionner les 3 écrans « bilan » du web** (Historique, Bilans, Tendances) : déjà prévu par la navigation à 5 onglets.
2. **Un seul chemin pour changer une séance** : `SessionPage` (1 375 lignes) et `SessionEditPage` (1 227) portent des logiques proches. À regarder au moment de les toucher, pas avant.
3. **Réduire les réglages de notification** à ce qui est utile en pilote de 7 à 15 personnes. Hypothèse : 3 notifications sobres suffisent (le CDC §8.5 le dit déjà).

## Analyse métier : validité de l'étude

Constats (hypothèses de recherche, à valider avec le directeur de mémoire, pas de verdict scientifique) :

- **Échantillon** : 7 à 15 personnes, recrutées dans le cercle d'Axel. Biais de sélection et de désirabilité sociale probables ; l'effet détecté ne se généralise pas, il s'observe. À écrire dans les limites du mémoire [N6].
- **Définition de H1** : la version « large » a été validée le 18/12 (imprévu tracé = séance annulée ou adaptée, plan B, raison saisie ou report). Elle est **plus inclusive** que la version stricte : une classification changeant après les premières données serait un « researcher degree of freedom ». D'où WWCDB-012 : figer, dater et versionner H1, H2, A_actif, A_initial, M_adapt, D_adapt avant J0, et conserver l'ancienne version dans le journal des décisions.
- **Non-consentants à l'étude** : sans J0, avec accès à l'app, exclus des statistiques (décision d'Axel). Sain pour l'éthique ; à documenter pour que le dénominateur de l'entonnoir reste compréhensible.
- **Exactitude des calculs** : les KPI ont des tests unitaires (`bilan-metrics.test`, `h1-week-start`) et des tests pgTAP côté admin [Lu dans le code]. Reste à croiser un jeu de données fictif avec un calcul manuel indépendant (WWCDB-012).
- **Pertinence pédagogique** : fiches « Comprendre / Le saviez-vous ? » présentes en maquette seulement. Leur contenu est à relire par une personne compétente (éducateur sportif) avant mise à disposition de testeurs réels, car ce sont des affirmations de santé [N6].

## Contradictions entre disciplines

- **Produit vs recherche** : plus de fonctionnalités sociales augmente l'adhésion mais ajoute des variables de confusion dans l'étude. Compromis proposé : le social reste visible, mais l'analyse H1 ne dépend que de signaux déjà tracés par le plan de secours.
- **Motion vs performance** : le Motion Design System demandé (View Transitions, FLIP, 60 FPS) doit rester sous les budgets de la CI (WWCDB-005).
- **Vie privée vs observabilité** : pas de collecte de télémétrie utilisateur ; l'observabilité se limite aux journaux de la plateforme et à un contrôle de disponibilité (WWCDB-010).
