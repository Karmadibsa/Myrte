# Motion Design System de Myrte

Le mouvement est un principe de conception, au même rang que la typographie, la couleur et l'accessibilité. Il vit dans `@myrte/ui` (`packages/ui/src/motion/`) pour que l'app, la maquette et l'admin partagent exactement les mêmes valeurs.

## Ce que le mouvement doit faire

1. **Continuité visuelle.** Un élément qui change d'état, de taille, de place ou de contenu ne disparaît pas pour être remplacé : il glisse, se déplie ou se fond.
2. **Espace cohérent.** Les éléments appartiennent à un même espace : un onglet actif glisse vers le suivant, une feuille monte du bas de l'écran, une carte arrive en s'estompant depuis le bas.
3. **Utile, jamais décoratif.** Une animation confirme un geste, explique un changement ou guide le regard. Aucune ne retarde une action.
4. **Interruptible.** Cliquer deux fois vite, rouvrir une fenêtre qui se ferme, changer d'onglet en plein glissement : l'interface suit toujours le dernier geste.

## Jetons (`motion/motion.css`, miroir TypeScript dans `motion/tokens.ts`)

| Jeton | Valeur | Usage |
| --- | --- | --- |
| `--m-dur-instant` | 90 ms | retour au toucher (appui) |
| `--m-dur-fast` | 160 ms | couleur, bordure, sorties |
| `--m-dur-base` | 260 ms | apparitions, dépliages, ressorts |
| `--m-dur-slow` | 400 ms | feuille modale |
| `--m-dur-page` | 260 ms | navigation entre pages (jamais plus de 300 ms) |
| `--m-ease-standard` | `cubic-bezier(.2,0,0,1)` | un état vers un autre |
| `--m-ease-out` | `cubic-bezier(.22,1,.36,1)` | apparition (démarre vite, se pose) |
| `--m-ease-in` | `cubic-bezier(.4,0,1,1)` | disparition |
| `--m-spring-gentle / snappy / bouncy` | `linear(...)` | ressorts : cartes et feuilles, gestes, validation |
| `--m-dist-sm / md / lg` | 6 / 12 / 24 px | amplitude des déplacements |
| `--m-scale-press` | 0,97 | appui sur un bouton ou un onglet |
| `--m-stagger` | 36 ms | décalage entre éléments frères (8 rangs maximum) |

**Règle : aucune durée ni courbe en dur.** Un nouveau composant lit ces jetons, sinon il est refusé en revue.

## Primitives

| Besoin | Outil |
| --- | --- |
| Un bloc apparaît | classe `m-rise` ou composant `<Reveal index={n}>` |
| Des enfants arrivent l'un après l'autre | classe `m-stagger` sur le parent |
| Un contenu se déplie sans perdre son état | `<Collapse open>` ou `<details>` natif (dépliage animé par `::details-content`) |
| Un élément entre puis sort (fenêtre, menu, message) | `usePresence(open)` + attribut `data-presence` |
| Un élément change de place ou de taille (tri, filtre, réordonnancement) | `flip(root, mutate)` avec `data-flip` sur les éléments suivis |
| Une navigation ou un changement d'écran garde la continuité | `<NavLink viewTransition>` ou `withViewTransition(update)` ; nommer l'élément partagé avec `view-transition-name` |
| Un nombre change | `<AnimatedNumber>` (chiffres à rouleaux) |
| Retour au toucher | classe `m-press` (déjà appliqué à tous les boutons et onglets de l'app) |
| L'en-tête se pose quand la page défile | classe `m-scroll-settle` ; `m-scroll-reveal` pour des blocs qui apparaissent en entrant à l'écran |

Les animations par défilement (`animation-timeline`) et les transitions de vue sont une amélioration progressive : sans prise en charge, l'état change simplement tout de suite.

## Performance

- On n'anime que `transform` et `opacity`. Le dépliage passe par `grid-template-rows` / `interpolate-size`, jamais par une hauteur calculée à la main.
- `flip` mesure puis anime avec l'API Web Animations : pas de recalcul de mise en page pendant l'animation.
- Aucune animation ne bloque un clic : les sorties désactivent `pointer-events`, les entrées n'en retirent pas.
- Les propriétés `will-change` ne sont posées que pendant l'animation, pas en permanence.

## Accessibilité

`prefers-reduced-motion: reduce` supprime tous les déplacements et les échelles (`--m-dist-* = 0`, `--m-scale-* = 1`) et ramène les durées à un fondu court de 80 à 120 ms. Les transitions de vue sont ramenées à 1 ms. `withViewTransition`, `flip` et `usePresence` testent la préférence eux-mêmes.

## Où c'est appliqué dans `apps/web`

- **Navigation** : le trait (ordinateur) ou la capsule (téléphone) de l'onglet actif et la pastille de la sous-page glissent d'un élément à l'autre (transition de vue nommée `nav-tab` et `nav-sub`).
- **Pages** : chaque page arrive en s'estompant et ses blocs se suivent à 36 ms d'intervalle ; les blocs qui apparaissent après un chargement entrent de la même façon.
- **Boutons, onglets, liens d'action** : appui à 0,97 puis retour en ressort.
- **Champs** : la bague de focus s'installe en 260 ms.
- **Messages** (`role=alert` et `role=status`) : ils montent en s'estompant.
- **Fenêtre « Bug ou idée ? »** : voile qui se fond, fenêtre qui se pose en ressort sur ordinateur, feuille qui monte du bas sur téléphone, sortie animée.
- **Accueil** : les trois repères utilisent des chiffres à rouleaux.
- **En-tête** : une ombre apparaît progressivement avec le défilement.

## Contrôle qualité d'un écran

1. Tout changement d'état visible a-t-il une transition (et pas un remplacement brutal) ?
2. Un second geste pendant l'animation reprend-il proprement ?
3. Les valeurs viennent-elles des jetons `--m-*` ?
4. Rien d'autre que `transform` et `opacity` ne bouge ?
5. Avec « réduire les animations » activé, plus rien ne se déplace ?
6. L'écran reste-t-il fluide sur un téléphone modeste (ralentissement CPU ×4 dans les outils du navigateur) ?

## Pour aller plus loin (non fait ici)

- Applications des primitives aux écrans qui possèdent des listes triables ou filtrables (historique, cercle) avec `flip`.
- Même chantier dans `apps/prototype` et `apps/admin` : importer `@myrte/ui/kit.css` suffit pour récupérer les jetons et les classes.

## Principes UX associés

Les principes d'Axel (Hick, Fitts, divulgation progressive, seuils de latence, droit à l'erreur, écrans pleine page) sont dans [`packages/ui/PRINCIPES-UX.md`](../../packages/ui/PRINCIPES-UX.md).
