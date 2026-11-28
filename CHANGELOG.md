# Changelog

Toutes les évolutions notables de **Myrte** sont consignées ici selon le format [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et [SemVer](https://semver.org/).

## [Unreleased]

### Added

- **Profil & Audit 360° :** ajout de `.agents/profile.md` et du rapport d'audit complet `docs/audit/2026-11-27-rapport.md` (incluant passe visuelle Anti-Slop IA).
- **Socle juridique & RGPD (`apps/web` + `docs/legal/`) :** routes publiques `/mentions-legales`, `/confidentialite` et `/cgu`, pied de page légal, mention RGPD sur `SignUpPage`, registre des traitements (`docs/legal/registre-traitements.md`) et brouillon structuré d'AIPD (`docs/legal/aipd.md`).
- **Prototype V3 (`apps/prototype` + `@myrte/ui`) :** avatars réels du Cercle, diagrammes `d3-sankey`, site vitrine éditorial, export Story 9:16 `1080×1920`, personnalisation sobre et vue chercheur isolée `?admin=1`.

### Changed

- **Accessibilité & Design System (`apps/web`, `apps/admin`) :** séparation `<header><nav>` / `<main id="main-content">`, lien d'évitement clavier, support `prefers-reduced-motion` et branchement des tokens/primitives `@myrte/ui`.
- **Performance (`apps/prototype`) :** découpage par `React.lazy` des onglets secondaires, du dashboard admin et des modales feedback/avis (`index.js` initial ramené de `549 kB` à `390 kB` / `113,6 kB` gzip).
- **Direction artistique Anti-Slop (`@myrte/ui`, `apps/prototype`) :** suppression des halos violets ambiants, cibles icônes portées à `44×44 px`, déduplication `Semaine S4`, harmonisation des durées (`2h10`) et nettoyage du jargon interne.

### Fixed

- **Sécurité & CI :** déclenchement automatique GitHub Actions sur `push` / `pull_request` (`dev`, `main`), comparaison en temps constant du secret `NOTIFICATION_WORKER_SECRET` dans `send-notifications`, et correction de la regex de commentaires SQL `pgTAP` dans `scripts/static-audit.mjs`.
- **Responsive mobile & transitions (`apps/prototype`) :** bascule automatique en navigation basse mobile sous `768 px`, suppression de l'overflow horizontal dans `Bilan` et `Admin`, suppression du `<aside>` fantôme sur `Onboarding J0` et `Admin`, et gestion propre des promesses `startViewTransition` (`AbortError`).
