# Gate locale Myrte — source de vérité

Cette procédure transforme le snapshot `dev` statiquement audité en base réellement vérifiée. Tant qu'elle n'a pas été exécutée avec succès, Myrte reste **WIP NON VALIDÉ EN EXÉCUTION**.

## Lanceurs Windows depuis un ZIP

Depuis la branche `dev`, telecharger le ZIP et extraire les fichiers. Demarrer Docker Desktop, puis lancer :

1. `scripts\01-MYRTE-MISE-A-JOUR.bat` : initialise Git dans le ZIP, rattache `origin/dev` et applique les futures mises a jour sans reset destructif.
2. `scripts\02-MYRTE-INSTALLER-ET-TESTER.bat` : installe/verifie Node 24.21.0, Corepack/pnpm, demande confirmation avant la remise a zero de Supabase **local**, lance les tests core, prepare automatiquement `.env` avec les comptes synthetiques et execute les tests E2E Web/Admin.

Tableau complet des lanceurs et de leur rôle : `docs/development/WINDOWS-LAUNCHERS.md`.

Le journal local se trouve dans `logs/myrte-tests.log`. Ne pas transmettre de secrets presents dans les logs Supabase. Git ignore les fichiers `*.log` et `.env`. L'automatisation complete n'est pas encore validee sur Windows ; Docker doit etre installe et demarre, winget disponible.

### Diagnostic minimal partageable (issue #16)

À chaque lancement de `scripts\02-MYRTE-INSTALLER-ET-TESTER.bat` (succès, échec ou annulation), `scripts/create-safe-diagnostic.ps1` tente de créer :

- `reports/MYRTE-DIAGNOSTIC-<identifiant>.txt` ;
- `reports/MYRTE-DIAGNOSTIC-<identifiant>.zip`, contenant **uniquement** ce fichier `.txt`.

Ce rapport n'analyse et ne copie **aucun** log brut. Il contient seulement la date UTC, le SHA Git s'il est lisible, une version Node strictement contrôlée, le statut final et l'étape d'arrêt parmi cinq étapes pré-définies. Les étapes suivantes sont marquées `NON_EXECUTE` si la gate a échoué. Une erreur avant l'installation de Node peut donc tout de même être rapportée par PowerShell si celui-ci est disponible.

`logs/myrte-tests.log`, `.env`, cookies, clés, tokens, dumps, traces de navigateur, captures et données de participants **ne sont jamais inclus**. Les deux répertoires `logs` (fichiers `.log`) et `reports` sont exclus de Git. Le ZIP fournit un **diagnostic minimal**, pas les lignes d'échec nécessaires pour corriger chaque test ; pour approfondir un problème, examiner le log brut **sur le PC** et ne communiquer que des extraits manuellement relus et expurgés. Toujours relire aussi le ZIP avant de l'envoyer.

Test de non-régression PowerShell Windows (avec secrets fictifs) :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-safe-diagnostic.ps1
```

Ce test est également lancé par `scripts/gate-core.bat`. Il valide une archive d'échec, une de réussite et une d'annulation. La compatibilité réelle du lanceur Windows et les gates restent **non validées** avant la revue Codex.

## Pré-requis

- Node.js **24.21.0** ;
- Corepack / pnpm ;
- Docker Desktop démarré ;
- accès npm ;
- ports locaux Supabase disponibles ;
- aucun secret réel committé.

Vérifier :

```bash
node --version
corepack enable
pnpm --version
docker version
```

## Raccourci Windows

Pour exécuter toute la partie locale automatisable en mode fail-fast :

```bat
scripts\gate-core.bat
```

Ce script :

- se replace automatiquement à la racine du repo ;
- vérifie Node 24.21.0 ;
- vérifie que Docker répond ;
- exécute avant tout reset les tests de pré-vol, y compris la garde des cibles de restauration PostgreSQL locales (`scripts/test-local-restore-guard.mjs`) ;
- installe les dépendances ;
- démarre et reset Supabase ;
- régénère les types DB ;
- exécute pgTAP ;
- exécute `pnpm check` ;
- vérifie la présence du lockfile.

Il **ne valide pas** Playwright, PWA réelle, Web Push, accessibilité manuelle ni l'audit #10.

## 1. Préparer l'environnement

Sous Windows :

```bat
copy .env.example .env
```

Puis renseigner les valeurs locales Supabase produites par la CLI. Ne jamais mettre de service role dans une variable `VITE_*`.

Pour les tests E2E complets, renseigner localement les credentials synthétiques suivants :

```dotenv
MYRTE_E2E_EMAIL=
MYRTE_E2E_PASSWORD=
MYRTE_ADMIN_E2E_EMAIL=
MYRTE_ADMIN_E2E_PASSWORD=
```

Même lorsqu'il est lancé directement, `pnpm e2e:provision` exécute d'abord le précontrôle des identités, URL, doublons et fichiers `.env` superposés ; si celui-ci échoue, aucun compte n'est modifié.

Avant toute mise à jour Auth, le provisioning vérifie désormais la présence et l'identité de **tous** les comptes synthétiques seedés. Cette vérification dispose de tests de non-régression (`verify-seed-identities.test.mjs`) intégrés à `pnpm test:preflight`. Si l'un manque ou présente une adresse incohérente, il interrompt l'opération avant de modifier les mots de passe. Une erreur de mise à jour Auth survenant ensuite n'est toutefois pas transactionnelle : il faut réinitialiser la base locale et relancer la gate.

Le provisioning est automatisé : `pnpm e2e:provision` met à jour uniquement les identités synthétiques seedées `PTEST01`, `PTEST02`, `PTEST03`, `PTEST04`, `PTEST05`, `PTEST06`, `PTEST07`, `PTEST08` et `research-admin` via l'Auth Admin API **locale**. PTEST02–PTEST08 utilisent le même mot de passe synthétique `MYRTE_E2E_PASSWORD`. PTEST08 est remis en onboarding pending et le blocage PTEST06 → PTEST07 est restauré avant Playwright. L'URL `API_URL` du service actif **et** la clé service role sont lues depuis `supabase status -o env` ; aucune URL de repli n'est utilisée si la CLI ne confirme pas le service actif. La clé n'est jamais envoyée au navigateur ni écrite dans le repo.

Le script refuse de s'exécuter si l'URL Supabase n'est pas strictement locale (`localhost` ou `127.0.0.1`, HTTP, port `54321`, sans identifiants ou chemin) et vérifie également l'URL configurée dans `.env` avant toute mise à jour des comptes synthétiques. Aucun mot de passe de participant réel ne doit être utilisé.

## 2. Installer et figer les dépendances

### Préparer uniquement le lockfile sous Windows (sans Docker)

Pour débloquer la dépendance CI au fichier `pnpm-lock.yaml` indépendamment de Supabase, lancer depuis la racine du dépôt :

```bat
scripts\prepare-lockfile.bat
```

Ce lanceur vérifie Node 24.21.0 et Corepack, utilise la version pnpm déclarée par `packageManager`, exécute `pnpm install --lockfile-only`, puis vérifie la cohérence du lockfile avec `--frozen-lockfile`. Il ne démarre pas Docker, ne reset aucune base et n'exécute ni Vitest ni les builds. Un accès au registre npm reste nécessaire et **le script Windows lui-même n'a pas encore été exécuté dans un environnement Windows réel**.

Après succès, examiner le diff et committer `pnpm-lock.yaml` sur `dev`. Il faut ensuite exécuter `pnpm install --frozen-lockfile` ainsi que la gate locale complète ; la simple présence d'un lockfile ne prouve aucun test vert.

```bash
pnpm install
```

Premier passage attendu : création de `pnpm-lock.yaml`.

Avant promotion, le lockfile doit être committé puis les installations suivantes doivent fonctionner avec :

```bash
pnpm install --frozen-lockfile
```

## 3. Démarrer et reconstruire Supabase

```bash
pnpm db:start
pnpm db:reset
pnpm db:types
```

Le reset doit repartir d'une base locale propre et appliquer **toute** la séquence des migrations.

Après `db:types`, vérifier le diff de `packages/database/src/database.types.ts` et committer uniquement les changements générés cohérents avec le schéma.

## 4. Valider la base

```bash
pnpm test:db
```

Ne pas considérer le nombre de fichiers pgTAP comme une preuve de réussite : seuls les résultats réellement exécutés comptent.

## 5. Valider le code

```bash
pnpm audit:static
pnpm format:check
pnpm lint
pnpm typecheck
pnpm unit
pnpm build
```

`pnpm check` inclut aussi `pnpm test:preflight` (tests unitaires du contrôle de configuration E2E) : ces tests ne nécessitent ni Docker ni connexion à Supabase. Ils ne remplacent pas Playwright.

Ou, une fois les types DB générés :

```bash
pnpm check
```

En cas de correction, rejouer la chaîne complète pertinente et ne pas simplement relancer le dernier test.

### Isolation des serveurs Playwright

Playwright web (port 5173) et admin (port 5174) doivent démarrer leurs propres serveurs de test. Les deux configurations imposent `reuseExistingServer: false`, même hors CI : un serveur préexistant pourrait utiliser une autre base ou d'autres identifiants et invalider la vérification préalable.

Avant `scripts\\gate-e2e.bat`, arrêter les serveurs de développement déjà lancés sur ces ports. Si un port reste occupé, la gate doit échouer, et non réutiliser silencieusement cette instance. Cette garantie n'exonère pas de vérifier Supabase local ni d'exécuter la gate complète.

## Gate E2E Windows

Une fois les comptes synthétiques créés et les 4 variables renseignées dans `.env` :

```bat
scripts\gate-e2e.bat
```

Le script exige Node 24.21.0, Docker opérationnel et un Supabase local démarré, lance les auto-tests du précontrôle (y compris la garde de restauration PostgreSQL, comme `gate-core.bat`), vérifie les credentials web et admin, puis exécute `pnpm exec playwright install chromium` **avant toute modification des comptes synthétiques**. Cette étape peut nécessiter un téléchargement au premier lancement. Il provisionne ensuite les identités seedées locales avec `pnpm e2e:provision`, puis lance Playwright. Il échoue avant les tests si un credential manque ou si Supabase n'est pas local, afin d'empêcher un faux vert ou un provisioning accidentel hors environnement local.

Il exécute ensuite :

- `pnpm test:e2e` ;
- `pnpm test:e2e:admin`.

## 6. Valider le web utilisateur

Avec `MYRTE_E2E_EMAIL` et `MYRTE_E2E_PASSWORD` renseignés :

```bash
pnpm test:e2e
```

Les scénarios préparés couvrent notamment :

- routes publiques/protégées ;
- onboarding one-shot : pending → validation → completion → redirection des utilisateurs déjà onboardés ;
- cycle d’amitié : PTEST02↔PTEST01 ajout exact puis invitation privée, avec acceptation/retrait et nettoyage final ;
- blocage privacy : non-divulgation au bloqué + déblocage par le bloqueur ;
- blocage entrant via ajout exact : réponse neutre, sans fuite de `relationship_blocked` ;
- course blocage/action sociale : encouragement et support request sérialisés par paire ;
- espace Étude participant : contexte + confirmation de retrait annulée sans mutation ;
- permission de partage par défaut : mutation + restauration de l’état initial ;
- pages authentifiées principales ;
- axe automatique sur plusieurs écrans ;
- offline ;
- conflits offline récupérables ;
- cycle création → déplacement/replanification → suppression d'une séance planifiée ;
- tendance explicable : recalcul, preuves et feedback ;
- bilan hebdomadaire : création puis mise à jour avec contrôle de conflit ;
- demande d’encouragement Ami proche : envoi, réponse prédéfinie, suivi et fermeture avec PTEST04/PTEST05 ;
- résultats séance : comme prévu, adaptée, annulée ;
- séance spontanée : création idempotente + Feeling Scale + détail sans faux planning ;
- activité spontanée queueable hors ligne : conservation IndexedDB vérifiée sans fuite de fixture au retour réseau ;
- export personnel : téléchargement JSON + minimisation des identifiants/secrets ;
- nettoyage IndexedDB au logout ;
- prompt update PWA : aucune activation automatique pendant une saisie, consentement explicite requis.

Un test ignoré faute de credentials n'est **pas** une validation verte du parcours authentifié.

## 7. Valider l'admin

Avec `MYRTE_ADMIN_E2E_EMAIL` et `MYRTE_ADMIN_E2E_PASSWORD` renseignés :

```bash
pnpm test:e2e:admin
```

Vérifier au minimum :

- redirection non authentifiée ;
- connexion par mot de passe ;
- impossibilité de contourner la gate AAL2 ;
- écran MFA ;
- accessibilité automatique des écrans de connexion/MFA.

La validation complète après AAL2/TOTP reste à faire avec un environnement de test contrôlé.

## 8. Valider la PWA / offline manuellement

Dans un vrai navigateur :

- vérifier l'installation du Service Worker ;
- confirmer qu'aucune réponse Auth/Data/RPC Supabase n'est mise en cache ;
- vérifier l'update en attente et l'absence de reload forcé pendant une saisie ;
- couper le réseau, créer une saisie queueable, revenir en ligne et vérifier le replay ;
- provoquer un conflit serveur et confirmer qu'aucune donnée plus récente n'est écrasée ;
- se déconnecter et vérifier que drafts + mutations locales sont supprimés.

## 9. Valider Web Push

Préparer des clés VAPID **de test** et les secrets serveur de `supabase/functions/.env.example`.

Tester réellement :

- permission `default/granted/denied` ;
- absence de blocage si aucun Service Worker n'est disponible ;
- abonnement / désabonnement ;
- claim atomique ;
- quiet hours ;
- catégorie désactivée ;
- changement d'heure de séance ;
- bilan déjà terminé ;
- stale claims + retry/backoff ;
- endpoint 404/410 ;
- payload générique ;
- navigation Push limitée au même origin ;
- aucun secret VAPID privé dans le frontend.

## 10. Gate déploiement

Avant expérimentation réelle / production :

- exécuter l'audit #10 ;
- vérifier les headers Netlify/CSP en réponse HTTP réelle ;
- vérifier HTTPS/HSTS ;
- vérifier noindex tant que l'application ne doit pas être indexée ;
- tester backup/restauration selon `docs/operations/BACKUP-RESTORE.md` et l'environnement Supabase retenu ;
- documenter toute exception P1 explicitement.

## CI GitHub

Le workflow GitHub Actions est actuellement **manuel uniquement** (`workflow_dispatch`).

La gate locale reste la source de vérité tant qu'un run manuel GitHub n'a pas prouvé que les jobs peuvent réellement démarrer leurs steps.

Ne pas interpréter l'absence de run automatique comme une validation.

## Résultat attendu

La gate n'est verte que si les commandes applicables ont réellement réussi et si les tests manuels nécessaires ont été observés.

Ne jamais convertir :

> « test écrit »

en :

> « test validé »

sans preuve d'exécution.

### Exécution Playwright sérialisée

Playwright web et admin utilisent volontairement un seul worker. Les fixtures Supabase et comptes synthétiques sont partagés ; exécuter les scénarios en parallèle rendrait les tests métier non déterministes. Ne paralléliser qu'après isolation réelle des données par worker.
