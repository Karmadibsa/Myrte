# Myrte

Myrte aide des adultes qui commencent, reprennent ou stabilisent une activité physique à construire une pratique compatible avec leur quotidien.

Principe produit : **observer → comprendre → ajuster**.

## État du projet

Ce dépôt contient le **WIP technique du MVP**, volontairement indépendant de la direction artistique :

- monorepo pnpm ;
- `apps/web` et `apps/admin` ;
- packages `ui`, `domain`, `database`, `config`, `test-utils` ;
- routes stables ;
- React / TypeScript / Vite ;
- Supabase local ;
- migrations métier + RLS/GRANT + RPC ;
- RPC atomiques séance / onboarding / bilan / tendances / social ;
- création séance idempotente + édition/report/suppression gardés par RPC ;
- écrans fonctionnels neutres semaine, séance, Cercle, profil, activités, confidentialité, notifications, Étude et aide ;
- Auth utilisateur + reset password + gate admin AAL2/rôle ;
- read models admin pseudonymisés researcher/technical + écrans fonctionnels neutres ;
- export JSON utilisateur + export recherche pseudonymisé audité ;
- seed PTEST01–08 et scénarios H1/H2 ;
- audit statique de sécurité, plans pgTAP et anciennes surfaces RPC faibles ;
- brouillons + file de mutations offline Dexie avec replay contrôlé ;
- PWA `injectManifest`, update différée explicite et socle Web Push ;
- Vitest / Playwright / axe ;
- workflow GitHub Actions présent, mais la validation locale reste obligatoire avant promotion ;
- CSS tokens volontairement neutres jusqu’à validation Figma.

Aucun composant visuel final ne doit être inventé avant l’audit DA/Figma.

## Versions techniques de référence — 5 octobre 2026

Versions stables vérifiées au démarrage du dépôt : Node 24.21.0 LTS, React 19.3.0, Vite 8.3.2, React Router 8.4.0, React Hook Form 7.89.0, Zod 4.6.5, Supabase JS 2.117.2, Vitest 5.0.3, Playwright 1.63.0, vite-plugin-pwa 1.3.0 et Dexie 4.4.6.

## État actuel

Le Sprint 0 est structurellement construit. Les fondations des Sprints 1 à 13 sont maintenant largement implémentées statiquement : base métier, Auth, RLS/RPC, séances éditables/déplaçables/supprimables, bilan hebdomadaire, tendances explicables, Cercle et support H2, paramètres profil/activités/confidentialité/notifications, invitations privées, offline queue, socle Web Push/worker, espace Étude, read models admin et exports privacy/recherche. À la dernière passation technique vérifiée (7 octobre 2026), les migrations vont de `0001` à `0098`, avec **99 fichiers pgTAP écrits** jusqu’à `0098` (`0024` comportant deux fichiers). Ces compteurs décrivent des fichiers présents, pas des tests exécutés. Les contrats serveur couvrent notamment onboarding/profil, planning, bilans, tendances explicables, Cercle, confidentialité, notifications, étude/recherche, historique propriétaire et observabilité technique privacy-safe.

**Le dépôt reste WIP non validé en exécution.** Le build complet et les migrations doivent encore être exécutés sur une machine avec Node 24, accès npm et Docker. Tant que `pnpm db:reset`, `pnpm test:db`, `pnpm check` et `pnpm test:e2e` n'ont pas réussi, ne pas déclarer le Sprint vert.

## Démarrage

```bash
corepack enable
copy .env.example .env
pnpm install
pnpm db:start
pnpm db:reset
pnpm db:types
pnpm dev
```

- Web : http://localhost:5173
- Admin : http://localhost:5174
- Supabase Studio : http://localhost:54323

## Règles d'architecture

- CRUD propriétaire simple : PostgREST via `packages/database`.
- Transition atomique / permission complexe : RPC PostgreSQL.
- Secret / service externe / Web Push : Edge Function.
- Pas d’accès Supabase dispersé dans les composants React.
- Pas de service role côté navigateur.
- Pas de cache Service Worker sur Auth/Data API/RPC/private.
- Pas d’ORM.
- Pas de Realtime au MVP.
- Pas d’avatar uploadé au MVP.
- Pas de message social libre au MVP.
- Les composants UI finaux viennent après validation DA/Figma.

## Branches prévues

- `dev` : intégration / staging synthétique.
- `main` : production.
- branches courtes `feat/<issue>-<slug>`, `fix/<issue>-<slug>`, `chore/<issue>-<slug>`.
- PR vers `dev`, squash merge ; promotion `dev -> main` par PR.

## Données

Le dépôt ne doit contenir **aucune donnée réelle de participant**. Les seeds et tests utilisent uniquement des identités synthétiques `PTESTxx`.

## Validation locale obligatoire avant promotion

Le dépôt peut être versionné sur GitHub en **WIP** avant cette validation afin de sécuriser le travail et faciliter la revue. En revanche, aucune branche ne doit être considérée prête à promouvoir ou déployer tant que le premier passage sur un poste de développement n’a pas produit `pnpm-lock.yaml` puis exécuté :

```bash
pnpm check
pnpm test:db
pnpm test:e2e
pnpm test:e2e:admin
```

Tant que ces commandes n'ont pas réussi, la CI complète reste volontairement conditionnée à la présence de `pnpm-lock.yaml` ; seul l'audit statique est garanti. Le statut reste **WIP NON VALIDÉ EN EXÉCUTION**.

## Documentation de développement

- Gate locale canonique : `docs/development/LOCAL-GATE.md`.
- Notification worker : `docs/operations/NOTIFICATION-WORKER.md`.
- État de passation historique (compteurs datés) : `docs/development/STATUS-2026-10-06.md` ; suivi technique plus récent : `CLAUDE.md` et issue #13.
- Consignes pour Claude Code : `CLAUDE.md`.
