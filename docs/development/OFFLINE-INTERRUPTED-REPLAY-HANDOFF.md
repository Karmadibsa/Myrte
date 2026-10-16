# MYRTE — reprise conservatrice des envois interrompus

**16 octobre 2026 — `dev`. Code + tests préparés, non exécutés.** Pas de migration, de refonte DA, de modification `main` ni de déploiement.

## Risque corrigé

Au bout de 30 minutes sans nouvelle activité, un élément `syncing` (claim abandonné par crash, onglet fermé ou gel réseau) repassait directement en `pending`. Il était alors candidat à un nouvel RPC **automatique**, bien que le premier RPC puisse avoir été accepté par Supabase et que sa réponse ait été perdue.

Le jeton de claim protège les écritures IndexedDB contre les anciens retours, mais **ne garantit pas** à lui seul l'absence d'une seconde requête serveur.

## Nouveau comportement

- `flushOfflineMutations` conserve la fenêtre existante de 30 minutes pour ne pas perturber les opérations encore actives dans un autre onglet.
- Après ce délai seulement, la reprise atomique Dexie transforme la mutation `syncing` en `failed / rpc_unconfirmed`, avec un nouveau `actionRevision`, `claimToken` retiré, `uncertainServerOutcome: true` et une tentative supplémentaire comptabilisée.
- Le payload d'origine, le `clientRequestId` et la date d'expiration restent **inchangés**. La règle des sept jours et le nettoyage existant restent identiques.
- Cette mutation ne peut plus être reprise par la boucle de `pending`, même via `Synchroniser maintenant`. Elle est exposée à la vérification **en lecture seule** déjà disponible et à l'export personnel avant retrait volontaire.
- Le libellé de `rpc_unconfirmed` n'affirme plus qu'une réponse du serveur a forcément été reçue : une fermeture du navigateur peut aussi l'expliquer.
- Les opérations réellement créées hors ligne restent synchronisables au retour réseau. La sauvegarde explicite d'une réponse réseau incertaine (parcours existant `origin: 'uncertain'`) n'est **pas modifiée** par cette passe.

## Vérifications Codex

1. `apps/web/src/offline/interrupted-replay.test.ts` : transition `syncing → failed`, conservation de l'original, marqueurs incertains, compteur et absence d'extension de rétention.
2. `tests/e2e/offline-stale-claim-reconciliation.spec.ts` : ligne synthétique `syncing` vieille de 31 minutes, synchronisation manuelle, **0 RPC d'écriture**, bouton de lecture serveur, aucune suppression et statut `rpc_unconfirmed`.
3. Vérifier les autres chemins de concurrence : deux onglets dont l'un finit le RPC après le recovery, absence de modifications par la vieille réponse (jeton de claim), interruption Auth pendant la transaction, purge et expiration.
4. Rejouer `offline-replay-unconfirmed.spec.ts`, `offline-server-reconciliation.spec.ts` et les tests unitaires de claim.
5. Contrôler le comportement côté serveur, surtout `clientRequestId`, RLS et idempotence : la seule correspondance négative n'est **pas** une preuve que rien n'a été enregistré.

**Limite :** si un RPC est toujours réellement en cours après 30 minutes, sa réponse tardive est écartée côté file locale ; la conservation du payload et la vérification serveur permettent une résolution prudente sans doubler automatiquement les envois.
