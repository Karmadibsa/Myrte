# Myrte — sûreté de la synchronisation lors des courses Auth/IndexedDB

**État :** code et tests préparés sur `dev`, **non exécutés**. Ce document constitue une passation pour **Codex avant Claude**, pas une validation de production.

## Risques couverts dans le moteur

1. **Vérification Auth à chaque étape** : avant la purge des expirés, avant le prochain claim, après le claim avant l'appel RPC, puis **après** la réponse serveur. Si la session courante ne correspond plus à l'utilisateur prévu, aucun autre replay n'est lancé.
2. **Génération de purge** : `currentLocalPrivacyEpoch()` est capturée au début d'une synchronisation et revérifiée à chaque étape sensible. `clearAllLocalData()` incrémente cette génération synchroniquement avant la transaction de suppression. Une réponse tardive ne restaure pas une opération supprimée après déconnexion.
3. **Jeton de claim** : chaque passage de `pending` à `syncing` attribue un nouveau `claimToken`. Toute fin d'envoi (`delete`, `pending`, `failed`, `conflict`) est une transaction Dexie qui vérifie **userId + claimToken + status + génération**. Un ancien appel réseau ne peut pas conclure une opération réclamée à nouveau après 30 min.
4. **Signal multi-onglets** : les onglets supportant `BroadcastChannel` reçoivent le signal **constant** `purge` (aucune donnée personnelle) et nettoient leur cache sans rebroadcast. La purge locale ne dépend pas de la réussite du broadcast. Une application déjà ouverte sur une autre session demeure protégée par les contrôles serveur.
5. **Actions manuelles** : `retryFailedMutation` et `discardOfflineMutation` arrêtent la transaction si une purge est survenue depuis le clic.
6. **Erreurs privées** : persistance de codes fermés (pas de token, URL RPC ou message SQL).
7. **Migration des anciennes erreurs** : `clearExpiredLocalData()` remplace les anciens `lastError` bruts par des codes prédéfinis dans `error-codes.ts`, sans toucher à la saisie, à son statut ou au compteur d'essais. Les erreurs réseau reconnues restent réessayables.

## Tests écrits à exécuter sur Codex

- `apps/web/src/offline/replay-guard.test.ts` : claim périmé, session absente/changée, génération de purge, statut modifié, ligne absente.
- `apps/web/src/offline/mutations.test.ts` : identité des opérations par compte, ancien bilan hebdomadaire.
- `apps/web/src/offline/error-codes.test.ts` : migration de messages hérités, confidentialité et conservation des erreurs réseau réessayables.
- `apps/web/src/offline/retry-policy.test.ts` : aucune chaîne secrète fictive persistée.
- `tests/e2e/offline-account-switch.spec.ts` : déconnexion puis autre compte sur navigateur partagé et **purge d'un second onglet déjà ouvert**.
- `tests/e2e/offline.spec.ts` : file et conflit existants.

## Scénarios de recette qui restent nécessaires

- Double clic synchronisation et deux onglets lançant une même opération : un seul claim à la fois.
- Requête RPC lente, puis déconnexion/connexion sur un autre compte avant réponse.
- Requête RPC lente, puis simulation de crash/reprise au-delà du seuil de 30 min ; seule la dernière tentative peut finaliser la ligne.
- Échec volontaire de suppression IndexedDB : accès bloqué jusqu'à résolution, pas de données rendues à un autre compte.
- Un onglet sans `BroadcastChannel`, et navigateur privé qui refuse IndexedDB : dégradation explicite. La notification multi-onglets est du **best effort**, pas une garantie cryptographique ou inter-appareils.
- Vérifier les fonctionnalités sous Safari/Firefox/Chromium ; particulièrement les Web Workers/PWA et les événements de changement Auth.
- Ne pas confondre une requête **déjà acceptée par le serveur** avec une action encore annulable : les clés d'idempotence et RLS/RPC doivent empêcher les doubles effets.

## Sécurité / limites

Aucune donnée réelle, token, `.env` ou dump utilisateur dans les tickets, tests ou rapport Codex. Les tests doivent employer uniquement les identités synthétiques locales. Une réponse serveur validée puis perdue côté navigateur peut entraîner une nouvelle tentative : l'idempotence **serveur** demeure obligatoire. La revue Codex doit contrôler ces invariants avant le gel technique. Claude peut changer totalement la présentation de `OfflineSyncStatus` mais ne doit pas supprimer l'affichage des états `pending/failed/conflict` ou les décisions explicites de l'utilisateur.

**Non fait ici :** exécution des tests, déploiement, merge `dev` → `main`, décision de production.

## Mise à jour — reprise des claims après crash (16 octobre 2026)

Un claim `syncing` resté sans réponse plus de 30 minutes n'est plus réinséré en `pending`. Il passe désormais en `failed/rpc_unconfirmed` avec conservation du payload et du `clientRequestId`, pour vérification serveur strictement en lecture seule. Voir `OFFLINE-INTERRUPTED-REPLAY-HANDOFF.md`. L'ancien scénario « un nouveau claim après 30 minutes » doit être **remplacé** dans la recette par le contrôle de l'absence de second envoi.

## Complément 16 octobre — accusés de sauvegarde brouillon et purge concurrente

Même après un commit Dexie réussi, une purge arrivée entre la fin de la transaction et la réponse au formulaire invalide l'accusé de sauvegarde. `saveDraftGuarded` et `removeDraftGuarded` vérifient donc de nouveau **après** la transaction la génération de confidentialité et le verrou ; en cas de changement ils retournent `privacy_changed` plutôt que `saved`/`deleted`. La prévalidation `isDraftRevisionCurrent` refait ce même contrôle après sa transaction de lecture. Les signaux `changed` ne sont émis que pour un résultat encore autorisé. Tests unitaires purement préparés dans `draft-concurrency.test.ts`.
