# MYRTE — Fiche relation : confidentialité et permissions en lecture cohérente

**16 octobre 2026 — développement sur `dev`, tests écrits et non exécutés.**

Le détail d'une relation affichait le nom, l'objectif partagé, les préférences de notification et les permissions effectives sans isoler toutes les réponses asynchrones par compte et par identifiant d'amitié. En changeant rapidement de fiche ou de compte, des anciennes valeurs pouvaient rester visibles, et une erreur d'une seule des quatre projections pouvait être présentée comme « Non » sur une permission dont l'état réel était inconnu.

La page attache maintenant toutes les valeurs à `user.id` ET au `relationId` demandé. Le helper `visibleRelationState` masque les données dès le rendu, avant les nouveaux effets React. `refresh` attend que les quatre projections (exceptions, partage effectif, notifications personnelles, résumé social) aient réussi, puis publie l'ensemble de manière cohérente ; une erreur ne devient jamais une permission faussement refusée. Les actions sont protégées par un verrou synchrone et une vérification de cycle de vie ; en cas d'échec réseau, l'application relit le serveur au lieu de présumer l'écriture inexistante.

**Codex :** compiler, linter et exécuter Vitest `social/relation-state.test.ts` et les E2E du Cercle. Reproduire la navigation rapide A→B entre fiches, changer de compte avec la requête `get_effective_sharing_for_person` suspendue, simuler un refus d'une seule projection, et un double clic sur une permission ou un blocage. Vérifier que les RLS restent la vraie autorité de partage. Aucune mutation de production et aucune refonte DA.
