# Myrte — consolidation : résultat de séance unique dans la file locale

**Date : 16 octobre 2026. Dépôt `Karmadibsa/Myrte`, branche `dev`, PR #11 Draft.**
**Modifications poussées ; tests seulement rédigés, jamais exécutés.** Aucune commande de validation, migration, build, déploiement ou merge. `main` et la DA restent inchangées.

## Défauts concrets relevés par lecture du code

1. Deux onglets pouvaient valider l'absence de résultat local pour **la même séance**, chacun avec un **clientRequestId différent**, puis faire chacun `queueOfflineMutation`. Le seul verrou atomique en Dexie portait sur `mutationId = record_session_result:<UUID>`, donc leurs identifiants distincts évitaient la collision. Un second résultat pouvait ainsi rester en file pour la même séance. Une confirmation serveur optimiste ne remplace pas l'interdiction de créer deux intentions locales pour une seule séance.
2. `SessionPage` gérait une collision Dexie de manière générique et ne positionnait pas `localConflict` pour éviter que le formulaire propose un nouvel envoi sous une autre clé.
3. `queueOfflineMutation` ne signalait pas aux vues de l'application une **écriture réellement commitée** si la session Auth changeait juste après ce commit. Le code levait à juste titre `offline_mutation_session_changed`, mais le changement IndexedDB était déjà durable : le nouveau contexte devait pouvoir rafraîchir sa file sans prétendre que l'ancien appel avait réussi.
4. `replay-dispatch-preflight.test.ts` contenait une assertion trompeuse : il attendait qu'un changement de `clientRequestId` rende invalide **l'identité d'un bilan hebdomadaire**. Or les bilans sont délibérément indexés par `userId + weekStart`, indépendamment de leur UUID. Le test aurait poussé Codex à modifier le bon contrat métier.
5. `OfflineSyncStatus` affichait parfois un ancien avertissement « action périmée » indexé uniquement par UID + mutation ID, avant l'effet de nettoyage d'une nouvelle session JWT du même UID. Le bouton « Réessayer » était également visible si un ancien `claimToken` existait, bien que le moteur bas niveau refusât alors l'action.

## Correctifs poussés sur `dev`

### Enqueue atomique du résultat, indépendant de l'UUID

- Dans `offline/queue-preflight-integrity.ts`, nouveau `assertNoOtherQueuedSessionResult(rows, ownerId, queuedId, sessionId)`.
- Le helper examine les entrées appartenant à l'utilisateur ; un autre `record_session_result` portant le **même sessionId**, même avec un **autre UUID**, est traité comme collision, quel que soit l'état en file (`pending`, `syncing`, `failed`, `conflict`). Une ligne possédée au type inconnu ou un autre résultat à `sessionId` illisible est également bloquant. Un autre compte, un type connu sans lien ou un résultat d'une autre séance ne bloque pas. La ligne **portant la même clé** est traitée par l'ancienne validation d'identité/payload, pour préserver la répétition réellement idempotente.
- `queueOfflineMutation` réalise ce contrôle **à l'intérieur de la transaction `readwrite` sur la table Dexie mutations**, après normalisation Zod et juste avant l'ajout. L'index `userId` fournit l'ensemble des tentatives locales du compte. Cette atomicité empêche deux écritures concurrentes sur la même table de valider indépendamment une file vide.
- Exception de collision inchangée : `offline_mutation_id_reused_with_different_payload`, sans contenu privé, pouvant être reconnue par les écrans.
- `SessionPage` utilise `isOfflineMutationIdentityCollision`, active `localConflict` et explique qu'une autre copie locale de ce résultat peut exister ; pas de second envoi silencieux.

### Après un commit local suivi d'une rotation JWT

- `offline/mutations.ts` émet `notifyLocalQueueChanged()` dès que la transaction Dexie est commitée **et que l'époque de confidentialité demeure valide**, avant de vérifier que le JWT d'origine est toujours celui de Supabase.
- Si JWT A a été remplacé par B, la ligne reste conservée, aucun succès n'est retourné à l'ancien formulaire et la nouvelle vue peut recharger l'état via le signal anonyme. Aucun identifiant utilisateur, texte de séance ou jeton ne traverse le BroadcastChannel/localStorage.

### Vue de la file et contrats de test

- `OfflineSyncStatus` indexe désormais l'avertissement « action périmée » sur **l'instance Auth exacte** en plus du UID et mutation ID. La nouvelle session ne récupère pas l'avertissement transitoire de l'ancienne.
- Le bouton « Réessayer » est masqué tant qu'un `claimToken` subsiste : cohérent avec le refus bas niveau déjà présent dans `retryFailedMutation`.
- `replay-dispatch-preflight.test.ts` distingue les trois opérations à identité UUID (séance planifiée, spontanée, résultat) du bilan à identité semaine. Le changement de UUID hebdomadaire **ne change pas** la clé de file, mais un changement de `weekStart` la rend incohérente.
- `queue-preflight-integrity.test.ts` ajoute les cas de deux onglets avec UUID distincts pour le même `sessionId`, de comptes étrangers, de type inconnu, de payload/ID de séance illisible et de même clé répétée sans modification. Tests **rédigés sans exécution**.

## Recette Codex obligatoire avant fusion

1. Exécuter lint, typecheck, unitaires, build et E2E sur `dev`, réparer les problèmes d'intégration ; consigner les résultats réels et le SHA.
2. Deux onglets du même compte A : ouvrir la page résultat d'une séance S dans chaque onglet ; vérifier que les deux ont initialement `getUnsettledSessionResultStatus == null`, puis provoquer deux sauvegardes hors ligne avec UUID X et UUID Y. **Exactement une ligne résultat pour S** doit exister après concurrence, et l'autre action doit échouer en conflit **avant tout RPC**. Le brouillon du deuxième onglet doit rester protégé.
3. Refaire pour deux séances différentes S et T : les deux sauvegardes doivent être acceptées, même avec d'autres opérations en file. Aucun faux conflit entre comptes A et B.
4. Préparer dans Dexie une ligne `record_session_result` d'UID A dont `payload.sessionId` est absent/illisible, puis essayer S. Le module doit refuser de conclure que la séance S est libre, sans supprimer le contenu inconnu.
5. Créer puis réutiliser le **même UUID avec payload identique** : suivre le chemin idempotent existant, sans nouvelle ligne ni altération. Avec même UUID mais payload différent : collision, copie existante inchangée.
6. Faire basculer Auth JWT A vers JWT B du même UID **entre commit Dexie et vérification finale** : l'ancien formulaire ne doit pas annoncer succès ; le nouveau contexte reçoit le signal de file et peut retrouver la ligne, sans fuite de token ni de notes privées.
7. Vérifier qu'un ancien avertissement d'action périmée n'est pas visible dans une nouvelle session même UID. Un `claimToken` encore présent empêche l'affichage de « Réessayer » et la mutation bas niveau refuse.
8. Vérifier l'absence de régression dans les bilans hebdomadaires : un changement d'UUID valide n'altère pas l'ID de file semaine, un changement de semaine altère l'identité et ne peut pas écraser l'autre semaine.
9. Refaire le contrôle de récupération après perte de réponse, verrou JWT exact, multi-onglets, idempotence serveur RLS et rétention locale de 7 jours ; l'atomicité IndexedDB ne remplace pas l'autorité SQL pour les écritures en ligne.

## Limite

Cette protection concerne **les intentions de résultat enregistrées dans la file locale d'un même navigateur/profil**. Elle ne garantit pas une transaction atomique avec les RPC déjà envoyés en ligne ou avec les données d'un autre appareil. Les RLS, version optimistic-lock et idempotence serveur restent indispensables. Aucun changement de DA : Claude peut proposer des alternatives justifiées sans relâcher ces invariants.
