# Profil projet

<!-- Lu par les skills de la suite Agent Skills. Mis à jour : 2026-11-27. -->

## Identité

- Nom : Myrte
- But en une phrase : Application web PWA d'organisation, d'adaptation et de soutien choisi pour construire une activité physique régulière (mémoire MBA2 EPITECH).
- Stade : développement
- Type : application web (PWA `apps/web`, back-office chercheur `apps/admin`, prototype + vitrine `apps/prototype`)
- Public : grand public (adultes en reprise d'activité physique) et chercheur
- Langue des livrables : fr

## Technique

- Stack : TypeScript 6, React 19, Vite 8, pnpm 12, Supabase (PostgreSQL + RLS + Edge Functions), Dexie offline, Vitest, Playwright + axe-core
- Hébergement : Netlify (frontends) + Supabase (local / gratuit)
- Commandes : dev `pnpm dev` / `pnpm dev:prototype` · test `pnpm check` / `pnpm test:db` / `pnpm test:e2e` · build `pnpm build`

## Réglages de la suite

- Rigueur : stricte
- Budget d'infrastructure : 0 €/mois
- Données sensibles : personnelles (suivi bien-être facultatif hors cadre clinique ; captures non sensibles autorisées dans « Bug ou idée ? » sur prototype)
- Module « Bug ou idée ? » : prototypes (et prévu en V2)
- Cible d'affichage : mobile d'abord (desktop supporté, admin desktop)
- Niveau d'accessibilité visé : WCAG 2.2 AA (et RGAA 4.1.2)

## Conventions du projet

- Emplacements des livrables : `docs/memoire/` (CDC V2, protocole), `docs/development/` (LOCAL-GATE), `docs/operations/`, `docs/audit/` (rapports d'audit)
- Branche principale : `main` (intégration continue sur `dev`, branches `feat/*`, `fix/*`, `ui/*`, `db/*`, `docs/*`)
- Style de commit : Conventional Commits

## Décisions déjà prises

- Source de vérité fonctionnelle et scientifique : `docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`
- Séparation stricte `apps/web` / `apps/admin` (MFA AAL2) et isolation PostgreSQL RLS (99 migrations + pgTAP)
- Prototype interactif React 19 (`apps/prototype`) partageant `@myrte/ui` avant branchement V2 sur `apps/web`

## Points ouverts

- AIPD complète et documents légaux publics (mentions légales, politique de confidentialité, CGU) à finaliser avant `J0`
- Branchement V2 de `apps/web`, `apps/admin` et migrations SQL V2 après validation du prototype
