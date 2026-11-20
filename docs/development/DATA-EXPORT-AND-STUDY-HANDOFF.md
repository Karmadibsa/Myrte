# Myrte — export personnel et retrait d'étude : contrat pré-gel

**Référence :** issue #8 et Bible qualité. Code et tests préparés sur `dev` ; **aucune exécution attestée**. Le présent document n'est ni une politique de conservation ni une analyse d'impact juridique.

## Deux exports séparés

### Données du compte serveur

- `export_my_data()` retourne `myrte-user-export-v4` pour le compte authentifié, avec profil, activités, séances, bilans et données sociales conformément aux migrations SQL existantes.
- `apps/web/src/data-export/validate.ts` refuse une réponse `null`, une version inattendue, un format invalide, l'absence de collections essentielles et une identité `profile.user_id` différente du compte présent.
- `DataSettingsPage.tsx` vérifie la session avant la demande et avant de déclencher le téléchargement. Un RPC HTTP 200 mais vide/invalide doit produire un message d'échec **sans fichier**.

### Saisies non synchronisées du navigateur

- `apps/web/src/data-export/local.ts` ne lit que les `drafts` et `mutations` IndexedDB du compte courant. Lecture sous transaction, avec vérification de la session Supabase **avant et après** et contrôle de génération de purge.
- Le fichier `myrte-brouillons-locaux-AAAA-MM-JJ.json` a un format propre `myrte-local-data-v1`. L'indicateur `server_sync: not_confirmed` interdit de confondre copie locale et sauvegarde effective sur le serveur.
- Les textes libres saisis par la personne peuvent être présents. Le fichier est **sensible**, doit rester privé et n'est pas automatiquement communiqué à Myrte ou à l'étude.
- Les jetons de replay `claimToken`, identifiants de compte étrangers et erreurs SQL/RPC brutes ne sont pas exportés. Les anciens `lastError` sont réduits à des codes sûrs.
- Il n'y a aucune modification ni suppression des brouillons lors de cet export, et aucun contact réseau pour leur contenu (hors vérification locale de la session).

## Retrait de l'étude — décision utilisateur, confirmation serveur

- `withdraw_from_study()` est déjà idempotent, ne supprime pas le compte et clôt les actions futures via la logique serveur existante.
- Après une réponse positive **confirmée** (`withdrawn_at`), l'écran Étude conserve immédiatement cet état même si les lectures de rafraîchissement échouent.
- En cas d'échec du chargement initial ou du rafraîchissement, proposer une nouvelle tentative sans déclencher un deuxième retrait automatiquement.
- **Aucune décision ici** sur les données historiques, les extractions recherche antérieures ou `research_data_allowed`. Cela appartient au protocole et au responsable du traitement.

## Tests écrits à confier à Codex

- `apps/web/src/data-export/validate.test.ts` : export faux vert, version périmée, identité incorrecte, collections absentes.
- `apps/web/src/data-export/local.test.ts` : cloisonnement par utilisateur et suppression des détails techniques du fichier.
- `tests/e2e/data-export.spec.ts` : retour RPC `null`, téléchargement séparé du stockage local avec deux utilisateurs synthétiques, cohérence de l'export v4.
- `tests/e2e/study-participant.spec.ts` : échec réseau à l'ouverture, nouvelle tentative, réponse de retrait simulée suivie d'un rechargement en échec, sans modifier la fixture réelle.
- Exécuter avec Vitest/TypeScript/Playwright et des comptes **synthétiques** uniquement. Vérifier les téléchargements sur plusieurs navigateurs, la révocation différée des Object URL, les interruptions après réponse RPC, le changement de compte au milieu d'un export et la disponibilité IndexedDB.

## Restant à arbitrer avant toute suppression complète

Droits et motifs de conservation, données déjà pseudonymisées/exportées, historique de recherche, audits nécessaires, durée et portée de suppression, suppression Push/social et notice de consentement. Aucun bouton ni RPC de suppression totale ne doit être créé à partir d'hypothèses non validées.

**Processus :** développement pré-gel → Codex valide code/tests/migrations/sécurité → Claude UX/DA et critique argumentée → recette finale → décision `main`.
