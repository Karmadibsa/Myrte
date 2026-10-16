# Myrte — nettoyage local entre onglets : capacités mixtes et annonces doublées

**16 octobre 2026 — branche `dev`. Code écrit, tests préparés mais non exécutés.**
Aucune modification de la DA, des politiques de conservation, de Supabase ou des données persistées dans Dexie. Pas de merge sur `main`.

## Situation et risque

La déconnexion ou un changement de compte purge les brouillons et opérations Dexie du navigateur. Un `BroadcastChannel` avec message constant `purge` prévenait déjà les autres onglets. Dans certains environnements, `BroadcastChannel` peut être indisponible ou refuser `postMessage` : l'onglet distant risque alors de ne pas recevoir immédiatement l'ordre de suspendre l'interface et de purger ses données locales.

## Correction

- Nouveau module pur `apps/web/src/offline/privacy-purge-signal.ts`.
- **Correctif supplémentaire** : le navigateur émet maintenant **systématiquement sur les deux transports disponibles** (et non seulement en repli) : chaque onglet peut avoir un support différent de `BroadcastChannel`. Le message historique `BroadcastChannel = "purge"` est conservé pour les anciens onglets.
- En parallèle, émission d'un pulse UUID opaque dans la clé fixe `myrte:local-purge-pulse-v1` via `localStorage`. Une nouvelle valeur provoque un `storage` event dans les **autres** onglets partageant l'origine.
- `remote-purge-coordinator.ts` empêche deux annonces de déclencher deux purges **concurrentes** : une seule transaction de nettoyage active et une seule séquence début/fin ; un signal ultérieur peut lancer un nouveau nettoyage. Une erreur conduit toujours au signal d'échec et au verrou privacy.
- `drafts.ts` fait converger les deux signaux vers le **même coordinateur** : suspension immédiate, purge locale sans rebroadcast, puis notification d'achèvement ou verrou durable si la purge échoue.
- Aucun nom de compte, UUID utilisateur, saisie, jeton Auth ou erreur technique n'est envoyé. Le seul UUID est aléatoire et sert exclusivement de pulse.
- Une erreur de canal **ou** de stockage ne doit jamais empêcher la suppression locale déjà demandée. Si les deux transports sont indisponibles, la transmission distante n'est **pas garantie** ; ne pas présenter ce mécanisme comme une solution de sécurité inter-onglets universelle.

## Vérifications à réaliser par Codex (non exécutées)

1. `privacy-purge-signal.test.ts` : publication simultanée sur les deux transports, canal seul, stockage seul, messages malformés et double échec des transports. `remote-purge-coordinator.test.ts` : annonces simultanées fusionnées, nouveau signal après fin, échec sync/async.
2. Le nouveau `tests/e2e/offline-privacy-storage-fallback.spec.ts` **prépare** deux onglets avec `BroadcastChannel` désactivé avant chargement ; il observe le signal de purge de l'application, le pulse opaque, la suppression d'un brouillon synthétique et la déconnexion distante. Codex doit le **faire exécuter**, confirmer les assertions et ajouter au besoin le scénario d'une connexion à un second compte.
3. `tests/e2e/offline-privacy-mixed-channels.spec.ts` : le premier onglet **dispose** de `BroadcastChannel`, le second **n'en dispose pas** ; vérifier réception du pulse, suppression de la copie locale synthétique et retour à la connexion. Simuler aussi `BroadcastChannel.postMessage` jetant une exception, puis `localStorage.setItem` jetant une exception ; confirmer la purge locale et l'éventuel verrou si IndexedDB refuse la suppression.
4. Contrôler le comportement à la reconnexion, au changement de compte, aux signaux rapprochés et après rafraîchissement de la page.
5. Vérifier typecheck, lint, formatage et suites unitaires/E2E sur le SHA exact. Côté file hors ligne, `OfflineSyncStatus` ne conserve plus l'alerte de révision obsolète d'un autre compte et ignore les retours asynchrones `retry/discard` après changement de compte. Ajouter un E2E du changement de session **pendant** le retour d'une action. **Aucune gate n'est déclarée verte ici.**

## Limites

La propagation par `StorageEvent` ne fonctionne que si les onglets partagent la même origine et disposent de `localStorage`. Deux notifications très espacées peuvent déclencher des purges successives, sans impact sur la confidentialité mais avec un rechargement Auth supplémentaire ; seule la concurrence **pendant** le nettoyage est dédupliquée. Le signal n'efface pas magiquement le stockage d'une origine différente ni celui d'un autre appareil. Les protections d'Auth, RLS, de révision locale et de verrou permanent en cas de purge échouée restent nécessaires. Claude pourra revoir la formulation et la visibilité de ces états **sans retirer** ces garde-fous.
