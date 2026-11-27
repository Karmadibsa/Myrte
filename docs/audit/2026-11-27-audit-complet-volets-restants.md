# Audit Complet des 7 Volets Restants — Myrte

- **Date :** 2026-11-27
- **Commit SHA / État Git :** `156e989` (branche `feat/design-system-v3-foundation` · arbre propre avant création de ce rapport)
- **Environnement :** Windows · Node `v22.14.0` · `pnpm 12.9.1` · Playwright Chromium + `@axe-core/playwright 4.13.0`
- **Rigueur appliquée :** `stricte` (`.agents/profile.md`)

---

## Synthèse exécutive

- **Exécuté en totalité sur environnement actif :** `axe-core` WCAG 2.2 AA (12 vues Desktop & Mobile, Clair & Sombre), Core Web Vitals & RGESN (`http://localhost:5175/`), SCA CVE (`pnpm audit --json`), inventaire SPDX (`pnpm licenses list --json`), matrice live/code `QA-01..QA-15` du module « Bug ou idée ? », revue des runbooks d’exploitation (`docs/operations/`) et inventaire des migrations CDC V2.
- **Bloqué par environnement local (non exécuté) :** `pnpm test:db` (`99` suites `pgTAP`), `pnpm test:e2e` et `pnpm test:e2e:admin` (`apps/web` + `apps/admin` MFA AAL2) — Docker Desktop est arrêté (`dockerDesktopLinuxEngine` introuvable) et `.env` est absent à la racine.
- **Comptage des nouveaux constats (`AUD-21` à `AUD-31`) :** `P1 : 6` · `P2 : 5`

---

## Volet 1 — Base de données PostgreSQL & RLS dynamique (`api-data-architecture` / `pgTAP`)

- **Statut d’exécution :** `[NON EXÉCUTÉ — BLOQUÉ ENVIRONNEMENT]`
  - `docker info` échoue (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`, exit `1`).
  - `Test-Path .env` renvoie `False`.
  - En l’absence de démon Docker démarré et d’instance Supabase locale, `pnpm db:start`, `pnpm db:reset` et `pnpm test:db` ne peuvent pas être exécutés.
- **État statique vérifié (`[VÉRIFIÉ PAR EXÉCUTION]`) :**
  - `node scripts/static-audit.mjs` confirme `99` migrations SQL (`0001..0099`) alignées avec `99` fichiers `pgTAP` valides.

---

## Volet 2 — Accessibilité automatisée `axe-core` (WCAG 2.2 AA) & E2E (`qa-perf-observability`)

- **Tests E2E `apps/web` & `apps/admin` (`pnpm test:e2e`, `pnpm test:e2e:admin`) :** `[NON EXÉCUTÉ — BLOQUÉ ENVIRONNEMENT]` (dépendent de Supabase local via Docker et des identifiants synthétiques `.env`).
- **Audit automatisé `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) sur `http://localhost:5175/` et `http://localhost:5175/?admin=1` (`[VÉRIFIÉ PAR EXÉCUTION]`, 12 vues) :**
  - **4 vues conformes (`0` violation) :** `Objectifs Light 1440`, `Cercle Light 1440`, `Profil Light 1440`, `Onboarding J0 Dark 1440`.
  - **8 vues avec violations `serious` (regroupées en 4 causes racines `AUD-21` à `AUD-24`) :**

| ID       | Gravité | Règle                                  | Preuve                    | Vues & Localisation                                                                                                                            | Constat mesuré                                                                                                                            |
| :------- | :------ | :------------------------------------- | :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| `AUD-21` | `P1`    | `[N1]` WCAG 4.1.2 `nested-interactive` | `[VÉRIFIÉ PAR EXÉCUTION]` | `Vitrine Light 1440`, `Vitrine Mobile 390`, `Bilan Light 1440`, `Bilan Dark 1440`, `Admin Light 1440`, `Admin Dark 1440` (`.proto-sankey-svg`) | Contrôles interactifs imbriqués détectés à l’intérieur de `.proto-sankey-svg` (`serious`).                                                |
| `AUD-22` | `P1`    | `[N1]` WCAG 1.4.3 `color-contrast`     | `[VÉRIFIÉ PAR EXÉCUTION]` | `Aujourdhui Light 1440`, `Feedback Dialog Light 1440`, `Admin Light 1440` (`.myrte-badge--warning > span`)                                     | Contraste insuffisant en mode clair sur les badges d’avertissement (`--color-warning: #b45309` sur fond teinté) → foncer vers `#92400e`.  |
| `AUD-23` | `P1`    | `[N1]` WCAG 1.4.3 `color-contrast`     | `[VÉRIFIÉ PAR EXÉCUTION]` | `Admin Dark 1440` (10 nœuds `.myrte-badge--brand > span`)                                                                                      | Contraste insuffisant du texte violet `#8b76e2` sur fond badge sombre → éclaircir le texte du badge brand en mode sombre (ex. `#b8a8f5`). |
| `AUD-24` | `P1`    | `[N1]` WCAG 1.4.3 `color-contrast`     | `[VÉRIFIÉ PAR EXÉCUTION]` | `Aujourdhui Mobile 390` (`.proto-sos-pill > span`)                                                                                             | Contraste insuffisant sur le libellé `.proto-sos-pill` en mode clair (`--color-danger: #c0372b`) → foncer vers `#a6261b`.                 |

---

## Volet 3 — Performance Core Web Vitals & Sobriété RGESN (`qa-perf-observability`)

- **Métriques mesurées en direct sur Vitrine Desktop `1440×900` (`[VÉRIFIÉ PAR EXÉCUTION]`) :**
  - `LCP = 196 ms` (`<= 2 500 ms` PASS), `FCP = 196 ms`, `CLS = 0.0000` (`<= 0,1` PASS), `TTFB = 7 ms`, `0` erreur console (`consoleErrors: []`).
  - Latence d’ouverture de l’onglet `Objectifs` (lazy import) : `850 ms` au premier chargement à froid.
  - Volume de transfert dev non minifié : `4 790,9 KB` (`39` ressources en mode Vite dev ESM) · Build production `apps/prototype` : bundle initial `391,25 kB` (`113,89 kB` gzip `< 150 KB` PASS) · Polices WOFF2 locales avec `font-display: swap` dans `apps/prototype/src/styles/fonts.css`.
- **Écarts RGESN relevés :**
  - **`AUD-25` (`P2`, `[VÉRIFIÉ PAR EXÉCUTION]` + `[CONSTATÉ DANS LE CODE]`) :** les 9 avatars dans `apps/prototype/public/avatars/` sont servis en `.jpg`/`.png` bruts pour un total de `541 KB` (`marie.jpg` `256,7 KB` et `stephane.jpg` `117,3 KB` dépassent même le plafond CDC `<= 100 Ko`) au lieu de miniatures `WebP` optimisées (`<= 20–25 KB`).
  - **`AUD-26` (`P2`, `[VÉRIFIÉ PAR EXÉCUTION]` + `[CONSTATÉ DANS LE CODE]`) :** `apps/prototype/src/components/MemberAvatar.tsx:22-28` n’expose pas les attributs HTML explicites `width` et `height` sur `<img>` (`imgNoDim = 1` sur la Vitrine).

---

## Volet 4 — Gouvernance Open Source, Licences SPDX & Vulnérabilités SCA (`oss-governance`)

- **Compatibilité des licences (`pnpm licenses list --json`, 309 paquets analysés, `[VÉRIFIÉ PAR EXÉCUTION]`) : PASS**
  - `MIT` (`261`), `Apache-2.0` (`20`), `ISC` (`10`), `BSD-2-Clause` (`8`), `MPL-2.0` (`4`), `BSD-3-Clause` (`3`), `CC-BY-4.0` (`1`), `CC0-1.0` (`1`), `BlueOak-1.0.0` (`1`).
  - **Aucune licence contaminante (`GPL`, `AGPL`, `UNLICENSED`, `UNKNOWN`) détectée.**
- **Scan CVE (`pnpm audit --json`, `[VÉRIFIÉ PAR EXÉCUTION]`) : 9 vulnérabilités (`2 high`, `6 moderate`, `1 low`) :**
  - **`AUD-27` (`P1`, Prod `high`, `[VÉRIFIÉ PAR EXÉCUTION]`) :** `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5` — épuisement mémoire sur collections contraintes) présent dans les dépendances directes d’`apps/web`, `apps/admin` et `packages/domain` (`4.6.5` installé). Action : monter à `>= 4.6.6`.
  - **`AUD-28` (`P2`, Dev `1 high`, `4 moderate`, `1 low`, `[VÉRIFIÉ PAR EXÉCUTION]`) :** `vite 8.3.2` (`GHSA-587h-7wmj-h5pm` `high`, `GHSA-r825-w8mm-5pxw`, `GHSA-698v-4r3x-3vcv`, `GHSA-rq7h-c2jc-7f22`, `GHSA-vfpm-58rq-9qcg`, `GHSA-9jrq-w75r-8gcw`) → monter à `>= 8.3.3` ; `glob <= 14.0.1` (`GHSA-3g3m-2fjr-6pw4`) → `>= 14.0.2` ; `minimatch < 11.0.1` (`GHSA-g3hv-75wg-m249`) → `>= 11.0.1`.
- **Fichiers de gouvernance (`[CONSTATÉ DANS LE CODE]`) :**
  - **`AUD-29` (`P2`) :** absence de `LICENSE`, `.github/SECURITY.md` et `.github/CODEOWNERS` à la racine du dépôt (`Test-Path` = `False`).

---

## Volet 5 — Matrice `QA-01..QA-15` du module « Bug ou idée ? » (`ux-feedback-module`)

- **Tests exécutés en direct sur `http://localhost:5175/` (`[VÉRIFIÉ PAR EXÉCUTION]`) :**
  - `QA-01` **PASS :** clic sur `Valider` en mode sélection intercepté sans valider la séance (`dialogOpened: true`, `qa01ActionBlocked: true`).
  - `QA-06` (partie 1) **PASS :** `Échap` en mode sélection annule proprement (`escExitedSelection: true`).
  - `QA-11` **PASS :** saisie de `<script>alert(1)</script>` et `<img src=x onerror=alert(1)>` sans exécution XSS (`xssFired: false`).
  - `QA-12` **PASS :** gestion `QuotaExceededError` détectée dans le code (`[CONSTATÉ DANS LE CODE]`).
- **Écarts identifiés (`AUD-30`, `P2`, `[VÉRIFIÉ PAR EXÉCUTION]` + `[CONSTATÉ DANS LE CODE]`) :**
  - `QA-06` (partie 2) **FAIL :** presser `Échap` dans le formulaire avec du texte saisi ferme la modale sans confirmation `"Abandonner la saisie en cours ?"` (`warnsBeforeDiscardOnEsc: false`).
  - `QA-10` **PARTIAL :** aucune valeur `<input>`/`<textarea>` du DOM hôte n’est aspirée, mais aucune anonymisation regex (`[adresse]`, `[personne]`, `[nombre]`) n’est appliquée sur le texte saisi ou les métadonnées.
  - `QA-02`, `QA-13`, `QA-15` **NON IMPLÉMENTÉS dans le prototype :** pas de `MutationObserver` sur `<dialog open>`, pas d’export `.zip` (`JSZip`), ni de ring-buffer automatique des 5 dernières erreurs JS / requêtes HTTP en échec / actions.

---

## Volet 6 — Exploitation, Sauvegardes & Procédure d’incident (`maintenance-incident` / `release-deployment`)

- **État constaté (`[CONSTATÉ DANS LE CODE]`) :**
  - `docs/operations/BACKUP-RESTORE.md` définit un protocole complet de test de restauration isolé mais indique explicitement que la gate #10 reste **NON VALIDÉE**.
  - `docs/operations/NOTIFICATION-WORKER.md` documente 10 tests négatifs avant production mais précise qu’ils n’ont pas encore été exécutés contre une instance live.
  - **`AUD-31` (`P1` avant `J0`, `[CONSTATÉ DANS LE CODE]`) :** absence de runbook d’incident et de procédure documentée de notification de violation de données personnelles sous 72 h à la CNIL (`RGPD art. 33–34`) dans `docs/operations/`.

---

## Volet 7 — Alignement `apps/web` / `supabase/` au CDC V2 (`product-spec-docs`) & complétion légale (`legal-compliance`)

- **Écart SQL / Frontend V2 (`[CONSTATÉ DANS LE CODE]`) :**
  - `0` migration SQL détectée dans `supabase/migrations/` (`0001..0099`) pour les 10 fonctionnalités spécifiées pour l’Étape 3 V2 (`backup_slot`, `custom_tags`, `feedback_reports`, `study_opt_in`, `questionnaires`, `bingo`, `outings`, `body_metrics`, `feed_posts`, `challenge`). `apps/web` demeure sur le socle V1 vérifié avant portage du prototype validé.
- **Complétion juridique avant `J0` (`[CONSTATÉ DANS LE CODE]`) :**
  - Les champs `[À COMPLÉTER]` (statut/coordonnées éditeur, contact RGPD, région Supabase, preuve DPA art. 28) restent à renseigner dans `LegalNoticePage.tsx`, `PrivacyPolicyPage.tsx`, `docs/legal/registre-traitements.md` et `docs/legal/aipd.md`.

---

## Plan de remédiation par petits lots (Lots 10 à 12)

1. **Lot 10 (`P1` — Accessibilité `axe-core` `0` violation + CVE Prod `zod` & Dev `vite`) :**
   - Corriger `AUD-21` à `AUD-24` (`SankeyChart.tsx`, `packages/ui/src/tokens.css`, `packages/ui/src/primitives.css`) pour atteindre `0` violation `axe-core` WCAG 2.2 AA sur les 12 vues testées.
   - Mettre à jour `zod >= 4.6.6` et `vite >= 8.3.3` (`AUD-27`, `AUD-28`) afin d’obtenir `0` vulnérabilité sur `pnpm audit --prod`.
2. **Lot 11 (`P2` — Sobriété RGESN avatars WebP + `MemberAvatar` + Gouvernance OSS + Runbook RGPD 72 h + Feedback `QA-06`/`QA-10`) :**
   - Convertir les 9 avatars en `WebP` (`<= 25 KB`) et ajouter `width`/`height` sur `MemberAvatar.tsx` (`AUD-25`, `AUD-26`).
   - Créer `.github/SECURITY.md`, `.github/CODEOWNERS` (`AUD-29`) et `docs/operations/INCIDENT-RGPD-72H.md` (`AUD-31`).
   - Ajouter la confirmation d’abandon sur `Échap` et l’anonymisation regex `[adresse]`/`[nombre]` dans `apps/prototype/src/feedback/` (`AUD-30`).
3. **Lot 12 (Pré-requis Docker Desktop — Recette DB `pgTAP`, `E2E` & Restauration locale) :**
   - Dès que Docker Desktop est démarré et `.env` configuré : exécuter `pnpm db:start && pnpm db:reset && pnpm test:db && pnpm test:e2e && pnpm test:e2e:admin` et consigner la preuve datée de restauration (`docs/operations/BACKUP-RESTORE.md`).
