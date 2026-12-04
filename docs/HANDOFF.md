# Passation projet — Myrte (`docs/HANDOFF.md`)

- **Dernière mise à jour :** 2026-12-04
- **Branche active :** `main`
- **Profil projet :** `.agents/profile.md` (`rigueur : stricte`, `données sensibles : personnelles`, `budget : 0 €/mois`)
- **Audit de référence :** `docs/audit/2026-11-27-rapport.md`

## État courant

- **Livrable 2 finalisé, audité et livré (2–3 décembre 2026) :** **22 pages de corps** (dont 6 figures APA 7) + **18 pages d’annexes méthodologiques** (Annexes A à H, dont 51 références APA 7 en Annexe G et déclaration IA en Annexe H), soit **45 pages PDF** déposées sur le dépôt officiel EPITECH (`D-CPM-900-NCY-9-1-cpm-1`, commit `36252ee`) et sur GitHub (`Karmadibsa/Myrte`, commit `7b57519`) après intégration des 7 retours du référent pédagogique (`Lucas BRIGNON`) et audit plagiat sémantique double modèle (`0` alerte).
- **Champs légaux & RGPD complétés (4 décembre 2026) :** `0` `[À COMPLÉTER]` restant ; `docs/operations/INCIDENT-RGPD-72H.md` renseigné (`momper.axel.99@gmail.com`, téléphone d’astreinte conservé hors dépôt Git) ; domaine cible `https://myrte-app.axel-momper.fr` (`axel-momper.fr`) intégré dans `apps/web/src/pages/LegalNoticePage.tsx`, `docs/legal/registre-traitements.md` et `docs/legal/aipd.md` ; plafond pilote aligné à `15` participants max jusqu’au `29/03/2027` (clôture `30/04/2027`).
- **Lots 1 à 7 appliqués :** CI `push`/`pull_request`, auth temps-constant `send-notifications`, fix regex `static-audit.mjs`, pages légales & docs RGPD (`docs/legal/`), responsive mobile natif `< 768 px`, correction overflow `Bilan`/`Admin`, suppression `<aside>` fantôme et `AbortError`, passe Anti-Slop IA, landmarks WCAG + `@myrte/ui` sur `web`/`admin`, code-splitting `React.lazy` sur `apps/prototype`.
- **Journaux historiques :** les 67 notes de passation techniques V1/offline restent archivées dans `docs/development/` pour traçabilité.

## Prochaines étapes avant lancement `J0`

1. Vitrine + déploiement maquette interactive V3 (`apps/prototype`) sur Netlify (`myrte-app.axel-momper.fr` / domaine `axel-momper.fr`) + vérification rapide des coordonnées LCEN dans le profil du compte Netlify.
2. Portage V2 dans `apps/web` + `apps/admin` (résorber au passage les 24 warnings `react-hooks/exhaustive-deps`, découper `prototype.css` par domaine) et exécuter la recette complète avec Docker/Supabase démarré (`pnpm test:db`, `pnpm test:e2e`, `pnpm test:e2e:admin`, audit RGAA manuel).
3. Provisionner Supabase prod en région UE (figée au déploiement), archiver les DPA signés (Netlify/Supabase) et **finaliser l’AIPD complète (`WP 248`)** avant `J0` et le dépôt du **Livrable 3 (`10/02/2027`)**.
