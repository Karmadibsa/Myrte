# Audit Lighthouse et EcoIndex — Myrte (`apps/web` et `apps/prototype`)

Date : 2026-12-18 · Périmètre : build de production locale, lecture seule sur le code · Skill : `qa-perf-observability` (Core Web Vitals, RGESN, zéro donnée personnelle dans les mesures).

## 1. Méthode et statut des preuves

| Élément | Statut | Détail |
| --- | --- | --- |
| Build `vite build` des deux apps, servies par `vite preview` (ports 4173 et 4174) | **Exécuté** | Arbre de travail du 2026-12-18 (changements non commités inclus). Les deux serveurs sont arrêtés. |
| Lighthouse 12 (API Node), profil **mobile par défaut**, throttling **simulé** | **Exécuté** | Chromium Playwright 1243, headless. Une seule passe par page (pas de médiane). |
| Pages connectées | **Exécuté** | Compte de test local, session en `localStorage`, `disableStorageReset: true`. Identifiants non reproduits. |
| EcoIndex | **Exécuté (méthode maison)** | Playwright, viewport 1920×1080, contexte neuf par page, service worker bloqué, chargement complet puis défilement jusqu'en bas. Mesure : éléments DOM (`getElementsByTagName('*')`), requêtes, octets transférés (CDP `encodedDataLength`). Formule et tables de quantiles du projet cnumr/ecoindex **saisies de mémoire, non revérifiées en ligne [N6]**. Le plugin `lighthouse-plugin-ecoindex` n'a pas été essayé. |
| Mesure terrain p75, appareil réel, réseau réel | **Non fait** | Aucun RUM en place. Les valeurs ci-dessous sont des valeurs de labo (**Simulé**). |

Limites à connaître :

- Les valeurs sont servies en HTTP local, avec compression de `vite preview`. Elles ne reflètent ni le CDN Netlify ni les en-têtes de `netlify.toml`.
- Le poids Lighthouse des pages connectées (2 à 47 Ko) n'est pas représentatif. Le service worker du profil persistant servait le cache. Les poids de référence sont ceux d'EcoIndex (contexte neuf).
- Les pages connectées reposent sur une base Supabase locale quasi vide. Les données réelles allongeront les listes et le DOM.
- Le SEO de 45 est attendu : `noindex` volontaire dans la phase de test (voir P3-1).
- La catégorie PWA n'existe plus dans Lighthouse 12. La conformité PWA (manifeste, service worker) n'est donc pas notée.

## 2. Récapitulatif par page (Lighthouse mobile simulé, EcoIndex desktop)

Perf = Performance, A11y = Accessibilité, BP = Bonnes pratiques, SEO. TBT en ms, CLS sans unité. Poids = poids transféré (EcoIndex, cold) en Ko.

| App | Page | Perf | A11y | BP | SEO | LCP (s) | FCP (s) | TBT | CLS | Req. | Poids Ko | DOM | EcoIndex | GES (gCO2e) | Eau (cL) |
| --- | --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --- | --: | --: |
| web | /connexion | 89 | 100 | 100 | 45 | 3,01 | 2,86 | 84 | 0,000 | 5 | 353 | 46 | 93 A | 1,14 | 1,71 |
| web | /inscription | 86 | 100 | 100 | 45 | 3,00 | 2,85 | 203 | 0,001 | 5 | 353 | 47 | 93 A | 1,14 | 1,71 |
| web | /aide | 89 | 100 | 100 | 45 | 3,00 | 2,85 | 68 | 0,011 | 5 | 353 | 69 | 91 A | 1,18 | 1,77 |
| web | /confidentialite | 89 | 100 | 100 | 45 | 3,00 | 2,85 | 53 | 0,027 | 5 | 353 | 64 | 91 A | 1,18 | 1,77 |
| web (connecté) | /accueil | 98 | 100 | 100 | 45 | 1,53 | 1,06 | 0 | **0,088** | 11 | 355 | 101 | 89 A | 1,22 | 1,83 |
| web (connecté) | /semaine | 92 | 100 | 100 | 45 | 1,23 | 1,06 | 81 | **0,171** | 14 | 359 | 149 | 87 A | 1,26 | 1,89 |
| web (connecté) | /objectifs | 99 | 100 | 100 | 45 | 1,22 | 1,06 | 0 | 0,081 | 9 | 355 | 104 | 89 A | 1,22 | 1,83 |
| web (connecté) | /etude | 100 | 100 | 100 | 45 | 1,36 | 1,06 | 0 | 0,054 | 13 | 356 | 80 | 89 A | 1,22 | 1,83 |
| web (connecté) | /suivi/bilans | 83 | 100 | 100 | 45 | 1,22 | 1,06 | 0 | **0,353** | 10 | 355 | 99 | 89 A | 1,22 | 1,83 |
| web (connecté) | /planche | 94 | **96** | 100 | 45 | 1,51 | 1,06 | 3 | **0,152** | 9 | 399 | 464 | **75 B** | 1,50 | 2,25 |
| prototype | / (vitrine) | 96 | **96** | 100 | 45 | 2,48 | 1,82 | 74 | 0 | 6 | 234 | 250 | 85 A | 1,30 | 1,95 |
| prototype | /?v=public (démo) | 96 | **96** | 100 | 45 | 2,46 | 1,80 | 38 | 0 | 6 | 234 | 250 | 85 A | 1,30 | 1,95 |

Lecture des écarts :

- Les LCP de 3,0 s sur les pages publiques de `web` (FCP 2,86 s) sont mesurés à froid, sans cache. Les pages connectées sont plus rapides (1,2 à 1,5 s) car le profil Lighthouse avait le service worker et le cache. Le premier chargement d'un nouveau testeur correspond donc aux lignes publiques.
- Le CLS dépasse 0,1 (seuil « bon ») sur `/semaine`, `/suivi/bilans` et `/planche`. Pour `/accueil` (0,088) et `/objectifs` (0,081), il est sous le seuil mais proche. Le seuil « mauvais » (0,25) est franchi sur `/suivi/bilans`.
- Le poids de 353 Ko vient presque entièrement d'un seul fichier JS (310 Ko gzip) et des polices.
- Le score EcoIndex du prototype est pénalisé par un DOM de 250 éléments (dont environ 107 enfants SVG). Hors enfants SVG, le score serait de 89.
- GES et eau : formules `2 + 2×(50−score)/100` et `3 + 3×(50−score)/100`. Ordre de grandeur uniquement.

## 3. Problèmes classés par gravité

Aucun P0 (rien de bloquant : aucun score Lighthouse sous 83, EcoIndex A sauf `/planche` en B).

### P1 — À corriger avant le test des proches d'Axel

**P1-1. Décalages de mise en page (CLS) sur les pages connectées**
- Mesure : CLS de 0,353 sur `/suivi/bilans`, 0,171 sur `/semaine`, 0,152 sur `/planche`, 0,088 sur `/accueil`. Cela dégrade le score Performance de `/suivi/bilans` (83).
- Éléments en cause (Lighthouse, `layout-shifts`) : `main#main-content` (0,054 sur toutes les pages), `footer.web-foot` (0,095 à 0,098 sur `/semaine` et `/planche`), puis `form` dans `/suivi/bilans` (0,155 et 0,100).
- Cause probable (Lu dans le code, lien causal non prouvé) : l'écran passe de « Chargement… » (`apps/web/src/auth/RequireAuth.tsx:9`, simple `<p role="status">`) au contenu réel, puis des blocs asynchrones s'ajoutent. Sur les bilans, `apps/web/src/pages/WeeklyReviewsPage.tsx:1118` affiche « Chargement des bilans enregistrés… » pendant que le formulaire (`WeeklyReviewsPage.tsx:975`) est déjà rendu. Il glisse quand la liste arrive. Le pied de page (`apps/web/src/app/router.tsx:83`) est repoussé par chaque ajout.
- Correction proposée : réserver la hauteur (squelettes à hauteur fixe ou `min-height` sur `.web-main`), afficher le formulaire et la liste dans un conteneur de taille stable, rendre `<PwaUpdatePrompt />` et `<OfflineSyncStatus />` (`router.tsx:75-76`) en superposition fixe plutôt que dans le flux. Pour `/semaine`, vérifier quels blocs arrivent après le premier rendu.
- Gain attendu : CLS sous 0,1 partout, `/suivi/bilans` d'environ 83 à environ 95+ en Performance. À remesurer.

**P1-2. Un seul bundle JS de 1,11 Mo (312 Ko gzip), aucun découpage**
- Mesure : `dist/assets/index-*.js` 1 111 Ko (311,8 Ko gzip), soit 87 % du transfert d'une page publique. Lighthouse : 240 Ko de JS inutilisé sur `/connexion`, 1 200 ms de gain estimé. FCP à 2,86 s et LCP à 3,0 s sur mobile simulé, au-dessus du seuil de 2,5 s.
- Cause (Lu dans le code) : `apps/web/src/app/router.tsx:7-35` importe statiquement les 29 pages. Aucun `React.lazy` ni `import()` dans `apps/web/src`. Le build avertit déjà (chunk de plus de 500 Ko). `apps/prototype` : 509 Ko (146 Ko gzip), même constat.
- Correction proposée : `lazy()` par route, avec `Suspense` et un squelette de taille stable (voir P1-1). Prévoir un chunk à part pour la planche, l'onboarding, l'étude et le Sankey. Garder dans le bundle d'entrée uniquement la connexion, l'inscription et le shell.
- Gain attendu : environ 150 à 200 Ko gzip en moins sur les pages publiques, LCP et FCP vers 2 s ou moins, EcoIndex `/connexion` vers 95. À remesurer.

### P2 — À planifier

**P2-1. Contraste insuffisant (WCAG 1.4.3, AA)**
- Prototype, bouton principal `.btn.now` : 4,14:1 (`#ffffff` sur `#7d62ff`, 15 et 16 px en gras), sous les 4,5:1. Définition : `packages/ui/src/myrte.css:417-420` (`--now` / `--on-now`). Touche la vitrine et la démo, donc A11y 96.
- Planche `/planche` : 4,37:1 (`#b93a28` sur `#f8dcd6`) et 4,33:1 (`#1f7a52` sur `#d3efe0`), tokens `--st-cancelled` / `--st-done` et leurs `-wash` (`packages/ui/src/myrte.css:23-35`). A11y 96.
- Correction proposée : assombrir légèrement `--st-cancelled`, `--st-done` et le fond de `--now`, puis vérifier avec le validateur de contraste. Ce sont des tokens partagés, il suffit de corriger la source. Le CLAUDE.md du dépôt exige déjà 4,5:1.
- Gain attendu : A11y 100 sur le prototype et la planche. Ces tokens sont aussi utilisés pour les états Fait et Annulé de l'appli, qui échoueraient de la même façon.

**P2-2. La page `/planche` pèse 464 éléments DOM et 399 Ko (EcoIndex B, 75)**
- Cause : page de démonstration du design system, exposée sans condition dans `apps/web/src/app/router.tsx:148` et importée statiquement. Elle ajoute du JS à tous les visiteurs et n'a pas de raison d'être en production.
- Correction proposée : la charger via `lazy()` et la retirer du build de production avec `import.meta.env.DEV`, ou la garder en route non listée dans `apps/prototype`. Point à valider avec le propriétaire : elle sert peut-être aux testeurs.
- Gain attendu : moins de JS livré, un score A sur toutes les pages publiques.

**P2-3. Chaîne de rendu : CSS et script bloquants, polices non préchargées**
- Mesure : `render-blocking-resources` : 600 ms de gain estimé (CSS de 15 Ko et `registerSW.js`). Les pages publiques de `web` affichent un FCP de 2,86 s.
- Cause : `apps/web/index.html` n'a aucun `<link rel="preload">` pour les polices, alors que `apps/prototype/index.html` en a pour `hanken.woff2` et `barlow-condensed-700.woff2`. Les trois `@font-face` (`apps/web/src/styles/global.css:2-21`) n'utilisent que `font-display: swap`, ce qui est correct.
- Correction proposée : précharger `hanken.woff2` (35 Ko) dans `apps/web/index.html`, comme dans le prototype. Charger `registerSW.js` en différé. Vérifier que `barlow-condensed-800.woff2` est vraiment utilisé (22 Ko) et sinon le retirer, par sobriété.
- Gain attendu : de l'ordre de 100 à 300 ms de FCP, à remesurer.

**P2-4. Contrôle de l'effet de la compression sur `/semaine`**
- Mesure : `uses-text-compression` à 0,5 sur `/semaine` seulement.
- Cause : non établie. Probablement une réponse locale non compressée. À vérifier sur le déploiement Netlify avant de conclure [N6].

### P3 — Amélioration

**P3-1. SEO à 45 (`noindex`, pas de `robots.txt`, pas de meta description)**
- Cause : `<meta name="robots" content="noindex,nofollow,noarchive">` dans `apps/web/index.html:7` et `apps/prototype/index.html:7`, et en-tête `X-Robots-Tag` dans `netlify.toml`. C'est un choix de la phase de test, cohérent avec une appli de recherche privée. Aucun `robots.txt` dans `apps/web/public` ni `apps/prototype/public`.
- Correction : aucune pour l'appli. Pour la vitrine du prototype, décider avant toute ouverture publique : retirer le `noindex`, ajouter une meta description et un `robots.txt`. Une page non indexable est volontaire, donc ne pas la compter comme défaut.

**P3-2. Source maps (`valid-source-maps`, 0) et CSS inutilisé (12 Ko)**
- Mesure : audit en échec sur toutes les pages. 12 Ko de CSS inutilisé sur les pages publiques.
- Correction : sans impact utilisateur. Renoncer à des source maps de production est un choix valable, à documenter.

**P3-3. TBT de 203 ms sur `/inscription`** (mobile simulé), seuil « bon » à 200 ms. Une seule passe : à confirmer sur 3 passes avant d'agir. Probable lien avec l'initialisation de `react-hook-form` et `zod` dans le bundle d'entrée, ce que P1-2 réduirait.

**P3-4. Prototype (`apps/prototype`) : 509 Ko et 250 éléments DOM, dont 107 enfants SVG**
- Le score A est correct. Un sprite SVG ou des icônes en `<use>` réduiraient le DOM sans changer l'affichage. Gain faible, à traiter après P1 et P2.

## 4. Les 5 corrections les plus rentables

1. **Découpage par route (`React.lazy`)** dans `apps/web/src/app/router.tsx` (P1-2) : environ 150 à 200 Ko gzip économisés, LCP public vers 2 s.
2. **Réserver la place des blocs asynchrones** (squelettes, `min-height`, bannières en superposition) (P1-1) : CLS de 0,35 à moins de 0,1, Performance de `/suivi/bilans` de 83 à environ 95.
3. **Assombrir les tokens `--now`, `--st-done` et `--st-cancelled`** dans `packages/ui/src/myrte.css` (P2-1) : A11y à 100 partout, d'un seul changement partagé.
4. **Précharger la police Hanken** dans `apps/web/index.html` (P2-3) : gain d'une ligne, FCP en baisse.
5. **Sortir `/planche` du build de production** (P2-2) : moins de JS et un DOM allégé.

## 5. Ce qui n'a pas pu être mesuré

- Aucune mesure terrain p75 (LCP, INP, CLS) : pas de RUM. **INP n'est pas mesurable en labo Lighthouse.** TBT sert de substitut, **Simulé**.
- Pas de passage sur appareil mobile réel ni sur réseau réel, pas de test derrière le CDN Netlify (en-têtes de cache, Brotli, HTTP/2).
- Pas de médiane sur plusieurs passes : chaque valeur vient d'une seule exécution.
- Pages non couvertes : `/mentions-legales`, `/cgu`, `/profil`, `/cercle`, `/suivi/historique`, `/suivi/tendances`, `/onboarding`, `/etude/questionnaire`, les réglages, `apps/admin`, et les parcours internes de la démo prototype (seule l'entrée a été mesurée).
- Aucune donnée volumineuse : base locale presque vide, donc pas de mesure du DOM ni du temps de rendu avec un historique réel (liste de séances, Sankey chargé).
- Mode sombre, mouvement réduit, mode hors ligne et mise à jour du service worker non audités.
- Tables et formule EcoIndex à confirmer sur le dépôt cnumr/ecoindex (écart possible de quelques points).
- Les fichiers bruts (JSON Lighthouse par page, `eco.json`) sont dans le dossier temporaire de session et ne sont pas versionnés.
