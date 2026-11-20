# MYRTE — distinguer une lecture locale impossible d'un échec de synchronisation

**16 octobre 2026, branche `dev` — code et E2E préparés, non exécutés.**

## Problème

`OfflineSyncStatus` mémorisait une erreur de lecture IndexedDB dans le même état que les échecs d'envoi Supabase. Une lecture redevenue saine ne faisait pas disparaître ce message : l'unique bouton proposé était `Synchroniser maintenant`, qui pouvait lancer des RPC alors qu'un simple rafraîchissement local suffisait. Cette ambiguïté était particulièrement indésirable pour les requêtes à issue serveur incertaine.

## Implémentation

- Deux erreurs indépendantes : `localReadErrorFor` pour le stockage du navigateur, `syncErrorFor` pour la synchronisation réseau. Toutes deux sont liées à l'identité du compte affiché.
- Succès de la lecture locale : seul `localReadErrorFor` est effacé. Une nouvelle synchronisation n'est pas déclenchée par ce rafraîchissement.
- Un échec de lecture maintient la visibilité du panneau et avertit que les anciens compteurs peuvent être périmés.
- Un bouton `Actualiser les saisies locales` est disponible même hors ligne et n'appelle que `getLocalQueueSnapshot`. Le bouton `Synchroniser maintenant` reste distinct et lié aux opérations réseau.
- Les échecs de retry/retrait local sont également signalés comme erreur de stockage, plutôt que comme erreur réseau.

## À faire vérifier par Codex

1. TypeScript/ESLint et Playwright : `tests/e2e/offline-local-read-recovery.spec.ts` injecte une erreur IndexedDB temporaire après authentification, puis vérifie la disparition de l'alerte et l'absence d'un nouvel RPC lors du rafraîchissement en lecture seule.
2. Vérifier React StrictMode, focus/visibilitychange et rafraîchissements simultanés ; l'ancienne protection par `refreshVersionRef` doit ignorer les réponses obsolètes.
3. Vérifier la persistance d'une authentique erreur de synchronisation pendant une lecture locale réussie, puis son effacement uniquement lors d'une synchronisation relancée.
4. Valider les cas de données non confirmées (`rpc_unconfirmed`) : l'action de lecture ne doit jamais rejouer la mutation.
5. Vérifier les boutons sous mode hors ligne, panne IndexedDB permanente, changement de compte et suppression locale concurrente.

**Non fait :** exécution de tests, refonte DA, nouvelles migrations, merge `main`, déploiement.

## Complément : échec d'action locale distinct

- `localActionErrorFor` préserve un échec du bouton **Réessayer** ou **Retirer la saisie locale** même si le rafraîchissement IndexedDB qui suit est réussi. Auparavant ce rafraîchissement pouvait masquer l'échec sans confirmer l'action.
- L'alerte d'action n'est acquittée qu'après une nouvelle action réussie ou un refus explicite d'une entrée devenue obsolète. Elle reste propre au compte affiché.
- Codex : reproduire une transaction Dexie rejetée pour une opération `failed` synthétique, vérifier que son état ne change pas et que l'erreur reste visible après `refresh` ; ne pas confondre refus de révision (stale action) et erreur de stockage.
