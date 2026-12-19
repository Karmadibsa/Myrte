# Lanceurs Windows : lequel utiliser

Issue #19. Relevé du 18/12/2026 sur `dev`. Les scripts `.bat` n'ont **pas** été exécutés sous Windows pour ce relevé : c'est une lecture du code, à confirmer par un essai réel.

## Les deux lanceurs recommandés

| Besoin                  | Lanceur                                    | Ce qu'il fait                                                                                                                                                                 |
| ----------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Récupérer le code (Git) | `scripts\01-MYRTE-MISE-A-JOUR.bat`         | Rattache le dossier à `origin/dev` ou fait un `pull --ff-only`. Refuse d'écraser des changements locaux, jamais de `reset --hard` ni de `clean`.                              |
| Installer et tester     | `scripts\02-MYRTE-INSTALLER-ET-TESTER.bat` | Vérifie Node 24.21.0, pnpm, Docker, demande confirmation avant de réinitialiser la base **locale**, lance la gate core puis E2E, et écrit un rapport partageable sans secret. |
| Voir la maquette        | `LANCER-MAQUETTE.bat` (racine)             | Appelle `scripts\launch-prototype.bat`. Nécessite que les dépendances soient installées.                                                                                      |

Tout le reste est interne ou ponctuel. Ne pas les lancer à la main sans raison.

## Scripts internes

| Script                                                                              | Rôle                                                                            | Appelé par                          |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------- |
| `gate-core.bat`                                                                     | installation, `db:start`, **`db:reset`**, `.env`, types, pgTAP, `pnpm check`    | `02-…`, `gate-all.bat`              |
| `gate-e2e.bat`                                                                      | Chromium, provisioning des comptes synthétiques, `test:e2e` et `test:e2e:admin` | `02-…`, `gate-all.bat`              |
| `gate-all.bat`                                                                      | gate core puis E2E, avec confirmation du reset                                  | usage direct (alternative à `02-…`) |
| `install.bat`                                                                       | Node 24.21.0, Corepack, `pnpm install`                                          | à la main                           |
| `setup-local.bat`                                                                   | Node, Docker, Corepack, crée `.env` depuis `.env.example`                       | à la main                           |
| `prepare-lockfile.bat`                                                              | régénère `pnpm-lock.yaml` avec pnpm 12.9.1                                      | ponctuel                            |
| `check.bat`                                                                         | `pnpm check` puis `pnpm test:db`                                                | à la main                           |
| `dev.bat`                                                                           | démarre Supabase local puis `pnpm dev`                                          | à la main                           |
| `launch-prototype.bat`                                                              | serveur Vite de la maquette                                                     | `LANCER-MAQUETTE.bat`               |
| `verify-livrable-2.bat`, `audit-complet-livrable-2.bat`, `lancer-verif-plagiat.bat` | contrôles du mémoire (Python), sans lien avec l'appli                           | à la main                           |

Scripts non `.bat` utilisés par les précédents : `create-safe-diagnostic.ps1` (rapport partageable), `prepare-local-env.ps1`, `check-e2e-env.mjs`, `local-restore-guard.mjs`, `verify-local-restore.mjs`.

## Ce qui est déjà conforme à l'issue

- Ordre des vérifications dans `02-…` : Node, pnpm, Docker, puis gate core (dépendances, Supabase local, `db:reset`, `.env`, types, pgTAP, `pnpm check`), puis E2E.
- Les `.bat` testent `errorlevel` après chaque `call` et sortent avec un code non nul en cas d'échec.
- Le rapport de diagnostic est généré après succès, échec ou annulation, et ne contient pas le journal brut.
- Seule la base Supabase **locale** est visée : `pnpm db:reset` lance `supabase db reset` sans `--linked`, et des tests (`local-supabase-url.test.mjs`, `test-e2e-env.mjs`, `test-local-restore-guard.mjs`) vérifient qu'une URL non locale est refusée.

## Écarts à traiter

1. **`gate-core.bat` lancé seul réinitialise la base locale sans confirmation.** La confirmation existe dans `02-…` et `gate-all.bat`, pas dans `gate-core.bat`. Proposition : ne documenter que `02-…` comme point d'entrée et préfixer `gate-core.bat` d'un avertissement, ou lui faire exiger une variable posée par les deux lanceurs.
2. **Plusieurs points d'entrée font presque la même chose** (`02-…`, `gate-all.bat`, `check.bat`, `install.bat`, `setup-local.bat`). Proposition : garder `02-…` comme seul lanceur utilisateur, renommer les autres avec un préfixe `interne-` ou les déplacer dans `scripts\interne\` une fois qu'un essai Windows confirme qu'aucun chemin ne casse.
3. **Aucun essai Windows** n'a été fait dans cette passe. Toute modification de `.bat` doit être validée par un lancement réel (Windows 11, Docker Desktop ouvert) avant fusion.

## Règle pour les prochaines modifications

Ne pas casser les commandes existantes avant d'avoir documenté la transition ici. Chaque `.bat` ajouté ou renommé met à jour ce tableau.
