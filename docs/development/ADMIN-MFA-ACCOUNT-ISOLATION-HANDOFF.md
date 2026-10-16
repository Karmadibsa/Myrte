# Myrte Admin — comptes, rôles AAL2 et relance MFA

**16 octobre 2026 — code, tests et passation préparés sur `dev`. Aucun test/build/SQL exécuté dans cette passe.**
`main`, DA et schéma Supabase inchangés.

## Problèmes constatés dans le code avant correction

1. **Fuite transitoire de droits entre deux sessions :** `AdminAal2Gate` avait deux états React distincts, `gate = allowed` et `roles = [...]`, sans identifiant de compte associé. Lors du premier rendu après une bascule de compte, React n'a pas encore exécuté le cleanup du `useEffect` précédent ; l'ancienne shell/rôles pouvait brièvement être rendue sous le nouveau compte. Les RLS/RPC serveur restent autoritaires, mais cette exposition UI n'est pas acceptable.
2. **Autorisations réutilisées après changement de session du même compte :** le garde ne dépendait que de `user?.id`. Une nouvelle session (ou refresh) portant le même identifiant n'obligeait pas immédiatement à revérifier AAL2 et les rôles.
3. **Bouton MFA « Réessayer » inopérant :** `MfaPage` remettait `startedForUser.current` à `null` et affichait `loading`, mais cette mutation de ref n'affectait pas les dépendances du `useEffect`. Un refus temporaire de la lecture d'assurance ou des facteurs pouvait laisser la page bloquée indéfiniment sur « Préparation du deuxième facteur ».
4. **Secret d'enrôlement entre comptes :** le composant MFA pouvait encore afficher un ancien état `enroll` contenant le QR/TOTP secret lors du premier rendu d'un changement de compte. Les actions de vérification MFA tardives pouvaient tenter de naviguer après démontage.

## Modifications

- `apps/admin/src/auth/admin-gate-state.ts` : état unique `AdminGateResolution` avec `userId`, **référence opaque de session** (jamais sérialisée/affichée), phase et rôles. `currentAdminGate` refuse systématiquement l'état autorisé si **le compte ou la session active** ne correspond plus à la résolution AAL2/rôles. Aucun rôle fourni dans les phases non autorisées.
- `apps/admin/src/auth/AdminAal2Gate.tsx` : une seule résolution atomique au lieu de `gate` et `roles` séparés ; vérification calculée **au rendu**, avant qu'un ancien effet puisse exposer un écran, puis nouvelle requête AAL2 et rôles sur changement de compte ou de session. Requêtes tardives annulées par le cleanup de `useEffect`.
- `apps/admin/src/pages/MfaPage.tsx` : un composant d'enrôlement **keyed par `user.id`** réinitialise intégralement l'état QR/secret/code lors d'une bascule ; la session absente renvoie à `/connexion` ; `retryVersion` déclenche effectivement une nouvelle lecture MFA ; une vérification TOTP terminée tardivement ne navigue que si le composant existe toujours et que `supabase.auth.getSession()` renvoie le même compte.
- **Pas de modification des habilitations métier ni de GRANT/RLS**, et aucune extension d'accès : le principe demeure **AAL2 + rôle admin**, avec contrôle serveur indépendant.

## Tests écrits, non exécutés

- `apps/admin/src/auth/admin-gate-state.test.ts` : changement de compte et de session du même compte, AAL1/error/forbidden, rôle vide ou autre compte ; aucun ancien rôle n'est transmis.
- `tests/e2e-admin/admin-mfa-retry.spec.ts` : identifiants admin AAL1 synthétiques, échec HTTP simulé de `/auth/v1/factors`, clic sur « Réessayer », vérification qu'une **seconde** requête a réellement lieu et que les menus admin ne s'affichent pas.
- Rejouer `tests/e2e-admin/admin-auth.spec.ts`, `admin-unknown-route.spec.ts`, `apps/admin/src/auth/mfa-qr.test.ts` et tous les unit tests, TypeScript, lint et build.

## Critères d'acceptation supplémentaires pour Codex

1. Exécuter le scénario d'authentification **AAL2 compte A → AAL1 compte B** dans deux onglets, avec ancien RPC `get_my_admin_roles` retardé. Au tout premier rendu du compte B, aucune donnée ni menu du compte A ne doit apparaître ; test avec même identifiant mais nouvelle session et factor AAL1.
2. Exécuter un refus MFA temporaire, puis « Réessayer » après récupération réseau, et un **double clic / retour en arrière / fermeture d'onglet** pendant `verifyTotpFactor`. Vérifier qu'aucun vieux QR secret ou rôle n'est visible après bascule de compte.
3. Vérifier RLS/GRANT : refus effectif des exports/participants avec AAL1, utilisateur non admin ou rôle technique (pas seulement absence de lien).
4. Installer le workspace sur un commit identifié, exécuter `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm unit`, `pnpm build`, `pnpm test:e2e:admin` avec des comptes **synthétiques**, produire les logs et verdicts. Ne déclarer aucune gate verte sans exécution.

### À Claude

Les invariants d'accès et la non-divulgation du secret TOTP priment sur la présentation. Claude peut proposer des parcours MFA plus clairs et critiquer les textes ou l'organisation, **avec justification**, sans afficher des données avant validation Auth/AAL2/rôle.


## Complément — session MFA et paramètres (16 octobre 2026, deuxième passe)

**Risque constaté dans le code** : `AdminSettingsPage` mémorisait ses rôles et son assurance dans des états indépendants, avec un `useEffect([])`. Une page laissée ouverte pendant un changement de compte ou un renouvellement de session pouvait afficher les anciens rôles/AAL, voire transformer une erreur de lecture en faux « Aucun rôle ». `MfaPage` masquait déjà le secret au changement de compte, mais n'isolait pas son composant d'enrôlement au remplacement de session **du même utilisateur**. Les anciennes préparations pouvaient continuer les requêtes de nettoyage/création MFA après une bascule d'identifiants. Enfin `AuthProvider` ne gérait pas le rejet de `auth.getSession()` au démarrage (risque d'écran « Chargement… » infini).

**Code réellement poussé** :

- Nouveau `apps/admin/src/pages/admin-settings-state.ts` et tests : résultat **atomique** `{userId,authSession,phase,aal,roles,error}`, présenté uniquement si propriétaire et référence de session correspondent. Aucune donnée n'est conservée à l'écran pendant une transition ou une erreur. `AdminSettingsPage` recharge sur `user?.id` et `session`, gère l'annulation des réponses tardives, affiche un état d'attente et un bouton « Réessayer ».
- Nouveau `apps/admin/src/auth/mfa-page-scope.ts` et tests : le **compteur local opaque** `revision` change pour tout nouveau compte ou objet de session, sans utiliser de JWT, clé TOTP ou données privées dans la clé React. Avant même le `useEffect` de bascule, `MfaPage` rend un état neutre ; le composant `AccountMfaPage` est remonté avec la nouvelle clé lorsque le nouveau compte ET sa session sont établis.
- Pour la préparation MFA, la session courante est vérifiée par `auth.getSession()`, identité **et JWT d'origine** avant toute requête de suppression d'un enrôlement incomplet ou de création TOTP, et après chaque RPC. Une ancienne instance annulée ne tente **plus** d'appeler `unenrollMfaFactor` de compensation sous une session qui a pu changer ; si l'enrôlement était réellement créé, son nettoyage normal sera tenté lors de la prochaine visite authentifiée. Avant d'envoyer un code TOTP, une vérification de session d'origine est refaite ; **après** un TOTP vérifié, seul le compte est comparé, car l'élévation d'assurance renouvelle précisément le jeton.
- `apps/admin/src/auth/AuthProvider.tsx` traite explicitement l'erreur ou l'exception du premier `auth.getSession()` et présente l'accès déconnecté au lieu de laisser `loading` bloqué. Les réponses initiales ne réécrasent pas un événement Auth déjà observé.

**Tests écrits, non exécutés** : `apps/admin/src/pages/admin-settings-state.test.ts` (changement de compte, session renouvelée, lecture en erreur, attente), compléments à `apps/admin/src/auth/mfa-page-scope.test.ts` (cache QR/session, validation stricte du JWT avant mutations). Les suites déjà listées dans ce document restent à exécuter ; aucune migration n'a été appliquée.

**Gates complémentaires pour Codex** : vérifier un `TOKEN_REFRESHED` avec identifiant utilisateur inchangé pendant affichage QR, une coupure de `auth.getSession()` au chargement, une session perdue pendant `listFactors`, `unenroll`, `enroll` et `challenge/verify`. Confirmer que ni le secret de l'ancienne session ni ses rôles/assurances ne reparaissent, qu'un enrôlement incomplet peut être repris sous le **bon** compte, et que le navigateur ne crée ni n'efface un facteur sous un compte étranger. Utiliser des comptes synthétiques; exécuter build, TypeScript, lint, Vitest et Playwright et documenter les résultats réels. Une vérification côté UI ne remplace jamais les protections Auth et permissions serveur.
