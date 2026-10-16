# MYRTE — sauvegarde locale d'un RPC incertain : vérification plutôt que réémission

**16 octobre 2026. Branche `dev`. Code/tests préparés, non exécutés.**

## Risque corrigé

Lorsque le navigateur annonçait un échec réseau alors que le serveur pouvait avoir **déjà enregistré** une séance, un résultat ou un bilan, le bouton « Conserver cette tentative sur cet appareil » préservait l'UUID mais écrivait la copie dans l'état `pending`. Un redémarrage, une reconnexion ou « Synchroniser maintenant » pouvait donc déclencher un **second RPC automatique**, bien que l'état du premier soit inconnu. L'idempotence serveur demeure obligatoire mais ne doit pas être l'unique garde-fou.

## Règle

- Une opération créée **entièrement hors connexion** demeure `pending` et synchronisable normalement.
- Une opération **déjà tentée sur Supabase** avec réponse absente/ambiguë (`origin: uncertain`) est enregistrée `failed / rpc_unconfirmed`, avec `dispatchAttempted: true`, `uncertainServerOutcome: true`, et au moins une tentative comptée.
- Son `clientRequestId`, son payload exact et sa date d'expiration sont inchangés. Aucune prolongation du délai de sept jours.
- Le moteur refuse de réclamer (`claimPendingMutation`) un `pending` portant `uncertainServerOutcome=true`. Lors du prochain `flushOfflineMutations`, les anciens enregistrements de ce type sont convertis dans **une transaction Dexie** avant d'énumérer les opérations à envoyer.
- L'utilisateur voit la vérification serveur **en lecture seule**, sans effacement ni second RPC automatique. Si la recherche échoue, la copie locale est conservée.
- Les pages distinguent désormais « mise en attente automatique car créée hors ligne » de « tentative conservée à vérifier ». Codex devra valider les parcours et leurs libellés ; Claude est libre d'en proposer une meilleure explication argumentée.

## Recette Codex

1. Tests unitaires `offline/uncertain-replay.test.ts` : distinction des origines, statut, jeton et conservation des payloads/échéances.
2. Tester les quatre parcours (planification, activité spontanée, résultat, bilan) : provoquer un `Failed to fetch` après tentative, conserver volontairement, vérifier `failed/rpc_unconfirmed`, UUID identique, 0 appel d'écriture lors du reboot / reconnexion / rafraîchissement.
3. Simuler un ancien `pending + uncertainServerOutcome=true` : le prochain flush doit reclasser en `failed` et ne jamais lancer son RPC.
4. Une opération véritablement créée hors ligne doit encore être envoyée au retour de connexion.
5. Vérifier Auth et concurrence : compte changé pendant la sauvegarde, autre onglet lançant le flush, double-clic, purge et expiration J+7.
6. Comparer RPC SQL/idempotence/RLS du schéma réellement déployé : un contrôle serveur négatif n'autorise jamais à dire « pas enregistré ».

**Aucun test n'a été exécuté. Pas de CI, migration, déploiement ni merge de `main`.**

## Alignement des quatre écrans et scénarios synthétiques

- `WeekPage` et `WeeklyReviewsPage` annoncent désormais une **vérification nécessaire**, et non une synchronisation programmée, uniquement lorsque l'envoi a déjà été tenté.
- `SpontaneousSessionPage` distingue l'activité créée entièrement hors ligne (`queued=true`, attente normale) de la tentative HTTP incertaine (vérification serveur, pas de nouvel envoi). Le libellé du bouton inactif reflète la distinction.
- `SessionPage` place la saisie volontairement conservée dans l'état `failed` déjà géré par son parcours d'attention, et non `pending`.
- Les E2E `offline-network-rescue.spec.ts` (3 tentatives) et `offline-result-rescue.spec.ts` attendent `failed` et l'absence de second envoi automatique après une réponse réseau interrompue. Codex doit les exécuter ; les vrais envois créés hors ligne restent `pending` dans leurs tests distincts.

## Lectures Dexie cloisonnées et changement de compte

`getUnsettledSessionResultStatus`, `getUnsettledWeeklyReviewStatus` et `getWeeklyReviewQueueState` passent désormais par `readOwnedLocalQueue` : contrôle du verrou de purge **avant** lecture IndexedDB et de la génération / disponibilité de confidentialité **après** résolution de la promesse. Aucune information de statut n'est renvoyée à un formulaire si une purge est intervenue ou si le stockage est verrouillé. `SpontaneousSessionPage` remet également son indicateur de vérification serveur à zéro lorsque l'identité utilisateur change. Tests unitaires écrits `queue-read.test.ts`, non exécutés.

## E2E migration de l'ancien stockage (préparé)

`tests/e2e/offline-uncertain-legacy-migration.spec.ts` insère une ligne synthétique héritée en `pending + uncertainServerOutcome=true`, déclenche la synchronisation et contrôle qu'**aucun RPC d'écriture n'est émis**. La ligne doit être reclassée en `failed/rpc_unconfirmed`, son identifiant préservé et la vérification serveur proposée. La fixture est détruite en fin de scénario. Tests non exécutés.

## Ajustement des tests de parcours

Les assertions Playwright des trois sauvegardes de réponses réseau perdues ont été mises à jour vers le **nouveau message de vérification nécessaire**. Chaque scénario simule aussi un événement de reconnexion et vérifie que le nombre de RPC métier reste inchangé, avec l'action de vérification serveur disponible. Le test de résultat contrôle maintenant le code `rpc_unconfirmed`. Ces tests sont uniquement préparés : Codex devra les exécuter et ajuster les éventuelles courses de rendu.


## Envois réellement lancés — reprise prudente

Une erreur réseau survenue **après le départ du RPC de synchronisation** est maintenant classée `failed/rpc_unconfirmed` et non plus en file `pending`. Le moteur conserve la charge utile, la clé d'idempotence et l'échéance initiale ; seule une vérification en lecture seule peut confirmer sa présence sur le serveur. Une réponse serveur de validation, d'autorisation ou de conflit reste traitée séparément. Le réessai manuel n'est proposé que si `dispatchAttempted === false` prouve que le RPC n'a jamais quitté le navigateur.

Le nettoyage normal d'IndexedDB effectue aussi une migration transactionnelle et non destructive : les anciennes lignes `pending` déjà réclamées, `pending/network_error` et `failed/network_error` potentiellement expédiées sont converties en `failed/rpc_unconfirmed` avant le rendu des avertissements, y compris sans connexion. Le changement est notifié aux autres onglets sans transmettre de payload. La date de suppression existante à 7 jours n'est pas prolongée.

Codex doit particulièrement vérifier les variantes historiques de `dispatchAttempted` (true/false/absent), la normalisation des anciens messages, l'absence d'un deuxième RPC lors d'une reconnexion et la lecture concurrente entre onglets. Tests préparés mais non exécutés.
