# Design System V3 — Myrte

Système visuel, typographique, chromatique et d’interaction du prototype Myrte (`packages/ui` et `apps/prototype`).

## 1. Identité chromatique — Violet Myrte sur pierre neutre

Le système repose sur une règle stricte de sobriété : **surfaces neutres chaudes (90 %)** et **Violet Myrte chirurgical (10 %)** réservé à l’action principale, aux états sélectionnés, à l’anneau de focus clavier et aux repères identitaires.

### Mode clair (`[data-theme='light']`)

| Rôle                      | Token                    | Valeur    | Contraste vérifié           |
| ------------------------- | ------------------------ | --------- | --------------------------- |
| Fond toile                | `--color-bg-canvas`      | `#f7f6f3` | Pierre d’albâtre neutre     |
| Surface carte             | `--color-bg-surface`     | `#ffffff` | —                           |
| Surface encart / inset    | `--color-bg-subtle`      | `#efede7` | —                           |
| Texte principal           | `--color-text-primary`   | `#16141f` | > 15:1 sur toile/carte      |
| Texte secondaire          | `--color-text-secondary` | `#4a4659` | > 8.5:1                     |
| Texte atténué             | `--color-text-muted`     | `#656075` | > 5.5:1                     |
| **Violet Myrte (Action)** | `--color-brand`          | `#4b2bb8` | ~8.97:1 avec `#ffffff`      |
| Violet survol             | `--color-brand-hover`    | `#3b2099` | —                           |
| Focus clavier             | `--color-focus-ring`     | `#5b3ad6` | Outline `2px`, offset `2px` |

### Mode sombre (`[data-theme='dark']`)

| Rôle                      | Token                | Valeur    | Contraste vérifié                  |
| ------------------------- | -------------------- | --------- | ---------------------------------- |
| Fond toile                | `--color-bg-canvas`  | `#0d0c13` | Encre obsidienne                   |
| Surface carte             | `--color-bg-surface` | `#151320` | Séparation bord `#282438`          |
| Surface encart / inset    | `--color-bg-subtle`  | `#1d1a2b` | —                                  |
| **Violet Myrte lumineux** | `--color-brand`      | `#957bff` | > 5.3:1 sur `#151320` et `#120e24` |
| Texte sur bouton Violet   | `--color-brand-on`   | `#120e24` | > 5.6:1                            |
| Focus clavier             | `--color-focus-ring` | `#b8a5ff` | Outline `2px`, offset `2px`        |

### Couleurs sémantiques (CDC Règle 2 — lecture non punitive)

| État                              | Clair     | Sombre    | Usage exclusif                                 |
| --------------------------------- | --------- | --------- | ---------------------------------------------- |
| Succès (`Fait` / `Fait +`)        | `#0f7a53` | `#34d399` | Séance tenue comme prévu ou dépassée           |
| Adaptation (`Plan B` / `Adaptée`) | `#b45309` | `#f5a14d` | Séance sauvée en format souple ou décalée      |
| Repos / Info                      | `#1d4ed8` | `#60a5fa` | Repos choisi (neutralisé), repère informatif   |
| Alerte (`SOS` / `Annulée`)        | `#c0372b` | `#f87171` | Signal SOS Coup de mou ou annulation constatée |

## 2. Typographie unifiée (`Plus Jakarta Sans`)

- **Police unique auto-hébergée** (`CSP font-src 'self'`, OLF) : variable `Plus Jakarta Sans` (`200..800`) dans `apps/prototype/public/fonts/` (`plus-jakarta-sans-latin.woff2` et `plus-jakarta-sans-latin-ext.woff2`).
- Titre vitrine (`--text-display`) : `clamp(2rem, 1.45rem + 2.4vw, 3rem)`, graisse `750`, tracking `-0.032em`.
- Chiffres et métriques hebdomadaires : `font-variant-numeric: tabular-nums`.
- Zéro emoji Unicode dans l’interface ; iconographie vectorielle cohérente via `@myrte/ui`.

## 3. Mouvement fonctionnel et transitions fluides

- **Transitions de vue (`runViewTransition`)** : encapsulation de `flushSync` dans `document.startViewTransition` pour les passages Vitrine ↔ App, Desktop ↔ Mobile et changements d’onglets, avec routage du focus vers `#main-content`.
- **Ouverture à hauteur intrinsèque** :
  - Accordéons React (`DisclosurePanel` et `.proto-collapse`) animés par `grid-template-rows: 0fr -> 1fr`, `opacity` et `visibility` avec `transition-behavior: allow-discrete`.
  - Éléments `<details className="proto-native-details">` équipés de `interpolate-size: allow-keywords` et `::details-content` sous `@supports`.
- **Préférence utilisateur (`prefers-reduced-motion: reduce`)** : désactivation ciblée des translations, zooms et rotations spatiales tout en conservant les transitions douces de couleur, bordure et opacité (aucun écrasement global de `transition-duration: 0ms`).

## 4. Distillation de la charge cognitive (Site Vitrine & `Aujourd'hui`)

- **Site Vitrine** : héro centré sans badge décoratif ni grilles génériques ; scène interactive produit à 3 onglets (`Plan B en 1 geste`, `Bilan Sankey`, `Cercle proche`) avec démo manipulable sans ouvrir de modal.
- **Écran `Aujourd'hui`** : carte prioritaire épurée à 4 éléments visibles (titre sans étiquette superflue avant validation, 1 ligne de métadonnées, paire `Valider la séance` / `Activer le Plan B` intégrant la description du Plan de secours, et pied discret `Ajuster…` + `Comprendre`).
- **Mobile (`390 px`)** : suppression de la double barre supérieure ; barre d’ancrage basse à 5 libellés courts (`Aujourd'hui`, `Cercle`, `Objectifs`, `Bilan`, `Profil`) dans la zone pouce (`min-height: 48px`).
