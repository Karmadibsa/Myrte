# Changelog

Toutes les évolutions notables de **Myrte** sont consignées ici selon le format [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et [SemVer](https://semver.org/).

## [Unreleased]

### Added

- **Natation en mètres ou en longueurs (`apps/web`, CDC V2 §3) :** la distance d'une séance de natation se saisit en mètres, ou en longueurs d'un bassin de 25 ou 50 m. Elle reste enregistrée en mètres. Aucune mesure de l'étude ne change.
- **Un objectif avant le questionnaire d'arrivée (`apps/web`, CDC V2 §9.2) :** la personne écrit au moins un objectif avant le T0, pour que ses notes aient un point de départ. Aucun nombre de séances n'est donné en exemple, car B1 en demande un juste après. Les questions du T0 ne changent pas.
- **Garder un peu plus après « J'ai fait plus » (`apps/web`, CDC V2 §5.2) :** Myrte propose de passer le créneau de la semaine-type à la durée ou à la distance dépassée. Rien ne change sans le choix de la personne.
- **Remplacer une séance prévue (`apps/web`, CDC V2 §8.2) :** depuis « Activité spontanée », « À la place d'une séance prévue ? » ouvre la séance de la semaine à remplacer avec les valeurs déjà saisies. Elle est notée « Réalisée avec adaptation », donc l'activité ne compte qu'une fois. Aucune mesure de l'étude ne change.
- **Objectifs modifiables et visibles au choix (`apps/web`, migration 0153, CDC V2 §2, §8.4) :** but, échéance et visibilité (privé, amis proches, amis) modifiables, idées de cap par sport, objectifs montrés sur la fiche d'un ami. Privé par défaut. L'intitulé se fige dès la première valeur notée, pour que J0, J14 et J28 comparent la même question.
- **Étiquettes de séance, trail et dénivelé (`apps/web`, migration 0152, CDC V2 §3) :** étiquettes par sport et étiquettes personnelles sur une séance ou un créneau de la semaine-type, sport « Trail », D+ et D− repris dans le Bilan, distances prévues saisies en kilomètres. Rien n'est coché d'avance et aucune mesure de l'étude ne change.
- **Chiffres clés du Bilan (`apps/web`, migration 0151, CDC V2 §7.1, §9.4, §13.2) :** régularité comparée aux quatre semaines d'avant, volume total par sport, séances adaptées et encouragements, repère de la semaine prévue et part du Plan B dans les barres, part des séances tenues seul, à deux ou en groupe. Ouvrir le Bilan n'écrit rien et ne change aucune mesure de l'étude.
- **« J'ai fait plus » et « Repos choisi » (`apps/web`, `apps/admin`, migration 0141, CDC V2 §5.2) :** deux réponses de plus à une séance prévue, lues par le Bilan, l'Historique, les tendances et H1. Un repos n'est jamais montré aux amis et ne compte pas comme une séance manquée.
- **Aides autour d'une séance et partage (`apps/web`, CDC V2 §5.2, §9.4, §12.1) :** fiches « Comprendre » par sport, « Coup de mou » sur la séance du jour, et cartes à partager (séance, semaine, 4 semaines) créées sur l'appareil, sans ressenti, lieu, ami ni séance annulée. Aucune mesure de l'étude ne change.
- **Profil & Audit 360° :** ajout de `.agents/profile.md` et du rapport d'audit complet `docs/audit/2026-11-27-rapport.md` (incluant passe visuelle Anti-Slop IA).
- **Socle juridique & RGPD (`apps/web` + `docs/legal/`) :** routes publiques `/mentions-legales`, `/confidentialite` et `/cgu`, pied de page légal, mention RGPD sur `SignUpPage`, registre des traitements (`docs/legal/registre-traitements.md`) et brouillon structuré d'AIPD (`docs/legal/aipd.md`).
- **Prototype V3 (`apps/prototype` + `@myrte/ui`) :** avatars réels du Cercle, diagrammes `d3-sankey`, site vitrine éditorial, export Story 9:16 `1080×1920`, personnalisation sobre et vue chercheur isolée `?admin=1`.

- **Suppression de compte, retrait de l'étude et e-mails (`apps/web`, `supabase/`) :** RPC `delete_my_account` et écran dans Mes données, choix « supprimer ou garder sous un code » après retrait (suppression automatique sous 30 jours), file `email_outbox` et fonction `send-emails` (Resend) pour l'invitation au Cercle, les jalons d'étude et les retours testeurs, modèles d'e-mails d'authentification en français, pages mot de passe oublié et nouveau mot de passe refondues.

### Changed

- **Maquette = vraie application (`apps/prototype`, `apps/web`) :** la maquette affiche désormais les vrais écrans de `apps/web`, construits en mode démo avec des données fictives (`/demo-app/`). Les anciens écrans copiés sont supprimés : une amélioration de l'application arrive toute seule dans la maquette. Voir `docs/development/MAQUETTE.md`.
- **Accessibilité & Design System (`apps/web`, `apps/admin`) :** séparation `<header><nav>` / `<main id="main-content">`, lien d'évitement clavier, support `prefers-reduced-motion` et branchement des tokens/primitives `@myrte/ui`.
- **Performance (`apps/prototype`) :** découpage par `React.lazy` des onglets secondaires, du dashboard admin et des modales feedback/avis (`index.js` initial ramené de `549 kB` à `390 kB` / `113,6 kB` gzip).
- **Direction artistique Anti-Slop (`@myrte/ui`, `apps/prototype`) :** suppression des halos violets ambiants, cibles icônes portées à `44×44 px`, déduplication `Semaine S4`, harmonisation des durées (`2h10`) et nettoyage du jargon interne.

### Fixed

- **Dépendances et admin :** `react-router` 8.5.1 (2 CVE de pollution de prototype), garde de rôle sur `/retours` et `/parametres`, plafonds de taille et de débit sur `submit_feedback_report`.

- **Sécurité & CI :** déclenchement automatique GitHub Actions sur `push` / `pull_request` (`dev`, `main`), comparaison en temps constant du secret `NOTIFICATION_WORKER_SECRET` dans `send-notifications`, et correction de la regex de commentaires SQL `pgTAP` dans `scripts/static-audit.mjs`.
- **Responsive mobile & transitions (`apps/prototype`) :** bascule automatique en navigation basse mobile sous `768 px`, suppression de l'overflow horizontal dans `Bilan` et `Admin`, suppression du `<aside>` fantôme sur `Onboarding J0` et `Admin`, et gestion propre des promesses `startViewTransition` (`AbortError`).
