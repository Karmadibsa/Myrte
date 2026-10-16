# Myrte — actualisation inter-onglets de la file hors ligne sans BroadcastChannel

**16 octobre 2026.** Code + tests écrits sur `dev`, **non exécutés**. Aucun changement SQL, aucune modification du contenu Dexie ou de la durée de rétention, aucune DA, pas de merge `main`.

## Besoin

La file hors ligne conserve une projection UI par compte dans `OfflineSyncStatus`. Jusqu'ici, `queue-events.ts` annonçait les changements par un événement du même onglet et par le message constant `changed` dans `BroadcastChannel('myrte-offline-queue-v1')`. Si un onglet n'avait pas `BroadcastChannel`, sa vue pouvait rester ancienne, même si les opérations de retry/retrait avaient leurs propres verrous transactionnels.

Un navigateur peut accepter BroadcastChannel dans l'onglet émetteur mais pas dans le destinataire ; un simple repli déclenché uniquement si l'émetteur échoue ne couvre pas ce scénario.

## Livrable

- `apps/web/src/offline/queue-signal.ts` : publication **sur les deux transports disponibles**, sans attendre un événement d'erreur. Préserve le message historique `changed` ; le second transport est une valeur UUID opaque sous la clé `myrte:offline-queue-pulse-v1` dans `localStorage`.
- `apps/web/src/offline/queue-events.ts` : l'onglet récepteur écoute son propre `BroadcastChannel` et le vrai `StorageEvent` d'origine `localStorage`, puis déclenche l'événement UI existant `myrte:offline-queue-changed`. Il n'y a **jamais de rebroadcast** d'un signal reçu. Le même onglet reste actualisé de manière immédiate, y compris si les deux transports sont bloqués.
- Le pulse ne contient **aucun** utilisateur, note, identifiant de requête, contenu de formulaire, erreur, credential ni statut. Les données sont toujours lues depuis IndexedDB sous les protections Auth, privacyEpoch et ownership existantes.
- Aucun modèle métier, transaction de synchronisation, quota, politique de rétention ou service distant supplémentaire.

## Tests écrits et passation Codex

1. `apps/web/src/offline/queue-signal.test.ts` : publication double, canal seul, stockage seul, échec des deux, filtrage strict des pulses.
2. `tests/e2e/offline-queue-storage-fallback.spec.ts` : l'onglet émetteur garde BroadcastChannel et le destinataire l'a désactivé **avant le chargement de l'app**. Une ligne de file synthétique est ajoutée manuellement et signalée par une vraie écriture `localStorage.setItem` ; sa **suppression** se fait ensuite par le vrai bouton Myrte « Retirer la saisie locale », qui appelle `discardOfflineMutation` puis `notifyLocalQueueChanged`. Le panneau doit disparaître dans l'onglet récepteur sans `BroadcastChannel`, **sans affichage de la note synthétique**. Ainsi la suppression couvre la publication réelle et la réception `StorageEvent` ; l'ajout utilise une émission manuelle, puisque le test prépare directement IndexedDB.
3. Rejouer `tests/e2e/offline-queue-multitab-notifications.spec.ts`, `offline-queue-stale-actions.spec.ts`, `offline-account-switch.spec.ts`, les tests `local-queue-snapshot.test.ts`, `queue-action-guard.test.ts` et `queue-signal.test.ts`.
4. Vérifier les cas Safari/Firefox, localStorage refusé, sessionStorage ou événement artificiel utilisant la même clé, onglet fermé, changement de compte et signal reçu pendant purge.
5. Contrôler **typecheck, ESLint, Prettier, Vitest, Playwright** puis inspecter les captures / logs expurgés. Aucun résultat n'est revendiqué comme réussi sans exécution.

## Limites

- `StorageEvent` ne traverse pas deux origines ou appareils ; les autres onglets ne seront avertis que si un transport fonctionne. Les rafraîchissements à la reprise du focus restent la voie de rattrapage.
- Les deux annonces peuvent provoquer deux rafraîchissements rapprochés sur un onglet qui possède les deux API ; les protections de génération dans `OfflineSyncStatus` ignorent les anciennes lectures. Il ne faut pas assimiler un rafraîchissement UI à un ordre de replay.
- `actionRevision` et les transactions Dexie demeurent indispensables : ces notifications ne fournissent **aucun verrou sur l'action**. La vérification des envois incertains reste strictement en lecture seule.
