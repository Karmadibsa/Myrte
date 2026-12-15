# Rapport d'Audit 360° & Anti-Slop IA — Maquette & Site Vitrine Myrte

- **Date :** 2026-12-04
- **Commit SHA / État Git :** `dbdf461f84708acbbde79de7321f81ae82a03f6a` (`main` · arbre propre au démarrage de l'audit)
- **Environnement :** Windows · Node `v22.14.0` · `pnpm 12.9.1` · Vite `8.4.0` · TypeScript `6.0.3` · Vitest `5.0.3`
- **Profil appliqué :** Web / SaaS + PWA Local-First (`.agents/profile.md` · rigueur `stricte`, budget `0 €/mois`, données sensibles `personnelles`, WCAG 2.2 AA / RGAA 4.1.2)
- **Fiches lues (`~/.claude/skills/` & suite locale) :**
  - `full-project-audit` : `references/00-methodologie-audit-gravite.md`, `references/01-grille-inspection-multi-domaine.md`, `references/02-template-rapport-remediation.md`
  - `ux-ui-design` : `references/00B-registre-central-regles.md`, `references/07-anti-patterns-et-anti-slop.md`
  - `ux-art-direction` : `references/06-direction-artistique-logos-refs.md`
  - `ux-feedback-module` : `SKILL.md`, `references/08-bug-ou-idee-feedback-contextuel.md`
  - `ux-dataviz-admin` : `references/10-graphiques-decisionnels.md`
  - Plugins & guides complémentaires : `impeccable` (`critique.md`, `audit.md`, `craft-floor.md`), `netlify-forms/SKILL.md`, `modern-web-guidance` (`dialog`, `persistent-top-layer-ui`)
- **Vérifications réellement exécutées (avant remédiation) :**
  - `.\node_modules\.bin\vitest.cmd run --dir apps/prototype` : **8/8 fichiers, 42/42 tests `PASS`** (`1,72 s`)
  - Métriques statiques CSS/TSX sur `apps/prototype/src/` : `5 216` lignes dans `prototype.css`, `25` couleurs `#hex` codées en dur, `24` `box-shadow`, `5` dégradés CSS, `11` `backdrop-filter`, `10` valeurs `z-index` ad hoc (`1` à `1200`), `44` badges/pills, `28` `style={{}}`, `0` `<div onClick>`, fuite `"d3-sankey"` dans `SankeyChart.tsx` & `ShowcaseLanding.tsx`
  - Inspection navigateur en direct (`http://127.0.0.1:5176/` & `/?admin=1`) en Desktop `1440×900` (Clair/Sombre) et Mobile `390×844` (Clair) sur Vitrine, `Aujourd'hui`, `Objectifs`, `Cercle`, `Bilan`, `Plus → Profil`, `Nouvel inscrit J0` et `Admin` : **`0` erreur console**, débordement page `0 px`, mais barre haute mobile `141 px` (`+73 px` en bas = `214 px`), `4 à 16` cibles `< 44 px`, et débordement horizontal du Sankey sur Vitrine mobile (`3. Issue r…` tronqué)
  - `node scripts/static-audit.mjs` : **échec attendu en environnement local** (`- .env: real environment file must never be committed` — `.env` généré localement pour Supabase Docker et bien ignoré par `.gitignore`)
- **Limites de l'audit (Non vérifié dans cette passe) :**
  - Recette SQL/Docker (`pnpm test:db`) et Playwright E2E complets (`pnpm test:e2e`) sur `apps/web` non rejoués dans cette session (dernier passage complet documenté dans `docs/audit/2026-11-27-audit-complet-volets-restants.md`).
  - Déploiement réel en ligne sur `myrte-app.axel-momper.fr` (réception réelle Netlify Forms côté serveur Netlify) : `Simulé` en local via serveur de test, à valider au premier déploiement Netlify.
  - Parcours complet clavier uniquement & lecteur d'écran NVDA/VoiceOver sur la maquette : inspection partielle (`role`, `aria-label`, focus-visible lus dans le code et l'arbre DOM).

---

## 1. Synthèse

- **Points forts :**
  1. **Direction éditoriale déjà posée et calme :** fond pierre chaud (`#F7F6F3`) / anthracite sobre (`#0F0E14`), bordures fines `1px`, zéro erreur console (`0`), `SankeyChart` lisible au-dessus de la ligne de flottaison Desktop dans `Bilan` (`y = 424 px`), et `AdminDashboard` bien dimensionné (`1 320 px` utiles sur Desktop).
  2. **Séparation stricte compte / étude et socle tokens `@myrte/ui` :** `packages/ui/src/tokens.css` pose déjà une base propre (`prefers-reduced-motion`, palettes alternatives `Forêt / Ardoise / Argile`, `accent-color`, `:focus-visible`).
  3. **Module « Bug ou idée ? » déjà avancé sur l'aspect Privacy by Design :** masquage d'e-mails/nombres, capture contextuelle sans aspiration des champs utilisateur, garde sur `Échap` quand un texte est saisi.
- **Priorités (`P0` / `P1`) :**
  - **`P0` Mobile First (`AUD-33`, `AUD-34`, `AUD-35`) :** la barre prototype mobile occupe `141 px` sur 3 lignes (`214 px` avec les onglets bas = `25,4 %` de l'écran), plusieurs boutons/filtres/puces tombent entre `32` et `40 px` (`< 44 px`), et le Sankey de la Vitrine mobile déborde horizontalement à droite.
  - **`P1` Premium & Anti-Slop (`AUD-36`, `AUD-37`) :** cartes imbriquées dans des cartes (`Bilan → Suivi étude`, `Vitrine Sankey`, `Cercle`), `25` couleurs `#hex` brutes et `5` dégradés résiduels dans `prototype.css`, `10` niveaux de `z-index` non normalisés, et colonnes `1 022 px` étirées sur `Cercle` et `Profil` Desktop.
  - **`P1` Feedback « Bug ou idée ? » (`AUD-38`) :** aucun enregistrement local sur disque sans Netlify, `Mes retours (N)` absent de la barre haute, manque `public/__forms.html` pour Netlify Forms SPA, et lacunes vs Fiche `08` (`QA-02` `MutationObserver` `<dialog open>`, `QA-05` « Changer d'élément », `QA-13` export `.zip` + copie Markdown, `QA-15` diagnostics runtime auto-collectés).
- **Comptage :** `P0 : 3` · `P1 : 3` · `P2 : 4` · `P3 : 0`

---

## 1 bis. Couverture (obligatoire — Profil Web / SaaS + PWA Local-First + Bloc G)

| Contrôle      | Statut                    | Preuve ou raison                                                                                                                            | Constats liés                |
| :------------ | :------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------- |
| `CHK-GOV-01`  | Lu dans le code           | `README.md:83-100` & `scripts/launch-prototype.bat` (`README` mentionne encore des compteurs pré-livraison L2)                              | `AUD-41`                     |
| `CHK-GOV-02`  | Lu dans le code           | `docs/HANDOFF.md` & `docs/memoire/README.md` synchronisés au `2026-12-03/04` ; `README.md` racine à rafraîchir                              | `AUD-41`                     |
| `CHK-GOV-03`  | Exécuté                   | `git ls-files` : script temporaire `verif_plagiat.py` toujours suivi à la racine ; `.env` ignoré par `.gitignore`                           | `AUD-41`                     |
| `CHK-GOV-04`  | Lu dans le code           | Alignement vocabulaire L2 (`Plan B`, `Repos choisi`, `Amis proches`) OK sauf fuite technique `"d3-sankey"`                                  | `AUD-40`                     |
| `CHK-SEC-01`  | Lu dans le code           | Scan grep + `0` secret dans `apps/prototype/src/` ; `.env` non versionné (`git status --short` clean)                                       | —                            |
| `CHK-SEC-02`  | Lu dans le code           | `feedback-types.ts:606-643` valide longueur et anonymise `[adresse]` / `[nombre]` ; `public/__forms.html` manquant pour Netlify SPA         | `AUD-38`                     |
| `CHK-SEC-03`  | Exécuté                   | `0` usage `dangerouslySetInnerHTML`/`innerHTML` ; `netlify.prototype.toml` CSP stricte (`frame-ancestors 'none'`)                           | —                            |
| `CHK-ARC-01`  | Lu dans le code           | Logique pure isolée dans `analytics/bilan-metrics.ts`, `social/challenge-scoring.ts`, `state/prototype-store.ts`                            | —                            |
| `CHK-ARC-02`  | Lu dans le code           | `prototype.css` (`5 216` lignes) et `CircleTab`/`FeedbackWidget`/`TodayTab` (`1 264–1 389` lignes) à modulariser                            | `AUD-42`                     |
| `CHK-DAT-01`  | Exécuté                   | Tests `bilan-metrics.test.ts` & `prototype-store.test.ts` (`42/42` PASS) ; dates/ratios entiers cohérents                                   | —                            |
| `CHK-DAT-02`  | Lu dans le code           | Export/purge JSON présents dans `localStorage`, mais aucun enregistrement disque local automatique ni archive `.zip` complète               | `AUD-38`                     |
| `CHK-DAT-03`  | Lu dans le code           | Dissociation `studyOptIn`, masquage capture (`FeedbackWidget`), anonymisation e-mails/tél., export JSON RGPD                                | —                            |
| `CHK-UX-01`   | Exécuté                   | Inspection live Light/Dark : cartes imbriquées, `#hex` bruts, 5 dégradés, colonnes Desktop `Cercle`/`Profil` étirées, jargon `OnboardingJ0` | `AUD-36`, `AUD-37`, `AUD-40` |
| `CHK-UX-02`   | Lu dans le code + Exécuté | États vides et chargements présents (`Suspense role="status"`), garde `Échap` validée dans `FeedbackWidget`                                 | —                            |
| `CHK-UX-03`   | Exécuté                   | `0` `<div onClick>`, `0` erreur console, focus visible, mais manque `MutationObserver` `<dialog open>` pour le picker `Bug / Idée`          | `AUD-38`                     |
| `CHK-UX-04`   | Exécuté                   | `390×844` live : barre haute `141 px`, cibles `32–40 px < 44 px`, Sankey Vitrine mobile clippé horizontalement                              | `AUD-33`, `AUD-34`, `AUD-35` |
| `CHK-QA-01`   | Exécuté                   | `vitest run --dir apps/prototype` : `42/42` tests PASS                                                                                      | —                            |
| `CHK-QA-02`   | Exécuté + Lu              | Lazy loading des onglets (`AppShell.tsx:31-42`), images WebP, mais bundle principal à vérifier après ajouts et `prototype.css` monolithique | `AUD-42`                     |
| `CHK-QA-03`   | Exécuté                   | Aucune PII dans les journaux console (`0` erreur) ; ring-buffer erreurs/réseau absent du diagnostic « Bug ou idée ? »                       | `AUD-38`                     |
| `CHK-PRD-01`  | Exécuté                   | Adéquation CDC V2 vérifiée ; opportunité d'anneaux synthétiques inspirés d'Apple dans `Aujourd'hui` & `Bilan` sans pression de série        | —                            |
| `Bloc G (IA)` | Exécuté                   | Inventaire navigation, coûts en clics, doublons `Plus` vs `Profil`, absence `Mes retours` en barre haute                                    | `AUD-38`, `AUD-39`           |

- **Reste à faire (lignes Non fait / Simulé) :**
  - Validation réelle de réception `Netlify Forms` (`myrte-feedback` et `myrte-prototype-avis`) : **Simulé** en local, à exécuter au déploiement sur `myrte-app.axel-momper.fr` après activation de _Forms → Form detection_ dans Netlify.
  - Recette `pnpm test:db` & `pnpm test:e2e` sur `apps/web` : **Non fait** dans cette passe dédiée au prototype (hors périmètre immédiat avant portage V2).

### Bloc G — Architecture de l'information (Audit de navigation)

- **Inventaire des entrées visibles :**
  - **Barre prototype haute :** `Vitrine`, `Application`, `PC | Mobile` (en mode App Desktop), sélecteur `Persona` (`Axel`, `Prisca`, `Stéphane`, `Nouvel inscrit`), bouton thème Clair/Sombre, `Bug / Idée`, `Avis`. _(Absent : raccourci direct `Mes retours (N)`)._
  - **Navigation principale App (5 entrées) :** `Aujourd'hui`, `Objectifs`, `Cercle`, `Bilan`, `Plus`.
  - **Menu `Plus` (6 entrées) :** `Profil d'Axel`, switch `Cloisonné`, switch `Participation étude`, `Exporter (.json)`, `Mes retours (N)`, `Profil & réglages`, `Réinitialiser démo`.
- **Doublons & orphelins constatés :**
  - `Cloisonné`, `Participation étude`, `Exporter (.json)` et `Mes retours` apparaissent **à la fois** dans `Plus` et dans `Profil & réglages`.
  - `Mes retours (N)` est introuvable sur la barre haute de la Vitrine (caché à l'intérieur de la modale `Bug / Idée`).
  - `Bilan → Suivi étude` empile un 3e niveau d'onglets (`Point J14 / Bilan J28 / En cas de pause`).
- **Coût des 4 tâches fréquentes (depuis `Aujourd'hui`) :**
  1. Valider la séance du jour : **1 clic** (`Valider`).
  2. Activer son Plan B : **1 clic** (`Plan B` sur la carte séance) ou **2 clics** via tiroir.
  3. Encourager un proche en coup de mou : **3 actions** (`Cercle` → saisie message → `Envoyer`).
  4. Consulter son flux Sankey dans `Bilan` : **1 clic** (`Bilan`).
- **2 options de simplification navigation (Bloc G) :**
  - **Option 1 (Recommandée) :** Garder les 5 onglets principaux inchangés, exposer **`Mes retours (N)`** en barre haute à côté de `Bug / Idée`, et alléger le popover `Plus` à **3 entrées** (`Profil & réglages`, `Mes retours`, `Réinitialiser démo`) en laissant les réglages détaillés dans `Profil & réglages`. _(Passe de 7 à 3 entrées dans `Plus` et de 0 à 1 accès direct `Mes retours`)._
  - **Option 2 :** Tout garder dans `Plus` et supprimer l'onglet `Profil & réglages` dédié en transformant `Plus` en panneau complet de réglages. _(Moins adapté lors du passage en PWA `apps/web` sans barre prototype)._

---

## 2. Constats détaillés

| ID       | Domaine           | Gravité | Preuve                                  | Localisation                                                                                                       | Constat                                                                                                                                                                                                                     |
| :------- | :---------------- | :------ | :-------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUD-33` | UX/UI (Mobile)    | `P0`    | `[VÉRIFIÉ PAR EXÉCUTION]`               | `PrototypeToolbar.tsx:85-190`, `prototype.css`                                                                     | Sur mobile `390×844`, la barre haute passe sur 3 lignes (`141 px`), soit `214 px` (`25,4 %`) consommés avec la barre basse (`73 px`), et l'en-tête Vitrine prend `97 px`.                                                   |
| `AUD-34` | UX/UI (Mobile)    | `P0`    | `[VÉRIFIÉ PAR EXÉCUTION]`               | `prototype.css`, `TodayTab.tsx`, `SummaryTab.tsx`, `CircleTab.tsx`, `GoalsRoutineTab.tsx`                          | 4 à 16 cibles interactives mesurent `32–40 px` de hauteur (`< 44 px` `[ACC-03][N3]`), y compris les filtres sport de `Bilan`, les boutons `Ajuster`/`Repère` et les choix Plan B de la Vitrine.                             |
| `AUD-35` | UX/UI (Vitrine)   | `P0`    | `[VÉRIFIÉ PAR EXÉCUTION]`               | `ShowcaseLanding.tsx:135-162`, `SankeyChart.tsx:514-600`                                                           | Sur Vitrine mobile `390×844`, le Sankey coupe la 3e colonne (`3. Issue r…`) dans un scroll horizontal et le Hero empile `Format mobile` (inutile sur mobile) + un gros bouton désactivé `Accéder à l'étude`.                |
| `AUD-36` | UX/UI (Anti-Slop) | `P1`    | `[CONSTATÉ DANS LE CODE]` + `[VÉRIFIÉ]` | `prototype.css` (5 216 l.), `ShowcaseLanding.tsx:249`, `SummaryTab.tsx`, `CircleTab.tsx`                           | Cartes dans des cartes (`Suivi étude`, `Vitrine Sankey`, `Cercle`), `25` `#hex` en dur hors tokens, `5` dégradés décoratifs et `10` valeurs `z-index` hétérogènes (`1` à `1200`).                                           |
| `AUD-37` | UX/UI (Desktop)   | `P1`    | `[VÉRIFIÉ PAR EXÉCUTION]`               | `CircleTab.tsx`, `ProfileTab.tsx`, `prototype.css`                                                                 | Colonnes uniques de `1 022 px` sur `Cercle` et `Profil` à `1440×900` (> 100 caractères par ligne, champ de saisie `872 px` de large).                                                                                       |
| `AUD-38` | Feedback (Doc 08) | `P1`    | `[CONSTATÉ DANS LE CODE]` + `[VÉRIFIÉ]` | `FeedbackWidget.tsx`, `vite.config.ts`, `PrototypeToolbar.tsx`, `apps/prototype/public/`                           | Pas de sauvegarde locale disque automatique, pas de `public/__forms.html` Netlify, `Mes retours (N)` absent de la barre haute, et manque `QA-02`, `QA-05`, `QA-13` (`.zip` + copie Markdown) et `QA-15` (diagnostics auto). |
| `AUD-39` | UX/UI (Bloc G)    | `P2`    | `[VÉRIFIÉ PAR EXÉCUTION]`               | `AppShell.tsx:170-303`, `SummaryTab.tsx`                                                                           | Menu `Plus` duplique 5 réglages présents dans `Profil & réglages` ; `Bilan → Suivi étude` imbrique 3 niveaux d'onglets.                                                                                                     |
| `AUD-40` | UX Copy / Jargon  | `P2`    | `[CONSTATÉ DANS LE CODE]`               | `SankeyChart.tsx:387`, `ShowcaseLanding.tsx:230`, `OnboardingJ0.tsx`                                               | Mentions internes `"d3-sankey"` dans l'accessibilité/libellés et texte RGPD répétitif à l'étape 1 d'`OnboardingJ0`.                                                                                                         |
| `AUD-41` | Git / Docs        | `P2`    | `[CONSTATÉ DANS LE CODE]`               | `verif_plagiat.py`, `README.md:30-75`                                                                              | Script temporaire `verif_plagiat.py` toujours présent à la racine ; `README.md` indique encore les anciens compteurs pré-livraison L2.                                                                                      |
| `AUD-42` | Code / KISS       | `P2`    | `[CONSTATÉ DANS LE CODE]`               | `prototype.css` (5 216 l.), `CircleTab.tsx` (1 389 l.), `FeedbackWidget.tsx` (1 360 l.), `TodayTab.tsx` (1 264 l.) | Fichiers volumineux à découper progressivement lors du portage V2 vers `apps/web`.                                                                                                                                          |

---

## 3. Correctifs critiques & Direction « Apple + Myrte » (`P0` et `P1`)

- **Mobile Chrome & Cibles Tactiles (`AUD-33`, `AUD-34`) :** condenser la barre haute prototype sous `768 px` sur une ligne de `<= 52 px` (logo + `Vitrine / App` + `Bug / Idée` + compteur retours + menu `⋯`) et garantir `min-height: 44px` sur chaque action tactile mobile.
- **Vitrine Mobile sans débordement (`AUD-35`) :** masquer `Format mobile` sur mobile, transformer le statut fermé de l'étude en note discrète 1 ligne sous le CTA principal, et afficher la lecture verticale du flux sur mobile dans `ShowcaseD3Sankey`.
- **Synthèse visuelle inspirée d'Apple Fitness, sans pression (`[N1]` / `[N2]`) :** remplacer les 3 tuiles KPI de `Bilan → Synthèse` et la barre linéaire de `Aujourd'hui` par des **anneaux concentriques SVG dynamiques (`ActivityRings`)** utilisant la palette sémantique Myrte (**Violet Myrte** rythme actif, **Émeraude** volume réalisé, **Indigo** continuité/Plan B), avec bout arrondi, dépassement possible au-delà de `100 %`, et légende chiffrée `tabular-nums` accolée.
- **Module « Bug ou idée ? » bi-mode Local + Netlify (`AUD-38`) :**
  - **En local (`localhost` / `127.0.0.1`) :** `POST /__local-feedback` écrit instantanément dans `.local-feedback/retours.md`, `.local-feedback/retours.json` et `.local-feedback/images/*.png` (ignoré par Git via `.gitignore`), via plugin Vite dev **et** serveur local Python `scripts/serve-prototype-local.py`.
  - **En production (Netlify) :** présence de `apps/prototype/public/__forms.html` et soumission vers `/__forms.html` vers `Netlify Forms` (`myrte-feedback` & `myrte-prototype-avis`).
  - **Conformité Fiche `08` :** `MutationObserver` `dialog[open]` + React `createPortal`, « Changer d'élément » sans perdre la saisie (`QA-05`), ring-buffer anonymisé erreurs JS / HTTP / clics (`QA-15`), bouton « Copier en Markdown » et export `.zip` complet sans dépendance externe (`QA-13`).

---

## 4. Perspective « Table Rase » (`KISS`)

- **Complexités évitables :** `prototype.css` à `5 216` lignes dans un seul fichier avec valeurs `#hex` et `z-index` dispersés, et doublons entre le popover `Plus` et `Profil & réglages`.
- **Conception simplifiée :** conserver `@myrte/ui/src/tokens.css` comme source unique de tokens (surfaces, bordures `1px`, palette, échelle `z-index`), extraire les composants visuels réutilisables (`ActivityRings`), puis scinder `prototype.css` par domaine lors de la migration vers `apps/web`.
- **Arbitrage coûts / risques :** une refonte incrémentale (Lot A immédiat sans casser l'existant, puis Lot B sur accord utilisateur) préserve les `42` tests unitaires et toute la cohérence CDC V2 à coût nul.

---

## 5. Plan de Remédiation par Lots Atomiques

- **Lot A (`P0` + `P1` — appliqué immédiatement dans cette passe) :**
  - Upgrade « Bug ou idée ? » (stockage disque `.local-feedback/` + `public/__forms.html` Netlify + `QA-02/05/13/15` + `Mes retours (N)` visible en barre haute).
  - Création et intégration de `ActivityRings` dans `Aujourd'hui` et `Bilan`.
  - Correctifs `P0` Mobile (`AUD-33`, `AUD-34`, `AUD-35`) + `P1` Anti-Slop (`#hex` → tokens, dégradés décoratifs retirés, `z-index` normalisés, `Cercle` 2 colonnes Desktop, `Profil` `max-width: 740px`, retrait libellés `"d3-sankey"`).
- **Lot B (`P2` — sur validation d'Axel / maquette d'abord) :**
  - Nettoyage de `verif_plagiat.py` à la racine et actualisation de `README.md` (`AUD-41`).
  - Simplification des doublons `Plus` / `Profil` et des 3 niveaux d'onglets dans `Bilan → Suivi étude` (`AUD-39`), plus allègement rédactionnel de l'étape 1 d'`OnboardingJ0` (`AUD-40`).
  - Découpage de `prototype.css` par domaine lors du portage vers `apps/web` (`AUD-42`).
