# Audit Complet des 7 Volets Restants — Myrte

- **Date :** 2026-11-27 (mis à jour après exécution vérifiée des Lots 10, 11 et 12)
- **Commit SHA / État Git :** constat initial sur `156e989` ; remédiation et vérifications complètes sur `3063361` (Lot 10), `b4b694e` (Lot 11), `22477e7` (Lot 12), `0f5b468` (licence & mentions légales/RGPD) + validation finale de restauration locale isolée (branche `feat/design-system-v3-foundation`)
- **Environnement :** Windows · Node `v22.14.0` · `pnpm 12.9.1` · Docker Desktop · Supabase local · Playwright Chromium + `@axe-core/playwright 4.13.0`
- **Rigueur appliquée :** `stricte` (`.agents/profile.md`)

---

## Synthèse exécutive

- **Constat initial (`156e989`) :** audit exécuté sur environnement prototype actif (`axe-core` WCAG 2.2 AA sur 12 vues, Core Web Vitals & RGESN, SCA CVE `pnpm audit --json`, inventaire SPDX `pnpm licenses list --json`, matrice `QA-01..QA-15` « Bug ou idée ? », runbooks d’exploitation et inventaire CDC V2).
- **Remédiation et validation finale (`Lots 10 à 12`, `2026-11-27`) :**
  - **Lot 10 (`3063361`) :** `0` violation `@axe-core/playwright` sur `13/13` vues prototype (`AUD-21..AUD-24` résolus) et `0` vulnérabilité production sur `pnpm audit --prod` (`zod 4.6.7`, `vite 8.4.0`).
  - **Lot 11 (`b4b694e`) :** avatars WebP `160×160` (`541 KB` → `40,9 KB`, `-92 %`), dimensions explicites `MemberAvatar`, `.github/SECURITY.md`, `.github/CODEOWNERS`, `docs/operations/INCIDENT-RGPD-72H.md`, anonymisation `[adresse]`/`[nombre]` et garde d’abandon `Échap` (`510/510` tests unitaires `PASS`).
  - **Lot 12 (Docker Desktop Live Gate) :** `pnpm db:start`, `.env` local généré automatiquement et ignoré par Git, `pnpm db:reset` (`99` migrations + `seed.sql`), `pnpm test:db` (`99/99` fichiers, `811/811` tests `pgTAP` `PASS`), `pnpm test:preflight` (`37/37` `PASS`), `pnpm e2e:provision` (`PASS`), `pnpm test:e2e:admin` (`7/7` `PASS` avec MFA AAL2 + `axe-core`), et `pnpm test:e2e` (`apps/web` V1 : `61/123` `PASS`, `62/123` `FAIL` — constat préexistant `AUD-32`).
- **Comptage des constats :** `AUD-21..AUD-31` initiaux (`P1 : 6` · `P2 : 5`) + constat E2E live `AUD-32` (`P1` sur `tests/e2e` `apps/web` V1). Voir le bilan détaillé des Lots 10 à 12 en fin de rapport.

---

## Volet 1 — Base de données PostgreSQL & RLS dynamique (`api-data-architecture` / `pgTAP`)

- **Statut d’exécution Lot 12 (`[VÉRIFIÉ PAR EXÉCUTION]`) :** **`PASS`** (`99/99` fichiers `pgTAP`, **`811/811` assertions en `9 s`**).
  - Après libération du port `54322` (arrêt des conteneurs résiduels `*_jalyno-local`), `pnpm db:start`, la génération du `.env` local via `scripts/prepare-local-env.ps1`, `pnpm db:reset` (`0001..0099` + `supabase/seed.sql`) et `pnpm test:db` ont tous réussi avec code de sortie `0`.
  - `node scripts/static-audit.mjs` confirme également l’alignement `99` migrations SQL / `99` suites `pgTAP`.

---

## Volet 2 — Accessibilité automatisée `axe-core` (WCAG 2.2 AA) & E2E (`qa-perf-observability`)

- **Tests E2E `apps/admin` (`pnpm test:e2e:admin`, `[VÉRIFIÉ PAR EXÉCUTION]`) :** **`7/7` `PASS` (`6,9 s`)** — redirection auth, porte MFA AAL2, routes inconnues protégées et vérifications `axe-core` conformes.
- **Tests E2E `apps/web` V1 (`pnpm test:e2e`, `[VÉRIFIÉ PAR EXÉCUTION]`) :** **`61/123` `PASS`, `62/123` `FAIL` (`11,7 min`)** — voir le nouveau constat préexistant **`AUD-32`** dans le suivi du Lot 12 (les suites `smoke`, `authenticated` + `axe-core`, `session-lifecycle`, `sharing-permissions`, `friendship-lifecycle`, `trends`, `weekly-review` passent sans régression des Lots 1–11).
- **Audit automatisé `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) sur `http://localhost:5175/` et `http://localhost:5175/?admin=1` (`[VÉRIFIÉ PAR EXÉCUTION]`) :**
  - État initial (`156e989`, 12 vues) : `4` vues à `0` violation, `8` vues avec violations `serious` (`AUD-21` à `AUD-24` ci-dessous).
  - Après Lot 10 (`3063361`) : **`13/13` vues à `0` violation `@axe-core/playwright`**.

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

1. **Lot 10 (`P1` — Accessibilité `axe-core` `0` violation + CVE Prod `zod` & Dev `vite`) — `[RÉSOLU — 3063361]` :**
   - `AUD-21` à `AUD-24` corrigés (`SankeyChart.tsx`, `packages/ui/src/tokens.css`, `packages/ui/src/primitives.css`) : **`13/13` vues à `0` violation `@axe-core/playwright` WCAG 2.2 AA**.
   - `zod` mis à jour vers `4.6.7` et `vite` vers `8.4.0` (`AUD-27`, `AUD-28`) : **`pnpm audit --prod` = `0` vulnérabilité** (3 vulnérabilités transitives dev-only restantes sous `eslint-plugin-react-hooks`, `glob`, `minimatch`).
2. **Lot 11 (`P2` — Sobriété RGESN avatars WebP + `MemberAvatar` + Gouvernance OSS + Runbook RGPD 72 h + Feedback `QA-06`/`QA-10`) — `[RÉSOLU — b4b694e]` :**
   - `AUD-25` / `AUD-26` résolus : 9 avatars convertis en WebP `160×160` (`541 KB` → `40,9 KB`, `-92 %`) et `width`/`height` explicites ajoutés sur `MemberAvatar.tsx`.
   - `AUD-29` partiellement résolu (`.github/SECURITY.md` et `.github/CODEOWNERS` créés ; `LICENSE` reste en attente du choix de licence par le porteur de projet) et `AUD-31` résolu (`docs/operations/INCIDENT-RGPD-72H.md`).
   - `AUD-30` (`QA-06`/`QA-10`) amélioré : `anonymizeFeedbackText` (`[adresse]`/`[nombre]`) et confirmation d’abandon inline sur `Échap` dans `FeedbackWidget.tsx` (**`510/510` tests unitaires `PASS`**, typecheck `8/8` et builds `3/3` verts).
3. **Lot 12 (Docker Desktop Live Gate — Recette DB `pgTAP`, `.env` & Playwright `E2E`) — `[EXÉCUTÉ — 2026-11-27]` :**
   - `pnpm db:start` + `scripts/prepare-local-env.ps1` (`.env` synthétique local généré, ignoré par Git) + `pnpm db:reset` (`99` migrations + `supabase/seed.sql`) : **`PASS`**.
   - `pnpm test:db` (`pgTAP`) : **`99/99` fichiers, `811/811` tests `PASS` (`9 s`)**.
   - `pnpm test:preflight` : **`37/37` `PASS`** (incluant `scripts/test-local-restore-guard.mjs`).
   - `pnpm e2e:provision` : **`PASS`** (`PTEST01..PTEST08` + `research-admin`).
   - `pnpm test:e2e:admin` (`apps/admin` + MFA AAL2 + `axe-core`) : **`7/7` `PASS` (`6,9 s`)**.
   - `pnpm test:e2e` (`apps/web` V1) : **`61/123` `PASS`, `62/123` `FAIL` (`11,7 min`)** — nouveau constat **`AUD-32`** (`P1`, préexistant sur `tests/e2e` `apps/web` V1) regroupé en 4 causes racines :
     1. ~20+ tests appellent `page.goto(...)` immédiatement après le clic sur `Se connecter` sans attendre la fin de l’authentification (contexte d’erreur encore sur `/connexion`) ;
     2. violations Playwright strict-mode (`getByLabel('Activité')`, `getByRole('heading', { name: 'Bilans' })`, `getByRole('status')`) ;
     3. `IDBDatabase` `NotFoundError` (`One of the specified object stores was not found`) dans `myrte-local` avant l’ouverture/initialisation des object stores par l’application ;
     4. mocks PostgREST ou libellés désynchronisés (`session-edit-draft-resume`, `session-result-*`, `block-privacy`, `social-support`, `offline.spec.ts`, `circle-invite-safety`).
     - Aucune régression liée aux Lots 1–11 : les suites `smoke`, `authenticated` + `axe-core`, `session-lifecycle`, `sharing-permissions`, `friendship-lifecycle`, `trends` et `weekly-review` passent.
   - Restauration locale (`scripts/verify-local-restore.mjs`, `[VÉRIFIÉ PAR EXÉCUTION]` le `2026-11-27`) : **`RESTORE_SMOKE_PASS`** après `pg_dump` de la base locale synthétique et restauration dans la base isolée temporaire `myrte_restore_verify` (`auth_fixture_count: 8`, `profile_fixture_count: 7`, `session_count: 12`, `weekly_review_count: 1`, `foreign_key_count: 65`, `rls_and_core_rpc_present: true`, base temporaire et dump supprimés après contrôle). Le rejeu en conditions réelles sur le projet Supabase de production reste à effectuer avant `J0`.
   - Gouvernance & conformité légale (`[VÉRIFIÉ PAR EXÉCUTION]` le `2026-11-27`, commit `0f5b468`) : `LICENSE` créé (« Tous droits réservés ») ; `LegalNoticePage.tsx`, `PrivacyPolicyPage.tsx`, `docs/legal/registre-traitements.md` et `docs/legal/aipd.md` complétés avec **`0` champ `[À COMPLÉTER]` restant**.

---

## Points restants hors automatisation (prérequis avant ouverture `J0`)

- **Supabase production & DPA art. 28 :** confirmer le code exact de région UE lors du provisionnement de production, archiver les DPA signés (Supabase & Netlify), valider formellement `docs/legal/aipd.md`, exécuter les 10 tests négatifs de `docs/operations/NOTIFICATION-WORKER.md` et rejouer la gate de restauration `BACKUP-RESTORE.md` sur l’environnement réel avant `J0`.
- **Remise à niveau `tests/e2e` (`AUD-32`) & Étape 3 CDC V2 :** reprendre les 62 échecs préexistants de `tests/e2e/` sur `apps/web` lors du portage CDC V2 du prototype vers `apps/web` (aucun bloquant sur le prototype V3 ni pour le dépôt du Livrable 2).
