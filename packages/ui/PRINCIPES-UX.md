# Principes UX de Myrte

Règles d'Axel pour toute interface Myrte (app, maquette, admin). Elles complètent le [Motion Design System](../../docs/da/motion.md) et le [contrat des composants](../../docs/da/contrat-composants.md). Chaque principe dit ce qu'on fait, la limite à ne pas franchir, et où il s'applique déjà.

## Règle d'ensemble : peu de défilement, des écrans pleine page

- Un écran se comprend en 3 secondes sans défiler : l'essentiel d'abord, le détail à la demande.
- Sur téléphone, le contenu occupe toute la largeur (pas de carte dans une carte, pas de marge latérale inutile) ; la navigation est en bas, l'en-tête reste fin.
- Un bloc vide ou secondaire prend une ligne, pas une carte (ex. un jour sans séance).
- Ce qui est long se range : `<details>` / `<Collapse>` pour l'explication, étapes courtes pour un formulaire, une question par écran pour un questionnaire.
- Sur ordinateur, la largeur sert avant la hauteur : plusieurs blocs côte à côte quand ils sont indépendants.

## I. Comment l'œil et le cerveau décident

1. **Limiter les choix simultanés (Hick, 1952).** 2 à 4 options exclusives côte à côte : contrôle segmenté. Au-delà de 4, ou pour des destinations entières, liste ou menu. _Dans l'app :_ sous-pages de « Aujourd'hui » (3) et « Bilan » (3) ; « Profil » compte 8 pages : défilement horizontal avec bords estompés et page active centrée, à remplacer par une liste de réglages.
2. **Actions fréquentes sous le pouce (Fitts, 1954 ; WCAG 2.5.8).** Cibles ≥ 44 px, navigation principale en bas sur téléphone, 5 onglets maximum avec libellé visible. _Dans l'app :_ barre d'onglets du bas (Aujourd'hui, Cercle, Objectifs, Bilan, Profil).
3. **Divulgation progressive (NN/g).** ≤ 5 choix majeurs au premier niveau ; le reste au clic. Jamais d'action primaire ni de contrainte bloquante cachée. _Dans l'app :_ `<details>` animé, `<Collapse>`, niveaux 1 à 3 du cahier des charges.
4. **Sémiotique et affordances (Peirce, Norman).** Ce qui se touche se voit sans survol ; une étiquette ne ressemble pas à un bouton. Une seule grammaire : bouton plein = valider, bouton discret = autre action, lien souligné = texte, pastille = état (jamais cliquable). Couleur + icône + texte pour chaque état.

## II. Temps, mouvement et contrôle

5. **Seuils de latence (Nielsen, 1993).** < 100 ms : rien ne clignote. 100 ms à 1 s : pas de squelette. > 1 s : squelette fidèle qui réserve la hauteur. Toujours un état vide utile et une erreur avec « Réessayer ». Jamais de spinner plein écran.
6. **Garder ses repères (View Transitions).** Un seul élément partagé à la fois, ≤ 300 ms, courbe `--m-ease-out`, arrêt sous `prefers-reduced-motion`. _Dans l'app :_ le trait ou la capsule de l'onglet actif glisse d'une rubrique à l'autre.
7. **Manipulation directe (Shneiderman).** Un filtre actif reste visible en pastille supprimable, avec le nombre de résultats annoncé (`aria-live`) et « Tout effacer ».
8. **Droit à l'erreur plutôt que modale d'alerte (Norman).** Une action réversible s'exécute et offre 5 secondes pour annuler (bandeau `aria-live`, minuteur en pause au survol et au focus). La modale de confirmation est réservée aux destructions irréversibles.

## III. Données et sincérité

9. **Longueur avant angle (Cleveland et McGill, 1984).** Comparer ou classer = barres alignées sur zéro, jamais d'axe tronqué, pas de camembert au-delà de 3 catégories.
10. **Afficher l'âge d'une donnée.** Un chiffre est daté et peut être actualisé ; l'ancienneté se dit par icône et texte, pas par un point de couleur.
11. **Pas d'interface Potemkine.** Un écran montré est soit une vraie capture, soit un composant réellement utilisable. Les données fictives sont acceptées si elles sont signalées « fictives » et que chaque contrôle fonctionne au clavier, à la souris et au doigt.

## État de mise en œuvre dans `apps/web`

| Principe                                               | État                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------- |
| Écrans pleine page sur téléphone, blocs vides compacts | fait (cette PR)                                               |
| 2, 3, 4, 6                                             | fait                                                          |
| 1                                                      | partiel : « Profil » à transformer en liste de réglages       |
| 5                                                      | à vérifier écran par écran (squelettes ≥ 1 s)                 |
| 7, 8, 10                                               | à appliquer aux écrans concernés (historique, cercle, bilans) |
| 9, 11                                                  | concernent les tendances, la maquette et l'admin              |
