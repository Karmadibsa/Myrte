# CLAUDE.md — Guide de référence et instructions d’exécution pour Claude (Myrte V2)

## 1. Source de vérité absolue avant toute modification

Myrte a franchi le jalon du **Livrable 2 MBA2 EPITECH** (novembre 2026). Avant d’écrire du code, une maquette HTML ou une migration SQL, lis impérativement :

1. **`docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`** : **la spécification fonctionnelle, scientifique, UX/UI et RGPD de référence (Sections 1 à 16)**. Toutes les règles métier, les 5 onglets, les questionnaires dynamiques intégrés (`J0`, `J14–J18`, `J28–J32`, `J42+`, `Volet E`), la divulgation progressive en 3 niveaux, les 10 règles UX/UI (inspirées de Banko), le diagramme de Sankey, le module visuel **« Bug ou idée ? »** et le jeu de données fictives vivantes (_Le Cercle d’Axel_) y sont spécifiés en détail.
2. **`docs/memoire/PROTOCOLE-4-SEMAINES.md`** : le résumé du protocole expérimental sur 4 semaines continues (`J1 à J28`) et des règles de décision exclusives pour `H1` et `H2`.
3. **`docs/development/LOCAL-GATE.md`** : les procédures de recette technique locale (`pnpm check`, `pnpm test:db` pgTAP, `pnpm test:e2e`).

---

## 2. Posture d’ingénierie attendue

- **Respecte le Cahier des Charges V2 tout en gardant un esprit critique constructif :** si tu identifies une amélioration ergonomique, technique ou d’accessibilité qui sert mieux l’utilisateur, explique-la clairement (1. Ce que tu proposes, 2. Pourquoi c’est meilleur, 3. Impact sur l’existant).
- **Gouvernance GitHub stricte (zéro push direct sur `main`) :**
  - `main` = branche stable de référence (mise à jour uniquement par PR depuis `dev`).
  - `dev` = branche d’intégration continue.
  - Travaille toujours sur une branche courte issue de `dev` nommée selon la convention :
    - `feat/<issue>-<slug>`
    - `ui/<issue>-<slug>`
    - `fix/<issue>-<slug>`
    - `db/<issue>-<slug>`
    - `docs/<issue>-<slug>`
  - Ouvre une Pull Request vers `dev` en remplissant la checklist de `.github/PULL_REQUEST_TEMPLATE.md`.

---

## 3. Ordre d’exécution de la Phase V2 (Étape 2 → Étape 3)

### Priorité immédiate (Étape 2) : Prototype interactif (`apps/prototype` + `@myrte/ui`), Site Vitrine & « Bug ou idée ? » sur Netlify

Nous avons décidé de **ne plus passer par Figma** et de construire directement une **mini-application prototype interactive React 19 / Vite (`apps/prototype`) partageant directement le Design System réutilisable `@myrte/ui` (`packages/ui`)**, déployable sur Netlify (`netlify.prototype.toml` avec `Netlify Forms`) et lançable en local en 1 double-clic (`scripts/launch-prototype.bat`). Ainsi, **100 % des tokens CSS, icônes SVG et composants UX** testés sur téléphone et PC par les proches d'Axel seront réutilisés directement dans `apps/web` lors du branchement Supabase V2 :

1. **Double affichage PC & Mobile intégré :**
   - Barre supérieure de contrôle sur PC permettant de basculer en 1 clic entre :
     - **`[ Vue Ordinateur (Desktop large) ]`**
     - **`[ Vue Smartphone (Cadre mobile 390×844 interactif centré) ]`**
   - Sur un vrai smartphone, l’application s’affiche nativement en plein écran mobile-first.
   - Sélecteur de persona en direct : **`Axel (4 séances/sem.)`**, **`Prisca (Ami proche ★, 2–3 séances/sem.)`**, **`Stéphane (Collègue, horaires chargés & plan de secours)`**, **`Nouvel inscrit (Parcours J0 & Questionnaire T0)`**, et **`Admin Chercheur (apps/admin)`**.
   - Switch **Thème Clair / Sombre**.
2. **Site Vitrine intégré en entrée :**
   - Page vitrine élégante présentant Myrte (_« Bouger à son rythme. Observer, comprendre, ajuster. »_), l’ancrage scientifique MBA2 EPITECH, un aperçu visuel du diagramme de Sankey et des défis équilibrés, et les boutons **`[ Explorer la démo interactive ]`** / **`[ Tester en Vue Smartphone ]`**.
3. **Divulgation Progressive en 3 niveaux (Nielsen, 2006 ; Forsey et al., 2025) & Les 10 Règles UX/UI (Section 12 du CDC V2) :**
   - **Niveau 1 (Comprendre & Agir en 3 secondes) :** 3 à 5 indicateurs clés maximum en haut d’écran, carte de la séance du jour avec **1 seul bouton primaire plein** (`[ Fait comme prévu ]` en 1 clic sans modale bloquante) et boutons secondaires sobres (`[ Activer mon plan de secours ]`, `[ Adapter ]` en 3 taps max avec fusion Conditions/Pourquoi sans doublon, `[ Décaler ]`, `[ SOS Coup de mou ]`).
   - **Niveau 2 (Identifier & Ajuster en tiroir fluide) :** sélection en 1 tap des conditions du jour (_Météo, Retard travail, Fatigue, Légère gêne_), type d’adaptation, contrefactuel d’annulation évitée et _Feeling Scale_ (`-5 à +5`).
   - **Niveau 3 (Approfondir à la demande — Vue Comprendre) :** bouton discret **`[ Comprendre / Le saviez-vous ? ]`** sur les séances/étiquettes ouvrant la fiche repère pédagogique par sport (`Course à pied / Trail` pour EF, Fractionné, Sortie longue, ou `Tous sports` pour Renforcement et Progressivité) sans encombrer la vue d’action.
   - **Respect strict des 10 règles UX/UI (§12.2 du CDC V2) :** marque **Violet Myrte (`#4727A8` / `#6F4EE8`)** et **couleurs sémantiques strictes** (Vert Émeraude réservé exclusivement à `Fait / Succès`, Ambre pour `Adapté / Plan B`, Indigo pour `Décalé / Comprendre / Repos`, Corail pour `Annulé / SOS`), grille typographique (`26–30px / 20–22px / 15–16px / 13–14px`, chiffres `tabular-nums`), échelle d’espacement `4/8/16/24/32 px`, **icône SVG + libellé explicite** (zéro émoji Unicode), contrastes WCAG $\ge 4,5:1$, cibles tactiles $\ge 44 \times 44\text{ px}$ et transitions fluides (`cubic-bezier`, respectant `prefers-reduced-motion`).
4. **Diagramme de Flux / Sankey interactif en SVG dans l’Onglet `Bilan` (Section 13 du CDC V2) :**
   - Visualise en 3 colonnes le flux des séances du mois (horizontal sur Desktop, vertical/compact sur Mobile `390 px` pour éviter tout scroll horizontal) :
     `Colonne 1 : Séances prévues au contrat initial (+ Séances spontanées)` $\longrightarrow$ `Colonne 2 : Créneau normal vs Imprévus (Météo, Retard travail, Fatigue, Gêne)` $\longrightarrow$ `Colonne 3 : Maintenues (Vert) / Sauvées par Plan de secours ou Décalées (Indigo) / Adaptées (Ambre) / Repos choisi (Ardoise) / Annulées (Corail)`.
   - Cliquer sur un flux du Sankey filtre les séances correspondantes en dessous.
   - Complété par les 3 graphiques du Bilan : barres hebdomadaires `S1 → S4`, courbes d’évolution des objectifs `J0 → J14 → J28` (caps sportifs, repère sur 10, poids kg et mensurations cm), et comparaison `En solo` vs `À deux` vs `En groupe (Blablarun)`.
5. **Module fonctionnel « Bug ou idée ? » avec sélection visuelle d’élément et Netlify Forms (Section 14 du CDC V2) :**
   - Parcours obligatoire : **`[ Bug ou idée ? ]` → 1. Mode sélection visuelle sur l’écran (contour `#F08A24` au survol/toucher, clic intercepté sans déclencher l’action, bouton `[ Pas d’élément précis ]`, annulation `Échap`) → 2. Formulaire léger affichant le chemin de l’élément (`Écran → Zone → Élément`), choix `Un bug` ou `Une idée`, titre court, message principal en bas et accordéon optionnel `Préciser` → 3. Capture uniquement du contexte d’interface non sensible (`Privacy by Design` : jamais de données personnelles saisies) → 4. Écran d’aperçu et confirmation explicite.**
   - **Envoi réel sur Netlify (`0 €`) :** formulaire HTML `data-netlify="true" name="myrte-feedback"` soumis en `fetch('/', { method: 'POST', ... })` + sauvegarde locale dans `localStorage` avec export JSON.
6. **Couverture complète des fonctionnalités V2 et du jeu de données fictives vivantes (« Le Cercle d’Axel », Section 15.2 du CDC V2) :**
   - Mettre en scène **Axel, Prisca (`Ami proche ★`), Marie, William, Samuel, Vincent, Gérôme, Matis, Florian, Océane, Mathieu, Maëllia, Stéphane, Thomas, Maxime** et le groupe **Lun&Run / Blablarun Lunéville**.
   - Couvrir les 5 onglets utilisateur + le parcours d’onboarding `J0` (avec dissociation compte / double consentement étude `study_opt_in` : si décoché, saut automatique de `T0`) + un aperçu des questionnaires dynamiques `J0`, `J14`, `J28` et `Volet E` (30 s d’inactivité) + une vue de démonstration du **Dashboard Chercheur (`apps/admin`)** (entonnoir, Sankey de groupe, classement automatique `H1` en 4 catégories exclusives et décomptes `H2` par mécanisme).

---

### Étape suivante (Étape 3 — après retours sur le Prototype HTML) : Branchement React 19 / PWA / Supabase PostgreSQL & RLS V2

Une fois la maquette HTML validée par Axel et ses pré-testeurs :

1. Appliquer le Design System V2, la divulgation progressive, le diagramme de Sankey et le module « Bug ou idée ? » dans `apps/web` et `apps/admin`.
2. Créer les migrations SQL Supabase V2 (après `0099`) et leurs tests `pgTAP` couvrant :
   - les 7 sports + étiquettes personnalisées (`custom_tags`),
   - le créneau de secours pré-configuré (`backup_slot`) et les conditions du jour (`weather`, `late_work`, `fatigue`, `mild_discomfort`),
   - les 3 catégories d’objectifs (incluant le repère personnalisé sur 10 et le suivi privé facultatif du poids `kg` et des mensurations `cm`),
   - les 6 formats de défis équilibrés (plafonds `110 %` en coopératif et `115 %` en duel relatif, mode _Équipe contre Équipe_, _Bingo 5 cases_, _Défi Communautaire Coopératif global_),
   - les sorties collectives locales par sélection manuelle de ville et rayon en km (sans GPS),
   - les posts libres, photos compressées en `WebP` ($\le 100\text{ Ko}$) et commentaires (modes `salon`, `cloisonné`, `privé pour l’auteur`),
   - les questionnaires dynamiques intégrés (`J0`, `J14–J18`, `J28–J32`, `J42+`, `Volet E`) conditionnés à `study_opt_in = true`,
   - la table `feedback_reports` pour le module « Bug ou idée ? » et les 4 e-mails transactionnels sobres.
3. Exécuter et valider la gate locale complète (`pnpm check`, `pnpm test:db`, `pnpm test:e2e`, `pnpm test:e2e:admin`).
