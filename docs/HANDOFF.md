# Passation projet — Myrte (`docs/HANDOFF.md`)

- **Dernière mise à jour :** 2026-11-27
- **Branche active :** `feat/design-system-v3-foundation`
- **Profil projet :** `.agents/profile.md` (`rigueur : stricte`, `données sensibles : personnelles`, `budget : 0 €/mois`)
- **Audit de référence :** `docs/audit/2026-11-27-rapport.md`

## État courant

- **Lots 1 à 7 appliqués :** CI `push`/`pull_request`, auth temps-constant `send-notifications`, fix regex `static-audit.mjs`, pages légales & docs RGPD (`docs/legal/`), responsive mobile natif `< 768 px`, correction overflow `Bilan`/`Admin`, suppression `<aside>` fantôme et `AbortError`, passe Anti-Slop IA, landmarks WCAG + `@myrte/ui` sur `web`/`admin`, code-splitting `React.lazy` sur `apps/prototype`.
- **Journaux historiques :** les 67 notes de passation techniques V1/offline restent archivées dans `docs/development/` pour traçabilité.

## Prochaines étapes avant lancement `J0`

1. Compléter les champs `[À COMPLÉTER]` (éditeur, contact RGPD, région Supabase, DPA) dans `apps/web/src/pages/{LegalNoticePage,PrivacyPolicyPage}.tsx` et `docs/legal/`.
2. Exécuter la recette complète avec Docker/Supabase démarré (`pnpm test:db`, `pnpm test:e2e`, `pnpm test:e2e:admin`).
3. Porter progressivement les écrans V2 validés du prototype dans `apps/web` en résorbant au passage les 24 warnings `react-hooks/exhaustive-deps` et en découpant `prototype.css` par domaine.
