# Myrte — création de séances : Auth, nettoyage local et file hors ligne

**Date : 16 octobre 2026. Branche `dev`, PR #11 Draft.**
Changements de code, tests et passation poussés. **Aucune exécution de tests, typecheck, lint, build, migration, déploiement ou fusion.** `main` inchangée, DA déléguée à Claude.

## Défauts analysés

- La création planifiée (`WeekPage`) ne suivait que l'UID dans `sameSession`. Une reconnexion du même compte ou un rafraîchissement Auth en pleine mutation pouvait faire accepter un ancien résultat comme le résultat de la nouvelle session.
- Elle n'avait pas de contrôle de révision Dexie **entre** la barrière `potentiallySent:true` et `createPlannedSession`, créant une fenêtre de concurrence multi-onglets.
- Sur les pages planifiée, spontanée, édition de séance, résultat et bilan, le nettoyage `removeDraftGuarded` pouvait échouer ou retourner `conflict`, mais la fonction de fin ne retournait aucune preuve de suppression ; certaines pages réinitialisaient le formulaire et ses garde-fous malgré l'échec local.
- Après une mise en file hors ligne réussie puis un nettoyage de brouillon échoué, le formulaire planifié/spontané peut survivre au F5. Le même `clientRequestId` reste associé à une opération locale ; sans prélecture de la file, la page peut essayer d'envoyer directement ce même intent une seconde fois. Le contrat d'idempotence SQL protège de nombreuses répétitions, mais l'UI ne doit pas ignorer les mutations locales toujours en attente.
- Une suppression volontaire de brouillon planifié pouvait démarrer après un dialogue natif alors que l'utilisateur avait changé de jeton entre-temps.

## Travail réellement livré

### Création planifiée — `apps/web/src/pages/WeekPage.tsx`

- Remontage instantané du formulaire sur remplacement de la session Auth grâce à `authSessionInstanceKey(session)`. La clé React reste opaque, **sans JWT**.
- `sameSession(owner,token)` capture et compare l'UID et le `access_token` d'origine en mémoire et via `supabase.auth.getSession()`. Même exigence avant envoi, après RPC, pendant l'archivage en file hors ligne, pendant la vérification du reçu original en lecture seule et pendant la conservation d'une réponse incertaine.
- Nouvelle vérification de la version du brouillon IndexedDB **après** persistance de la barrière write-ahead et **avant** le RPC métier. Une édition dans un autre onglet stoppe cette tentative.
- Confirmation `window.confirm` de suppression de brouillon : le jeton est capturé **avant** le dialogue, revalidé ensuite et après attente des sauvegardes locales.
- `finishDraft` retourne désormais `Promise<boolean>`. L'écran ne réinitialise l'intention, la clé de requête et les champs qu'après succès réel du nettoyage local gardé. Un conflit ou une erreur IndexedDB bloque le formulaire : cela **ne retire pas la confirmation serveur ou la file déjà créée**, mais empêche de les confondre avec un formulaire neuf.

### Règle commune aux résultats/éditions/bilans/activités spontanées

`SpontaneousSessionPage`, `SessionPage`, `SessionEditPage`, `WeeklyReviewsPage` : les fonctions de fin de brouillon rendent également un booléen attestant un nettoyage effectif. Leurs appels vérifient ce résultat avant de lever les états `fallbackInput`, `potentiallySent`, `uncertainOperation`, `queued` ou avant de naviguer. Un échec active `localConflict` et préserve l'ancien identifiant de tentative pour récupération.

Ce mécanisme s'ajoute aux garde-fous antérieurs de lecture sûre, révision Dexie et idempotence SQL. Il ne change aucune durée de rétention ni politique de suppression liée à la déconnexion.

### Contrôle de création déjà en file

Nouveau `apps/web/src/offline/creation-queue.ts` :

- `pendingCreationRequestStatus` lit une collection de mutations du compte et recherche le **même kind + userId + clientRequestId**. Toutes les issues `pending`, `syncing`, `failed` et `conflict` bloquent une seconde tentative.
- `getPendingCreationRequestStatus` relit la vraie file propriétaire via `readOwnedLocalQueue`, sans muter ni exposer le payload. Une erreur de lecture est bloquante.
- `WeekPage` et `SpontaneousSessionPage` effectuent ce contrôle juste avant de mettre en file ou d'appeler le RPC de création. Toute collision ou erreur locale active `localConflict` et empêche de créer une nouvelle tentative depuis ce formulaire.

Test **rédigé, non exécuté** : `apps/web/src/offline/creation-queue.test.ts` (tous statuts, comptes distincts, deux kinds, UUID différents, payloads malformés, file vraiment vide).

## Validation Codex nécessaire avant merge

1. Lancer et enregistrer les scripts format/lint/TypeScript/unit/build/E2E du dépôt, puis réparer les problèmes trouvés ; aucun résultat n'a été présumé ici.
2. Planifier une séance hors ligne, interrompre juste après `queueOfflineMutation`, simuler `removeDraftGuarded` rejeté. F5, clic sur **Enregistrer** en ligne : aucun deuxième RPC ou seconde mise en file avec le même UUID ; l'utilisateur reçoit une alerte et conserve le brouillon.
3. Refaire le scénario pour une activité spontanée et pour les statuts `pending`, `syncing`, `failed`, `conflict`. Contrôler que l'absence réelle de file n'interdit pas la création normale et que l'échec de lecture Dexie bloque l'envoi.
4. En ligne, faire accepter une création puis rendre le nettoyage local indisponible : le résultat côté serveur est conservé, mais le formulaire ne se remet pas à zéro et ne présente pas l'ancien UUID comme un nouvel intent.
5. Répéter la défaillance de nettoyage après un résultat, une modification/suppression de séance et un bilan : ni suppression du marqueur incertain ni faux succès de restauration du formulaire.
6. Changer de JWT tout en gardant le même UID pendant `createPlannedSession`, pendant la recherche `findOwnSessionReceipt` et dans la fenêtre `window.confirm` ; l'ancienne réponse ne modifie pas la nouvelle session.
7. Modifier le brouillon planifié dans un autre onglet après `potentiallySent:true` et avant dispatch : aucun RPC de création ne part depuis l'ancienne copie. Refaire avec payload incomplet, journaliser les assertions uniquement avec des données de test synthétiques.
8. Vérifier que les erreurs d'une lecture Auth ou Dexie ne sont pas exposées comme données privées, que les parcours de secours en lecture seule restent accessibles, et que l'export local permet une récupération sûre.

## Contraintes de conception

Pas de programme prescriptif, pas de changement de produit ou DA, pas de données envoyées à un service externe supplémentaire. Claude peut critiquer et améliorer la conception visuelle en motivant les alternatives, mais ne doit pas supprimer les barrières Auth, les protections Dexie ou la distinction « enregistré » / « réponse incertaine ».
