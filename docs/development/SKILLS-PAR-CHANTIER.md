# Quel skill pour quel chantier

Guide de choix des skills d'agent pour Myrte (état au 18/12/2026). Il ne remplace ni le `CLAUDE.md` ni le Cahier des Charges V2 : en cas de conflit, le CDC V2 et le `CLAUDE.md` gagnent toujours.

Deux sources :

- **Suite d'Axel** : <https://github.com/Karmadibsa/agent-skills-suite> (26 skills, format agentskills.io). Base par défaut.
- **agent-skills d'Addy Osmani** : <https://github.com/addyosmani/agent-skills> (26 skills). Complément ciblé, 4 skills seulement.

> Cette note est établie à partir des README et des listes de skills, pas d'une lecture détaillée de chaque `SKILL.md`. À vérifier skill par skill avant le premier usage.

## Règles communes (priment sur tout skill)

- Aucun push sur `main`. Branche courte issue de `dev` (`feat/`, `ui/`, `fix/`, `db/`, `docs/`), PR vers `dev`, checklist de `.github/pull_request_template.md`.
- Un skill peut proposer, jamais imposer : sortie contraire au CDC V2 = on suit le CDC.
- Aucune donnée réelle de participant dans le code, les tests ou les captures (jeu fictif _Le Cercle d'Axel_ ou `PTESTxx`).
- Mise en ligne Netlify uniquement avec le feu vert explicite d'Axel.
- Un skill de revue (`design-excellence-review`, `full-project-audit`) est en lecture seule : les corrections passent par une PR séparée.

## Par chantier

| Chantier                                                                      | Skills (suite d'Axel)                                                                      | Complément (Addy Osmani)                                          |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| UI premium, style, mobile                                                     | `ux-ui-design`, `ux-art-direction`, `ux-component-library`, `brand-ui-redesign` si refonte | —                                                                 |
| Motion Design System (tokens, FLIP, View Transitions, reduced-motion, 60 FPS) | `ux-motion-design`                                                                         | —                                                                 |
| Maquette `apps/prototype`, formulaires, navigation                            | `ux-forms-navigation`, `ux-fundamentals-audit`                                             | —                                                                 |
| « Bug ou idée ? »                                                             | `ux-feedback-module`                                                                       | —                                                                 |
| Fausses données vivantes                                                      | `synthetic-data`                                                                           | —                                                                 |
| Bilan, Sankey, admin chercheur                                                | `ux-dataviz-admin`                                                                         | —                                                                 |
| Accessibilité WCAG 2.2                                                        | `ux-fundamentals-audit`                                                                    | —                                                                 |
| Revue de design indépendante                                                  | `design-excellence-review`                                                                 | —                                                                 |
| Sécurité, RLS, secrets                                                        | `clean-code-security`, `api-data-architecture`                                             | —                                                                 |
| RGPD, consentement art. 9, retrait de l'étude                                 | `legal-compliance`, `api-data-architecture`                                                | —                                                                 |
| Audit global du dépôt                                                         | `full-project-audit`                                                                       | —                                                                 |
| Tests, Lighthouse, EcoIndex, Core Web Vitals                                  | `qa-perf-observability`                                                                    | `browser-testing-with-devtools` (recette mobile/sombre en direct) |
| Gate honnête (pas d'« arrangement » des checks)                               | —                                                                                          | `constraint-driven-development`                                   |
| Relecture des PR avant merge                                                  | —                                                                                          | `code-review-and-quality`, `doubt-driven-development`             |
| Déploiement, rollback                                                         | `release-deployment`                                                                       | —                                                                 |
| Spec et découpage (conformité CDC V2)                                         | `product-spec-docs`, `project-discovery-validation`                                        | —                                                                 |
| Livrable 3 (rapport, soutenance)                                              | `academic-writing`, `decision-reporting`, `presentation-html`                              | —                                                                 |
| Gouvernance, licences, `SECURITY.md`                                          | `oss-governance`                                                                           | —                                                                 |

Point d'entrée en cas de doute : `start-here`.

## Non retenus pour l'instant

Skills d'Addy Osmani faisant doublon avec la suite d'Axel (`frontend-ui-engineering`, `security-and-hardening`, `performance-optimization`, `accessibility-engineering`, etc.), ainsi que `observability-and-instrumentation`, `deprecation-and-migration` et `api-and-interface-design`.

## Licences

La documentation de la suite d'Axel est sous CC BY-NC-SA 4.0, ses scripts sous MIT. Ne pas copier de contenu de skill dans ce dépôt sans le mentionner.
