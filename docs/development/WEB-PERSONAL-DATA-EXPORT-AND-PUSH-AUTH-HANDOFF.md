# Myrte — export de données personnelles et permissions Push : portée Auth

**Date : 16 octobre 2026. `dev`, PR #11 Draft.**
Code et tests rédigés/poussés. **Aucun test, lint, typecheck, build, migration, déploiement ou merge exécuté.** Aucun changement de DA.

## Pourquoi cette passe

L'export peut contenir le profil, les réponses libres « pourquoi »/objectif, le suivi de séance et les essais conservés dans IndexedDB. Un téléchargement démarré sous un JWT puis achevé sous un autre JWT **du même UID** ne doit pas publier l'ancienne projection.

Deuxième risque : le contrôle `isValidPersonalExport` vérifiait la version SQL v4, le `profile.user_id` et quelques tableaux, mais pas `practice_profile.user_id`, ni le propriétaire des collections personnelles, ni la présence de toutes les collections. Une réponse serveur malformée pouvait ainsi être téléchargée sous l'étiquette « export complet ».

Enfin, la demande de permission Push peut suspendre longtemps la page. `enableBrowserPush` revalidait le seul UID : le jeton d'une connexion précédente du même compte pouvait revenir une fois la permission accordée.

## Réalisations réellement poussées

### 1. Export JSON local

- `apps/web/src/data-export/local.ts` : `exportMyLocalData(client, userId, expectedAccessToken?)` capture le premier `access_token` Auth (ou exige explicitement celui donné par l'écran). Les contrôles avant et après la transaction IndexedDB demandent **le même UID, le même JWT, le même privacy epoch et un stockage autorisé**. Un changement de JWT rend l'opération `local_export_session_changed`, sans création de fichier.
- `apps/web/src/pages/DataSettingsPage.tsx` : composant remonté au changement de session Auth par une clé mémoire opaque `authSessionInstanceKey` (jamais la valeur du JWT). Le compte, le JWT et la génération d'écran sont comparés avant/après le RPC serveur, la lecture IndexedDB et juste avant chaque `downloadJson`. Les estimations de brouillons locaux asynchrones ne sont affichées que pour la même session.
- Les anciens garde-fous sont conservés : aucun payload d'un autre utilisateur, pas de claimToken dans l'export, pas d'erreur brute du serveur, la copie locale n'affirme jamais une synchronisation confirmée.

### 2. Complétude et appartenance de l'export serveur v4

- `apps/web/src/data-export/validate.ts` vérifie `profile.user_id` **et** `practice_profile.user_id` (pas seulement l'enveloppe `profile`). Les collections portant directement le propriétaire (`practice_profile_changes`, `activity_preferences`, `sessions`, `session_planning_events`, `weekly_reviews`, `weekly_adjustments`, `trends`) exigent `user_id` égal à l'utilisateur exporté pour **chaque** ligne.
- Vérifie que **toutes** les collections de premier niveau figurant dans `supabase/migrations/0090_user_export_blocked_users.sql` sont réellement des tableaux, même vides : résultats de séance, modifications, preuves de tendances, relations sociales minimisées, permissions, encouragements, demandes de soutien et réglages de notifications. Un champ manquant ou `null` n'est pas équivalent à un `[]` reçu.
- `study` peut être `null` pour une personne non participante ; lorsqu'il est présent, l'export doit contenir un `actions: []` vérifiable. La projection sociale minimisée ne contient volontairement pas de `user_id` à vérifier ligne par ligne ; la validation de propriété de ces sous-listes reste l'affaire du RPC SQL et des RLS.
- `apps/web/src/data-export/validate.test.ts` mis à jour avec le **format complet v4** et des cas de propriétaire différent, tableaux manquants, étude absente ou partielle. Tests écrits, pas exécutés.

### 3. Souscription aux notifications système

- `apps/web/src/notifications/push.ts` : `enableBrowserPush` accepte un `expectedAccessToken?` conservé depuis le clic. Le helper Auth exige l'UID **et le JWT d'origine** avant/après les points asynchrones (service worker, boîte de permission, création de subscription) et après l'enregistrement distant. En cas de changement, aucun message de réussite n'est rendu ; l'abonnement créé dans l'intervalle est désabonné lorsque le code peut distinguer celui-ci d'un abonnement existant.
- `disableBrowserPush` prend également l'UID et le JWT attendus en option, en conservant les anciens appels compatibles ; il revérifie le contexte avant le RPC de révocation et avant la désinscription locale. Ce contrôle limite le risque de désinscrire un navigateur désormais utilisé par une autre session.
- `apps/web/src/pages/NotificationSettingsPage.tsx` passe désormais le JWT initial aux actions Enable/Disable et vérifie la session avant d'afficher une confirmation. La demande de permission reste strictement **déclenchée par un clic utilisateur**, jamais automatiquement.

## Cas Codex indispensables

1. Exécuter réellement lint/format, TypeScript, tests unitaires, build et E2E sur `dev`; consigner les résultats et SHA. Aucune réussite n'est présumée.
2. Export serveur : sous JWT A, suspendre `export_my_data`, se reconnecter avec JWT B **du même UID**, libérer A. Aucun Blob/URL ni téléchargement ne doit être créé. Refaire avec autre compte.
3. Export local : suspendre la transaction Dexie entre les deux lectures Auth, changer de JWT, reprendre ; `local_export_session_changed`, pas de fichier. Refaire avec changement de privacy epoch/purge.
4. Vérifier les 23 collections v4 contre `0090_user_export_blocked_users.sql` avec des données synthétiques et un compte réel de recette ; archive avec une section omise => refus. `practice_profile.user_id` ou `sessions[*].user_id` étrangers => refus. Un vrai export sans étude (`study:null`) reste valide. Les listes sociales anonymisées ne sont pas rejetées à tort.
5. Simuler `Notification.requestPermission()` en attente, renouveler le JWT du même UID, puis répondre `granted`. L'ancien enregistrement Push ne doit pas être confirmé ou rattaché sous JWT B. Vérifier le cas d'un abonnement préexistant et le nettoyage d'un nouvel abonnement.
6. Suspendre `revokePushSubscription` pendant le changement de JWT : aucune désinscription du nouvel abonnement côté navigateur ne doit être entreprise depuis l'ancien composant.
7. Vérifier le fonctionnement normal des exports et des réglages Push après relecture, sous session stable, avec vrais navigateurs/notifications et données synthétiques ; respecter les RLS SQL, les journaux sans secrets et la rétention locale de sept jours.

## Contraintes et suite

Les essais SQL doivent être réalisés sous comptes de test, sans exposer de données personnelles. Les protections d'écran complètent et **ne remplacent pas** les RLS côté serveur. Aucun changement de programme sportif ni de DA.

Il reste à Codex l'exécution réelle et la correction éventuelle de l'intégration avant promotion de la PR #11. Claude pourra ensuite proposer une présentation UX plus claire, en justifiant toute alternative, sans réintroduire de fuite ou de faux succès.
