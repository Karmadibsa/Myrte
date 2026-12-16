# Refonte Myrte — Porte 1 : diagnostic et plateforme de marque

Date : 13 décembre 2026 · Branche `ui/prototype-v3-audit-refonte` · Source : `docs/audit/2026-12-13-audit-ui-vitrine-maquette.md`

## On garde

- Toute la logique métier et les règles du CDC V2 : Plan B préparé à l'avance, conditions du jour, lecture non punitive, Amis proches, défis équilibrés, questionnaires conditionnés à `study_opt_in`.
- Les données fictives du Cercle d'Axel (`apps/prototype/src/data/`), les tests, `analytics/`, `social/`, `state/`.
- Les contraintes `[N1]` : WCAG 2.2 AA, RGPD (consentement séparé compte / étude, aucune donnée personnelle dans les retours).
- Le ton éditorial non culpabilisant.

## On refait de zéro

- Identité : logo, palette, typographie, matière.
- Design system `@myrte/ui` (tokens et composants réellement partagés avec `apps/web`).
- Hiérarchie de chaque écran, vitrine comprise (avec liste d'attente).

## Ornière et contraire prévisible

- **Ornière de la catégorie sport** : noir carbone + orange ou jaune fluo, photos d'athlètes en sueur, jauges de performance.
- **Ornière bien-être** : pastels, dégradés doux, illustrations plates de personnages.
- **Ornière actuelle de Myrte** : SaaS violet générique (fond pierre, cartes blanches arrondies, puces pastel).
- **Contraire prévisible** : noir néon « tech ». Écarté aussi.

## Plateforme de marque

1. **Mécanisme singulier** : Myrte prépare une version de secours de chaque séance avant que la semaine ne déraille, puis montre ce qui a été sauvé plutôt que ce qui a été raté.
2. **Public et scène réelle** : adultes en reprise d'activité, 25–45 ans, Lunéville et Nancy. Mercredi 17 h 40, sur le parking du travail, il pleut, le téléphone dans une main. Décision à prendre en 3 secondes : y aller, basculer sur le Plan B, ou se reposer sans culpabiliser.
3. **Ton de voix** : franc, chaleureux, précis. Mots bannis : « booste », « dépasse-toi », « no pain no gain », « échec », « streak », « révolutionnaire ».
4. **Idée directrice commune aux quatre univers** : **la couleur de marque est la couleur du Plan B.** Ce qui distingue Myrte, c'est la séance sauvée : elle porte l'accent. Cela tranche aussi la contradiction du CDC (ambre ou indigo) au profit d'un statut propre.
5. **Codage des états** : chaque état combine couleur + forme + libellé, jamais la couleur seule.

## Les quatre univers explorés

| | Univers | Monde réel d'origine | Grammaire de composition | Typographie |
| --- | --- | --- | --- | --- |
| 1 | **Carnet** | Carnet d'entraînement papier, stylo bille bleu, tampon | Collage éditorial asymétrique | Fraunces + Instrument Sans |
| 2 | **Balise** | Balisage des sentiers peint sur les arbres, topoguide | Index / tableau signalétique | Barlow Condensed + Barlow |
| 3 | **Myrte** | La plante : feuillage persistant, baie bleu-violet, sous-bois au crépuscule | Frontispice sombre + application flottante | Bricolage Grotesque + Hanken Grotesk |
| 4 | **Piste** | Piste d'athlétisme, couloirs, chronomètre | Coquille produit vivante (la vitrine est l'outil) | Archivo (largeur variable) + Fragment Mono |

Chaque univers montre la même vitrine (avec liste d'attente) et trois écrans réels et manipulables : Aujourd'hui, Bilan, Cercle.

## Non couvert par les explorations

Objectifs, Profil, Onboarding J0, questionnaires et console chercheur : ils seront dessinés dans l'univers retenu (porte 5).
