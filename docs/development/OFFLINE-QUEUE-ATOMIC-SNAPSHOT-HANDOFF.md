# MYRTE — lecture cohérente de la file hors ligne entre onglets

**15 octobre 2026 — code et tests écrits sur `dev`, non exécutés.** Aucun changement de DA, de SQL, de migrations ni de politique de rétention.

## Risque traité

L'affichage de `OfflineSyncStatus` lançait en parallèle deux interrogations IndexedDB indépendantes : la liste des opérations en erreur et les compteurs/alertes de la file. Une modification entre ces lectures (autre onglet, réessai, nettoyage) pouvait mélanger deux états et afficher des nombres incohérents.

## Correctif

- `getLocalQueueSnapshot(userId)` nettoie les données expirées **une seule fois**, puis lit toutes les opérations de ce compte dans **une transaction de lecture Dexie**.
- `summarizeLocalQueueSnapshot` dérive les compteurs et la liste `failed/conflict` depuis les mêmes lignes, avec un filtre de compte supplémentaire.
- La génération de confidentialité invalide une lecture dont la purge a débuté avant le retour.
- `OfflineSyncStatus` conserve sa génération de rafraîchissement : si une nouvelle lecture termine avant l'ancienne, l'ancienne est ignorée. Les actions manuelles gardent leurs protections transactionnelles `actionRevision`.
- Aucun contenu privé ne circule via `BroadcastChannel` ; les données locales demeurent dans IndexedDB et l'onglet authentifié.

## Contrôles demandés à Codex

- Exécuter `apps/web/src/offline/local-data-risk.test.ts` (instantané, rétention, changement de compte) et les nouveaux cas de `local-queue-snapshot.test.ts`.
- Revoir `tests/e2e/offline-queue-multitab-notifications.spec.ts`, `tests/e2e/offline-queue-stale-actions.spec.ts`, `tests/e2e/offline-account-switch.spec.ts`.
- Simuler deux onglets : opération `failed` devenant `pending` pendant le rafraîchissement ; vérifier que l'alerte et le compteur proviennent du même état.
- Simuler une purge entre cleanup et lecture, puis entre lecture et retour ; ne rien afficher de l'ancien compte.
- Vérifier le comportement de `clearExpiredLocalData` et l'absence d'écrasement en cas de notification hors ordre.

**Limites :** une transaction de lecture ne bloque pas les modifications futures ; les garde-fous sur les actions (`actionRevision`, génération d'authentification, protections RPC) restent nécessaires. Ce correctif ne constitue pas une validation de production. `main` inchangée, tests/build non exécutés, déploiement non effectué.
