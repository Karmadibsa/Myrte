# Audit UI — Vitrine et maquette Myrte (13 décembre 2026)

- **Branche :** `ui/prototype-v3-audit-refonte` (commit `4449857`, instantané du travail non commité de `main`)
- **Périmètre :** `apps/prototype` (vitrine, 5 onglets, onboarding J0, « Bug ou idée ? », console chercheur) et `packages/ui`
- **Canon anti-slop :** `unslop` `public-2026.11.06-1`, checksum `2ff9cedd3abd8868acb8ea7c4fffa3b32cd6ed6971788ad3aca4a1a8d19ab78f`, sujets `copy`, `interface`, `process` (source distante, aucune liaison détecteur → règles du canon appliquées en **jugement**)
- **Détecteur :** `unslop detect.mjs` 1.0.3

## Vérifications

| Contrôle                                     | Statut   | Preuve                                                                                                                                                                                                                                                       |
| -------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Détecteur sur `apps/prototype/src`           | Exécuté  | 85 signaux : 29 `J-3a` padding serré, 19 `B-1` hex bruts (SVG de `CircleTab`, `StoryCardGenerator`), 15 `J-5` texte < 14 px, 6 `J-4`, 3 `E-5`, 2 `C-6`, 2 `E-8`, 2 `G-5`, 2 `G-6`, 2 `H-1`, 1 `J-10` (pas d'échelle typographique), 1 `J-6`, 1 `B-6a`        |
| Détecteur sur `packages/ui/src`              | Exécuté  | 9 signaux : 4 `E-8` ombres hors système, 1 `DS-2a` (`primitives.css:198`), 2 `J-4`, 1 `J-3a`, 1 `J-5`                                                                                                                                                        |
| Métriques CSS                                | Exécuté  | `prototype.css` 6 111 lignes ; **36 valeurs `font-size` distinctes** (le CDC en prévoit 4 niveaux) ; 13 rayons hors tokens (`10px`, `9px`, `8px`, `6px`) ; 28 `box-shadow` ; 11 `backdrop-filter` ; 160 classes `*card*` ; 53 badges/puces ; 32 `style={{}}` |
| Rendu réel desktop 1440×900 clair + sombre   | Exécuté  | Vitrine, Aujourd'hui, Objectifs, Cercle, Bilan, Profil, Onboarding J0, « Bug ou idée ? », Console chercheur                                                                                                                                                  |
| Rendu réel mobile 375×812                    | Exécuté  | Vitrine, Aujourd'hui, Bilan                                                                                                                                                                                                                                  |
| Clavier, lecteur d'écran, contrastes mesurés | Non fait | Hors de cette passe ; à refaire sur la version refondue                                                                                                                                                                                                      |
| Repère de niveau (projet parallèle cité)     | Non fait | Dossier non identifié sur le disque, nom à confirmer                                                                                                                                                                                                         |

## Verdict

La maquette est **fonctionnellement riche et techniquement saine** (0 erreur console, données fictives cohérentes, logique isolée et testée). **Visuellement, elle n'atteint pas un niveau premium** et ce n'est pas une affaire de détails : le problème est structurel.

1. **Pas de design system réel.** `@myrte/ui` n'expose que 178 lignes de primitives ; tout le reste est écrit au cas par cas dans un CSS de 6 111 lignes. Résultat : 36 tailles de texte, des rayons et ombres improvisés, et la promesse « 100 % réutilisé dans `apps/web` » n'est pas tenue.
2. **Pas d'identité propre.** Violet + fond pierre + Plus Jakarta Sans + cartes blanches arrondies + puces pastel : c'est la grammaire par défaut des SaaS générés. Rien n'évoque le mouvement, le plein air ou le « Plan B » qui est pourtant l'idée signature.
3. **Tout est carte.** Cartes dans des cartes (Bilan, Cercle, Vitrine Sankey, Profil), puces partout : la hiérarchie se perd, l'œil n'a pas de point d'ancrage (`DEC-3`, `DEC-1`).

Une série de correctifs locaux ne changera pas la perception d'ensemble. **Recommandation : refonte globale** (identité → design system dans `@myrte/ui` → écrans), en gardant la logique métier, les données et les parcours.

## Constats

Gravité : P0 bloque l'objectif (retours testeurs crédibles, image pro), P1 dégrade fortement, P2 à corriger dans la refonte.

### P0

- **UI-01 Identité générique.** Palette, typo et composants indistinguables d'un template SaaS ; logo carré violet générique (`ST-13` à vérifier). Aucune image, aucune matière, aucun élément propre au sport ou au « plan B ». Écran : toutes.
- **UI-02 Design system absent à la source.** 36 tailles de police, rayons et ombres hors tokens, 160 variantes de carte. Toute correction d'instance sera défaite à l'écran suivant (`US-004`, `J-10`, `DS-2a`, `E-8`).
- **UI-03 Couleurs sémantiques incohérentes.** Le Plan B est ambre/corail dans la carte Aujourd'hui, indigo dans la liste de la semaine et le Sankey ; le vert sert à « Temps actif », « Volume réalisé » et au nœud « Sans obstacle » alors qu'il est réservé à « Fait » ; les KPI de la console sont colorés par décoration. Le CDC lui-même se contredit (CLAUDE.md : Plan B = ambre ; §13 : Plan B = indigo). **Décision à prendre.**
- **UI-04 Vitrine sans fonction de conversion.** La vitrine doit (a) mener à la maquette, (b) recueillir l'avis, (c) **collecter les e-mails des futurs utilisateurs** : il n'existe aucun formulaire d'inscription à la liste d'attente. Elle ne montre pas non plus l'application (pas de capture ni de téléphone), pas de « comment ça marche », pas de preuve MBA/étude mise en valeur.

### P1

- **UI-05 Niveau 1 non tenu sur mobile.** Aujourd'hui : bandeau J14 + sélecteur Aujourd'hui/Semaine + bande des jours poussent `Valider` à ~75 % de la hauteur. Bilan : 3 lignes de filtres sport avant le premier chiffre.
- **UI-06 Trop d'actions de même poids.** Carte du jour : 1 primaire + Plan B + 5 actions secondaires (Ajuster, Coup de mou, Modifier, Repère, Supprimer) dont une destructive au même niveau (loi de Hick).
- **UI-07 Jargon de chercheur exposé à l'utilisateur.** « A_initial, A_actif » (Bilan), « Repères T0 », « T0 sauté automatiquement », « P01..P15 » (Onboarding), « Point J14 ». Console : `AAL2`, `D4a`, `Volet E` (acceptable côté chercheur uniquement) (`KR-20`).
- **UI-08 Anneaux d'activité trop proches d'Apple.** Trois anneaux concentriques violet/vert/bleu dans Aujourd'hui et Bilan : risque d'originalité et contradiction avec le « sans pression de série ». À remplacer par une visualisation propre à Myrte.
- **UI-09 « Bug ou idée ? » mal priorisé.** La modale affiche d'abord le sélecteur CSS (`div.proto-stack > div.myrte-disclosure`), les coordonnées en pixels et la capture ; le champ de message est sous la ligne de flottaison. La capture d'écran inclut les valeurs saisies dans les champs (prénom, nom), ce qui contredit le « jamais de données personnelles » du CDC §14.
- **UI-10 Onboarding surchargé.** Progression affichée trois fois (`1/4`, onglets d'étapes, « Étape 1/4 ») ; deux cases de consentement serrées en 12 px ; étape « Calme » au nom obscur.
- **UI-11 Barre de prototype envahissante.** Sur mobile elle prend une large part de l'écran ; « Bug / Idée », « Retours » et « Avis » sont trois entrées concurrentes pour un même besoin (donner un retour).

### P2

- **UI-12** Desktop sous-exploité : vitrine sur ~55 % de la largeur, Profil et Objectifs en formulaires d'admin.
- **UI-13** Texte de la vitrine mobile : annonce « le diagramme de Sankey ci-dessous » alors qu'une liste de barres s'affiche (`XP-34`).
- **UI-14** Sankey de la console : la typographie SVG grossit avec la largeur et ne suit plus l'échelle du reste.
- **UI-15** Signaux détecteur restants (padding serré, texte < 14 px, line-height < 1,3, durées > 300 ms, animation de `width/height`) : à résorber via les tokens de la refonte, pas un par un.

## Ce qui est déjà bon

- Logique métier isolée et testée (`analytics/`, `social/`, `state/`), 0 erreur console.
- Ton éditorial non culpabilisant, titres de vitrine forts (« Continuer à bouger quand la semaine déraille. »).
- Séparation compte / étude et Privacy by Design dans le module de retour (masquage e-mails et nombres).
- Aucun dégradé décoratif, aucun émoji d'interface, `prefers-reduced-motion` géré.

## Plans de correction

Aucun plan `plans/NNN-*.md` n'est écrit à ce stade : le choix « refonte globale » ou « correctifs ciblés » est une **décision du propriétaire (REQUIRES-APPROVAL)** qui change la nature de chaque plan. Si la refonte est retenue, les constats UI-02 à UI-15 deviennent les critères d'acceptation des lots de la refonte.

### Décisions demandées

1. Refonte globale (recommandée) ou correctifs ciblés.
2. Couleur du Plan B : ambre (CLAUDE.md) ou indigo (CDC §13).
3. Projet de référence de niveau à regarder (nom exact du dossier).
4. Liste d'attente : Netlify Forms (0 €, consentement explicite, finalité et durée affichées) acceptée comme canal de collecte des e-mails.
