# Myrte — Application d’organisation, d’adaptation et de soutien choisi pour l’activité physique

> **Projet de fin d’études — Mémoire d’Innovation (Approche Projet)**  
> **Formation :** MBA2 / Executive M.Sc. Manager Architecte de Systèmes d’Information — EPITECH Nancy (Promotion 2026–2027)  
> **Auteur :** Axel Momper  
> **Problématique :** _« Dans quelle mesure une application numérique peut-elle aider des adultes qui démarrent ou reprennent une activité physique à construire une pratique plus régulière et compatible avec leur quotidien ? »_

---

## 1. Présentation du projet et positionnement

**Myrte** est une application web mobile-first installable en **Progressive Web App (PWA)** (iOS, Android et ordinateur), complétée par une interface d’administration et de suivi scientifique séparée (`apps/admin`).

Contrairement aux applications prescriptives qui imposent un programme figé ou aux réseaux sociaux de performance brute, Myrte repose sur une boucle hebdomadaire non culpabilisante (**planifier → observer le réel et le contexte → consulter son bilan → ajuster**) :

- **Choix libre d’objectifs (sans plafond et dépassables) :** régularité liée à la semaine-type, cap sportif concret (7 sports) et/ou repère personnalisé du quotidien noté de 1 à 10 (inspiré hors cadre clinique de Stratford et al., 1995) avec suivi personnel facultatif et privé du poids (`kg`).
- **Semaine-Type souple, plan de secours pré-configuré et repères pédagogiques :** créneau de repli activable en un clic face aux imprévus, fiches repères par sport et capsules _« Le saviez-vous ? »_.
- **Validation rapide, contexte du jour et espace personnel de données :** 5 états finaux (`Fait comme prévu`, `Fait +`, `Adapté`, `Repos choisi`, `Annulé`), déplacements horodatés (`Décalé`), séances spontanées, conditions rencontrées (_météo, retard, fatigue, légère gêne_), _Feeling Scale_ (`-5 à +5`) et tableau de bord personnel complet (`Onglet Bilan`) en accès permanent.
- **Cercle social choisi, sorties locales et défis équilibrés (H2) :** `Amis` et `Amis proches ★` sur accord mutuel, bouton SOS _« Coup de mou »_, sorties collectives locales par sélection manuelle de ville et rayon en km sans GPS (ex. _Blablarun_), défis équilibrés en % du contrat de chacun (plafond de score à 110 % en coopératif et 115 % en duel relatif : binôme, Équipe contre Équipe, Bingo 5 cases) et Défi Communautaire Coopératif global (_« Pierre à l’édifice »_).

---

## 2. Livrables académiques EPITECH et gestion de projet

L’ensemble du dossier documentaire et académique est centralisé dans [`docs/memoire/`](docs/memoire/README.md) et piloté sur Notion :

| Ressource / Livrable                                                               | Échéance & Statut                                                                                                       | Lien direct                                                                                                                                                                                                                                                                                                                                             |
| :--------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Outil de gestion de projet (Notion — Gantt, Jalons, Tâches & Changelog)**        | Suivi continu (§11 EPITECH)                                                                                             | [Espace Notion Myrte](https://app.notion.com/p/3e2c433807ab814ea6b6f087961b4450)                                                                                                                                                                                                                                                                        |
| **Livrable 1 — Note de cadrage**                                                   | Déposé le 18/09/2026                                                                                                    | [`docs/memoire/references/05 — Livrable 1 — Note de cadrage.pdf`](docs/memoire/references/05%20—%20Livrable%201%20—%20Note%20de%20cadrage.pdf)                                                                                                                                                                                                          |
| **Livrable 2 — Revue de littérature, cadre théorique et protocole méthodologique** | **Livré (03/12/2026)** — 22 p. corps (dont 6 figures APA 7) + **18 p. d’annexes A à H** (51 réf. APA 7) = **45 p. PDF** | [`docs/memoire/livrable-2/06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf`](docs/memoire/livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.pdf) ([`.docx`](docs/memoire/livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.docx)) |
| **Annexes méthodologiques (tiré à part opérationnel)**                             | **Finalisé (Annexes A à H)**                                                                                            | [`docs/memoire/livrable-2/Annexes — Protocole méthodologique 4 semaines.docx`](docs/memoire/livrable-2/Annexes%20—%20Protocole%20méthodologique%204%20semaines.docx)                                                                                                                                                                                    |
| **Cahier des Charges Fonctionnel & Scientifique V2**                               | **Finalisé et aligné sur le L2**                                                                                        | [`docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`](docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md) ([`.docx`](docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.docx))                                                                                                                                                                               |
| **Maquette interactive V3 & Site Vitrine (`apps/prototype`)**                      | **Complète 100 % produit** (auth, RGPD, Plan B, 9 repères, Cercle, Sankey, Anneaux, « Bug ou idée ? »)                  | [`docs/memoire/livrable-2/ouvrir-maquette-locale.bat`](docs/memoire/livrable-2/ouvrir-maquette-locale.bat) · cible `https://myrte-app.axel-momper.fr`                                                                                                                                                                                                   |
| **Livrable 3 — Rapport mi-parcours (25–30 p.)**                                    | 10/02/2027 (V2 finalisée, recette _By Design_, AIPD & lancement `T0/J0`)                                                | Planifié (Jalon 3 Notion)                                                                                                                                                                                                                                                                                                                               |
| **Livrable 4 — Mémoire final & Soutenance**                                        | 04/07/2027 (écrit 20 000–30 000 mots + MVP V2 + QR code Notion + Annexe IA)                                             | Planifié (Jalons 4 & 5 Notion)                                                                                                                                                                                                                                                                                                                          |

---

## 3. Architecture du monorepo

Le dépôt est organisé en monorepo `pnpm` propre et modulaire :

```text
Myrte/
├── apps/
│   ├── web/                 # Application utilisateur PWA & Desktop (React 19, TypeScript, Vite, Dexie offline)
│   ├── admin/               # Interface d'administration & dashboard chercheur pseudonymisé (MFA AAL2)
│   └── prototype/           # Prototype interactif V2/V3, site vitrine & module « Bug ou idée ? » (port 5175)
├── packages/
│   ├── config/              # Configurations partagées
│   ├── database/            # Client Supabase typé, repositories et types générés
│   ├── domain/              # Logique métier pure, schémas Zod et calculs d'indicateurs
│   ├── test-utils/          # Utilitaires et fixtures synthétiques (PTEST01..PTEST08)
│   └── ui/                  # Composants d'interface accessibles (WCAG 2.1 AA / 2.2 AA / RGAA 4.1.2)
├── supabase/
│   ├── migrations/          # Migrations SQL PostgreSQL (0001..0099) + politiques RLS et RPC atomiques
│   ├── tests/               # Suite de tests de sécurité SQL pgTAP (99 fichiers de tests RLS/RPC)
│   └── functions/           # Edge Functions (notifications Web Push, tâches serveur isolées)
├── tests/                   # Suites de tests End-to-End Playwright (Web, Admin, PWA, axe-core)
├── scripts/                 # Scripts d'automatisation, d'audit statique et de gates locales Windows
└── docs/
    ├── audit/               # Rapports d'audit 360° et plans de remédiation
    ├── development/         # Procédures de recette locale (LOCAL-GATE.md) et journaux de passation
    ├── legal/               # Registre des traitements (RGPD art. 30) et AIPD (art. 35)
    ├── memoire/             # Livrables académiques EPITECH (L1, L2, Annexes, Cahier des Charges V2)
    └── operations/          # Runbooks opérationnels (sauvegarde/restauration, worker notifications)
```

---

## 4. État technique et feuille de route vers la V2 (décembre 2026 – janvier 2027)

1. **Fondations techniques vérifiées (branche `dev`) :**
   - 99 migrations PostgreSQL (`0001` à `0099`) avec isolation **Row Level Security (RLS)** vérifiée par **99 fichiers de tests `pgTAP`**, 433 tests unitaires `Vitest`, file hors-ligne `Dexie` et séparation stricte `apps/web` / `apps/admin` (MFA AAL2).
   - **Confidentialité & RGPD :** aucune donnée réelle de participant n’est stockée dans Git (uniquement des jeux synthétiques `PTEST01`–`PTEST08`).
2. **Développement V2 & Recette _By Design_ (décembre 2026 – fin janvier 2027) :**
   - Implémentation complète des évolutions spécifiées dans [`CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`](docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md) (dissociation compte/étude `study_opt_in`, plan de secours en 1 clic, capsules _« Le saviez-vous ? »_, défis équilibrés 110 % / 115 %, sorties locales par ville/rayon, questionnaires dynamiques intégrés `J0 / J14 / J28 / J42+` et `Volet E`).
   - Consignation formelle de l’**AIPD complète avant `J0`** et passage des 5 preuves de recette _By Design_ (`Privacy`, `Accessibility`, `Sustainability`, `Usability`, `Security`).

---

## 5. Démarrage rapide et commandes de vérification locale

### Pré-requis

- **Node.js 24.21.0 LTS** & `corepack` (`pnpm`)
- **Docker Desktop** (pour l’instance Supabase PostgreSQL locale)

### Installation et lancement en local

```bash
corepack enable
copy .env.example .env
pnpm install
pnpm db:start
pnpm db:reset
pnpm db:types
pnpm dev
```

- **Application Utilisateur (`apps/web`) :** `http://localhost:5173`
- **Interface Admin & Chercheur (`apps/admin`) :** `http://localhost:5174`
- **Prototype interactif & Site Vitrine (`pnpm dev:prototype`) :** `http://localhost:5175` (vue chercheur isolée : `http://localhost:5175/?admin=1`). Elle affiche les vrais écrans de `apps/web` avec des données fictives : [`docs/development/MAQUETTE.md`](docs/development/MAQUETTE.md)
- **Site unique (`pnpm dev:site`, ou `scripts\launch-site.bat`) :** `http://localhost:5175/` (vitrine + version testeurs), `/demo` (maquette complète), `/app` (vraie app, relayée depuis 5173). `pnpm build:site` produit `dist-site/` (config Netlify prête : `netlify.site.toml`, non déployée). Bouton « Connexion » de la vitrine : `VITE_SHOW_LOGIN=true`. L'admin chercheur reste à part (5174).
- **Supabase Studio local :** `http://localhost:54323`

### Exécution des gates de qualité et de sécurité

La procédure complète est détaillée dans [`docs/development/LOCAL-GATE.md`](docs/development/LOCAL-GATE.md) (et automatisée sous Windows via `scripts\gate-core.bat` et `scripts\gate-e2e.bat`) :

```bash
pnpm check            # Audit statique, formatage, ESLint, TypeScript, tests unitaires Vitest et build
pnpm test:db          # Exécution de la suite pgTAP (politiques RLS et RPC PostgreSQL)
pnpm test:e2e         # Tests End-to-End Playwright + audit d'accessibilité axe-core (apps/web)
pnpm test:e2e:admin   # Tests End-to-End Playwright + vérification MFA AAL2 (apps/admin)
```
