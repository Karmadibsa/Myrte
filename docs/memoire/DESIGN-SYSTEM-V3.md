# Design System V3 — « Myrte Organique & Sport Calme »

Document de référence pour la refonte sur-mesure du prototype et de l’application Myrte (`packages/ui` + `apps/prototype`).

---

## 1. Intention & Positionnement visuel (Anti-Slop IA)

Myrte s’adresse à des adultes autonomes cherchant à maintenir une régularité physique malgré la fatigue et les imprévus. Le langage visuel rompt volontairement avec les codes génériques « SaaS IA » (fonds lavande, boutons violets saturés, empilement de cartes identiques à ombres grises, kickers en majuscules au-dessus des titres) :

- **Monde visuel :** carnet de sport calme et organique — papier pierre chaude, encre carbone teintée de forêt, accents végétaux profonds et cuivre minéral.
- **Règle 60 / 30 / 10 :**
  - **60 %** surfaces calmes et neutres (`#F3F4F1` toile, `#FFFFFF` surface active, `#EAECE6` rail latéral / zones secondaires ; `#0C100F` / `#131917` en thème sombre).
  - **30 %** encre sombre et contours capillaires (`#111916` encre principale, `#424F49` secondaire, bordures `1px solid rgba(17,25,22,0.09)`).
  - **10 %** accent d’identité réservé uniquement aux actions principales et repères d’état (`#14533E` Vert Myrte en clair, `#4CC396` en sombre ; `#9C4807` / `#F0A156` cuivre minéral pour le Plan B et les adaptations).

---

## 2. Typographie auto-hébergée (CSP `font-src 'self'`)

Polices open-source (`OFL`) servies depuis `apps/prototype/public/fonts/*.woff2` via `apps/prototype/src/styles/fonts.css` et préchargées dans `index.html` :

- **Interface & données (`--font-sans`) :** `Plus Jakarta Sans` (graisse variable `200..800`) + `font-variant-numeric: tabular-nums` (`.myrte-tabular`) sur tous les indicateurs chiffrés (`km`, `min`, `%`, barres hebdomadaires).
- **Titres éditoriaux de la Vitrine (`--font-display`) :** `Instrument Serif` (`400` normal & italic), réservée exclusivement au hero du Site Vitrine (`Mode Persuade`) — jamais utilisée dans les labels, boutons ou tableaux de l’application (`Mode Operate`).

---

## 3. Principes UX/UI fondés scientifiquement (Vue sans scroll & Zone du pouce)

1. **Divulgation progressive à 3 niveaux** — _Nielsen (2006) ; Forsey et al. (2025, `10.1177/10648046241273291`)_ :
   - **Niveau 1 :** agir en 3 secondes sans scroller (1 bloc focal `Aujourd’hui`, barre de rythme S4 compacte).
   - **Niveau 2 :** tiroirs d’ajustement (`Adapter`, `Décaler`, `Fait +`, `Repos choisi`, `Coup de mou`) ouverts à la demande sur l’écran courant.
   - **Niveau 3 :** fiches pédagogiques _« Comprendre »_ et fondements repliés dans `DisclosurePanel`.
2. **Limite de mémoire de travail (`4 ± 1` éléments) & réduction de charge extrinsèque** — _Cowan (2001, `10.1017/s0140525x01003922`) ; Sweller (1988, `10.1207/s15516709cog1202_4`)_ :
   - Suppression des grilles de `StatTile` redondantes au profit d’une ligne de rythme hebdomadaire segmentée (`48 px` de haut) et d’un cockpit PC à 2 colonnes (`Séance active` à gauche / `Agenda S4 + SOS` à droite) visible d’un seul coup d’œil sans scroll vertical.
3. **Loi de Hick & Loi de Fitts (Zone du pouce mobile)** — _Hick (1952, `10.1080/17470215208416600`) ; Fitts (1954, `10.1037/h0055392`)_ :
   - Deux choix majeurs immédiats sur la séance du jour (`Fait comme prévu` en CTA primaire plein + `Plan de secours`), les options secondaires étant hiérarchisées en dessous.
   - Sur `Vue Mobile`, cadre centré `390 px` adapté automatiquement à la hauteur d’écran (`min(760px, calc(100vh - 82px))`), cibles ≥ `44 × 44 px`, et barre de navigation basse native (`Aujourd’hui`, `Cercle`, `Routine`, `Bilan`, `Profil`).
4. **Modèle `B = MAP` & Règle Pic-Fin** — _Fogg (2009, `10.1145/1541948.1541999`) ; Kahneman et al. (1993, `10.1111/j.1467-9280.1993.tb00589.x`)_ :
   - Réduction de la friction sur l’action de repli (`Plan B en 1 clic`) et retour apaisant post-séance (ressenti + Story Card partageable).

---

## 4. Règles strictes d’exécution (Phase 2 à suivre)

- **Zéro kicker / eyebrow** au-dessus des titres (`<h1>`, `<h2>`, `<h3>`).
- **Zéro carte imbriquée** et zéro bordure décorative sur un seul côté d’un bloc arrondi.
- **Zéro émoji Unicode** dans l’interface (icônes SVG `@myrte/ui` uniquement).
- **Accessibilité WCAG 2.2 AA** : contrastes textuels ≥ `4,5:1`, `:focus-visible` visible (`scroll-margin-top: 72px`), skip-link clavier, `touch-action: manipulation`, et `prefers-reduced-motion: reduce`.
