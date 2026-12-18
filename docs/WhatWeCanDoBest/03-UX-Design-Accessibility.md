# 03 · UX, direction artistique, mouvement, accessibilité

Limite principale : cet audit n'a **pas lancé l'application ni regardé d'écran**. Les constats viennent du code, des audits UX existants (`docs/audit/2026-12-04-rapport-ux-prototype.md`, `2026-12-13-audit-ui-vitrine-maquette.md`, non relus en détail) et de la matrice CDC. Les fils « UI et motion », « maquette » et « tests navigateur » ont la charge de la vérification en conditions réelles.

## Navigation et architecture de l'information

- **Constat** : web = 16 entrées de menu (`AppNavigation.tsx`), maquette = 5 onglets. Cible du CDC §9.4 : Aujourd'hui, Cercle & Défis, Objectifs & Routine, Bilan, Profil. PR #74 en cours.
- **Fondement** : loi de Hick (le temps de choix croît avec le nombre d'options) et divulgation progressive (Nielsen Norman Group). 5 destinations correspond aussi à la limite usuelle des barres d'onglets mobiles (Apple Human Interface Guidelines, Material). Le 5 n'est pas une loi : ce sont des conventions [N3].
- **À vérifier** : que les anciennes URL redirigent (plan de combler phase 1) et que les tests E2E sont mis à jour.

## Parcours critiques à tester avec de vrais utilisateurs

| Parcours                               | Critère mesurable proposé                                        | Source du critère       |
| -------------------------------------- | ---------------------------------------------------------------- | ----------------------- |
| Première tâche utile après inscription | Valider ou créer une première séance en moins de 2 minutes       | Issue #17               |
| Valider « Fait comme prévu »           | 1 tap, aucune modale                                             | CDC §12                 |
| Activer le plan de secours             | 3 taps maximum                                                   | CDC §12                 |
| Retirer le consentement à l'étude      | Choix clair (supprimer ou garder anonymisé) en moins de 3 écrans | Décision d'Axel, PR #66 |
| Envoyer un retour « Bug ou idée ? »    | Moins de 60 secondes                                             | À valider               |

## Direction artistique et mouvement

- Axel n'est pas attaché au style actuel et veut un système de mouvement global (tokens, FLIP, View Transitions, `prefers-reduced-motion`, 60 FPS). Traité par les fils UI ; non audité ici.
- **Recommandation d'audit** (WWCDB-016) : un seul fichier de tokens de mouvement dans `@myrte/ui`, et une règle de lint ou un test qui interdit les durées et courbes codées en dur dans `apps/*`. C'est le garde-fou qui empêche la dérive.
- Principe à garder : le mouvement explique ou confirme une action ; pas d'animation décorative qui retarde une saisie (seuils de latence).
- Sémantique des couleurs du CDC (vert = Fait uniquement, ambre = adapté, indigo = décalé ou repos, corail = annulé) est un **atout de cohérence** : à protéger par un test sur les tokens.

## Accessibilité

| Point                                                            | Constat                                                                                                                                           | Preuve                           |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Lighthouse accessibilité                                         | 100 sur les écrans mesurés                                                                                                                        | Exécuté (voir DEPLOIEMENT.md §5) |
| Lint                                                             | `eslint-plugin-jsx-a11y` actif ; `@axe-core/playwright` installé                                                                                  | Lu dans le code                  |
| Revue clavier et lecteur d'écran                                 | **Non vérifiée**                                                                                                                                  | Gate P0                          |
| Contrastes en thème sombre                                       | À vérifier (maquette : recette axe en sombre listée comme reste à faire)                                                                          | Mémoire projet                   |
| Cibles tactiles 44 px, focus visible, zoom 200 %, reduced-motion | Annoncés dans le CDC, non testés automatiquement                                                                                                  | Hypothèse                        |
| Conformité RGAA                                                  | Non évaluée ; l'obligation légale de RGAA ne s'applique pas à un projet personnel non commercial, mais le critère WCAG 2.2 AA est visé par le CDC | [N5]                             |

Un score Lighthouse de 100 ne prouve pas la conformité : seule une partie des critères WCAG est détectable automatiquement. Recette manuelle recommandée (WWCDB-014) : parcours clavier seul sur les 5 parcours critiques, VoiceOver iOS et TalkBack Android sur 2 parcours, zoom 200 %, reduced-motion activé.

## États dégradés

Hors-ligne et reprise après erreur sont les points forts (20 fichiers de test hors ligne). À compléter côté maquette : message « simulé, c'est normal » déjà décidé. États vides, chargement et erreur réseau : à passer en revue lors de la recette navigateur.

## Pistes de continuité visuelle

Les approches spatiales ou skeuomorphes (objet de séance qui se déplie en tiroir, transition partagée entre carte du jour et détail) sont pertinentes seulement via View Transitions et FLIP déjà prévus. Pas de recommandation supplémentaire : le gain marginal est faible par rapport au coût, et le mémoire ne l'évalue pas.
