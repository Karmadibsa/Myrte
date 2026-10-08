# Consolidation GitHub Myrte — 8 octobre 2026

## État vérifié

- Deux branches distantes seulement : `main` et `dev` (inventaire GitHub du 8 octobre 2026).
- Une PR ouverte : [#11](https://github.com/Karmadibsa/Myrte/pull/11), `dev` → `main`, **Draft / non mergée**.
- À l'inventaire : `dev` était en avance de **555 commits**, sans commit manquant depuis `main` (comparaison GitHub). Le décompte évoluera avec les corrections suivantes.
- Toute l'intégration actuelle est **déjà sur `dev`** : il n'y a rien à « merger sur dev » depuis une autre branche.
- Aucune branche obsolète à supprimer dans l'état observé.
- **Ne pas interpréter « mergeable » comme « testé ».** Aucun résultat d'exécution de la gate locale complète n'est disponible.
- 97 migrations SQL et 98 fichiers pgTAP *écrits*, non validés en exécution.
- `pnpm-lock.yaml` doit encore être généré/revu et committé.

## Décision de consolidation

1. **Conserver `main` inchangée** jusqu'à la gate complète et la revue finale.
2. **Conserver `dev`** comme branche unique d'intégration du MVP technique. Ne pas créer de branche supplémentaire uniquement pour faire du rangement.
3. Pour les changements risqués, utiliser une branche courte depuis `dev`, PR vers `dev`, revue/tests, puis suppression de branche **après** fusion vérifiée. Des changements simples peuvent continuer sur `dev` tant que ce dépôt est utilisé en mode pré-validation.
4. **Ne supprimer aucune branche contenant un commit absent de `dev`/`main`**, ni branche rattachée à une PR ouverte. À date, rien à supprimer.
5. Garder la PR #11 en Draft comme dossier de référence et fermer les issues seulement après validation effective de leurs critères. Ne pas réactiver la CI automatique.
6. **DA/UX finale réservée à Claude/Figma** ; Claude est expressément autorisé à critiquer le code et les règles métier, en justifiant alternatives et compromis.

## Gate obligatoire avant merge vers main

**Raccourci Windows recommandé** : `scripts\gate-all.bat` enchaîne la gate core puis les E2E, vérifie Node 24.21.0, Docker, Corepack, les identités E2E synthétiques et l'URL HTTP locale Supabase avant toute action destructive, demande une confirmation avant le reset Supabase local et s'arrête au premier échec. Ce script ne remplace pas les contrôles manuels.


Exécuter sur un **clone local Windows propre**, après avoir sécurisé les modifications locales éventuelles. Ne pas exécuter le reset DB sur une base réelle.

- [ ] `scripts\gate-core.bat` : installation, `pnpm-lock.yaml`, Supabase local, `db:reset`, génération des types, pgTAP, static audit, format, lint, TS, tests unitaires et build.
- [ ] Examiner les différences de types DB et du lockfile ; committer les fichiers générés pertinents.
- [ ] `scripts\gate-e2e.bat` sur des comptes **synthétiques locaux** : parcours web et admin.
- [ ] Tester manuellement IndexedDB/offline (multi-onglets, fermeture brutale et reprise, idempotence), PWA, Web Push et accessibilité.
- [ ] Exécuter l'audit #10 : sécurité RLS/GRANT, restauration backup, migrations et confidentialité.
- [ ] Résoudre les échecs, rejouer les gates, puis faire relire la PR complète, y compris par Claude.
- [ ] Seulement ensuite décider du merge `dev` → `main` via PR #11, sans réécriture d'historique et sans force push.

## Éléments ouverts

- [#3 — Gate locale](https://github.com/Karmadibsa/Myrte/issues/3)
- [#6 — E2E](https://github.com/Karmadibsa/Myrte/issues/6)
- [#7 — Conflits offline](https://github.com/Karmadibsa/Myrte/issues/7)
- [#10 — Audit final](https://github.com/Karmadibsa/Myrte/issues/10)
- [#11 — PR dev vers main](https://github.com/Karmadibsa/Myrte/pull/11)

## Critère de fin

On pourra dire **« MVP consolidé et prêt pour main »** uniquement après preuves d'exécution et revue satisfaisante. En l'état, il est **consolidé sur dev au niveau Git**, mais encore **non validé en exécution**.
