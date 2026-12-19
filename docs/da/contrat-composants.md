# Contrat des composants « Myrte calme » (planche du 18 décembre 2026)

Décision d’Axel : rendre les sélecteurs et les écrans plus soignés, dans l’esprit des réglages et des formulaires d’iOS, sans copier Apple (ni icônes, ni polices, ni visuels). Les versions proposées vivent dans `packages/ui/src/kit/` et sont comparées aux versions actuelles sur la page `/planche` de `apps/web`.

## Principes

1. **Calme d’abord.** Fond gris très clair, contenu sur des surfaces blanches arrondies, aucun dégradé ni halo dans les composants.
2. **Listes groupées.** Les choix, les réglages et les champs se rangent dans des groupes arrondis (rayon 12 px), séparés par un filet fin de 1 px qui commence après la marge gauche. Pas de carte dans une carte.
3. **Un seul accent.** Le violet Myrte (`--now`) marque la sélection, le focus et l’action principale. Les couleurs d’état gardent leur sens (vert = fait, ambre = adapté, indigo = décalé ou repos, corail = annulé).
4. **Sélection lisible sans couleur.** Une coche, un rond plein ou un interrupteur porte toujours l’état, la couleur seule jamais.
5. **Typographie.** Corps `--f-body` 16 px (17 px dans les listes), libellés de section en 13 px gris, au-dessus des groupes. Chiffres en `--f-sport` et `tabular-nums`. Grands titres en 28 px gras.
6. **Gestes.** Cibles d’au moins 44 × 44 px. Retour au toucher : léger fond `--dim`, jamais de rebond. Mouvement en `transform` et `opacity`, de 160 à 260 ms, coupé si `prefers-reduced-motion`.
7. **Jetons uniquement.** Couleurs, rayons, durées : variables de `.mv` (`--bg`, `--card`, `--ink`, `--soft`, `--line`, `--off`, `--dim`, `--now`, `--now-line`, `--now-wash`, `--on-now`). Rien en dur, pour que le thème sombre suive seul.

## Familles

| Famille | Fichiers | Remplace |
| --- | --- | --- |
| Choix (liste simple, liste multiple, segmenté) | `kit/choice.*` | `ChoiceChips`, `.q-choice`, `Segmented` |
| Valeurs (curseur, pas à pas, interrupteur) | `kit/value.*` | `ScaleSlider`, `Stepper`, `Switch` |
| Champs et listes (champ texte, zone de texte, ligne de réglage, groupe) | `kit/field.*` | champs de formulaire de `apps/web` |
| Actions et repères (boutons, en-tête, progression, états vides et erreurs) | `kit/action.*` | `.btn`, `.quiet`, `.web-top`, `.q-bar` |

## Mouvement

Le mouvement suit le Motion Design System : voir [motion.md](motion.md). Les durées et courbes viennent des jetons `--m-*`.
