# Myrte — portée d'authentification obligatoire pendant la mise en file hors ligne

**16 octobre 2026 — `Karmadibsa/Myrte`, branche `dev`, PR #11 Draft.**
**Modifications poussées, tests ajoutés. Aucun test, lint, typecheck, build, migration, déploiement ni merge exécuté.** `main` reste stable et la DA est réservée à Claude.

## Problème trouvé par revue du moteur et de ses appelants

La passe précédente protégeait les sorties/reprises via `hasMatchingReplaySession`, qui exige le UID et le **JWT exact**. En revanche, `queueOfflineMutation(userId,mutation,options)` écrivait dans Dexie à partir du **seul UID et du privacy epoch**. Les pages essayaient de vérifier la session avant et après l'appel, mais la fonction bas niveau restait accessible depuis un autre appelant, et une reconnexion avec un nouveau JWT pour le même UID pouvait se produire pendant une lecture/transaction.

La voie `saveUncertainSubmissionLocally(client,userId,mutation)` ne vérifiait elle aussi que l'UID ; après la perte de la réponse du RPC original, la reconnexion avec un **nouveau JWT du même compte** pouvait enregistrer la tentative sous un contexte qui n'avait pas autorisé l'opération initiale.

Enfin, les anciens objets Dexie `pending` gardaient parfois un `claimToken`, une erreur ancienne ou un compteur non nul. `isDispatchableQueuedMutation` ne vérifiait pas ces indices : la présence de `dispatchAttempted:false` seule ne prouve pas qu'une entrée rechargée est une première tentative intacte.

## Travail réel poussé

### Fonction centrale de mise en file

`apps/web/src/offline/mutations.ts` :

- Signature devenue **`queueOfflineMutation(client,scope,mutation,options?)`**, avec `scope = { ownerId, accessToken }` conservé uniquement en mémoire. Elle n'accepte plus une simple chaîne UID pour autoriser une écriture dans Dexie.
- `hasMatchingReplaySession(client,scope,privacyEpoch)` est invoqué **avant** le nettoyage asynchrone des données locales, **après** ce nettoyage et **après** l'écriture Dexie. Ce garde exige compte, JWT initial et epoch de confidentialité identiques.
- La transaction Dexie vérifie toujours le privacy epoch et toutes les règles historiques de révision/idempotence à l'intérieur de l'opération IndexedDB : collision UUID, semaine/compte, réponse incertaine, identité de tentative, etc.
- Si Auth change **après** commit dans Dexie, on ne prétend pas pouvoir annuler rétroactivement une écriture locale. L'ancienne ligne/UUID reste conservée. La fonction refuse cependant de publier un succès comme s'il appartenait à la nouvelle session. Une future relecture sous compte authentifié réévaluera cet état.
- **Pas de JWT sérialisé** : la valeur n'entre ni dans Dexie, ni dans la clé d'une ligne, ni dans les logs/erreurs retournées au navigateur.

### Formulaires modifiés

Les quatre appelants passent désormais `supabase` et `{ ownerId: owner, accessToken: token }` à la fonction bas niveau, sans changement de payload ni création d'un nouvel identifiant :

- `pages/WeekPage.tsx` : création planifiée hors ligne ;
- `pages/SpontaneousSessionPage.tsx` : activité spontanée hors ligne ;
- `pages/SessionPage.tsx` : résultat de séance hors ligne ;
- `pages/WeeklyReviewsPage.tsx` : bilan hebdomadaire initial ou révision avant premier envoi, toujours avec son `expectedWeeklyReview` CAS.

### Réponse réseau incertaine

`apps/web/src/offline/network-fallback.ts` :

- `saveUncertainSubmissionLocally(client,userId,mutation,expectedAccessToken)` exige le JWT de la demande **déjà expédiée** et le compare à celui réellement actif avant la mise en file ;
- transmet ce JWT initial à `queueOfflineMutation` avec `origin:'uncertain'` : cette copie devient directement `failed/rpc_unconfirmed` et **n'est pas automatiquement rejouée** ;
- une absence de session, un autre UID ou le même UID avec JWT renouvelé interrompt la création de copie de secours ;
- toutes les pages ci-dessus transmettent le JWT initial à cette fonction (y compris après confirmation de conservation de l'ancienne tentative).

### Preuve explicite de première tentative

`apps/web/src/offline/replay-dispatch-preflight.ts` :

- `isDispatchableQueuedMutation` exige désormais **`uncertainServerOutcome === false`**, `attemptCount === 0`, `lastError === undefined` et `claimToken === undefined`, en plus du kind explicite, payload Zod, ID canonique, `dispatchAttempted:false` et statut `pending`.
- Une vieille demande `pending` avec données de dispatch ambiguës n'est pas considérée comme sûre à rejouer ; elle suit la mise en quarantaine locale existante, sans générer un nouvel UUID ni prendre le risque d'un deuxième RPC.
- `replay-dispatch-preflight.test.ts` étendu (marqueur incertain manquant, compteur, code d'erreur ou claim ancien).
- `network-fallback.test.ts` étendu (JWT manquant, JWT renouvelé du même UID, autre compte, déconnexion). **Tests écrits, jamais exécutés**.

## Validation Codex indispensable avant toute fusion

1. Vérifier les références TypeScript à `queueOfflineMutation` et `saveUncertainSubmissionLocally` dans tout le monorepo, scripts/tests inclus. Aucun ancien appel sans scope ne doit subsister.
2. Lancer lint/format, compilation TypeScript, tests unitaires, build et E2E sur `dev` et réparer les éventuelles incompatibilités. Conserver les vrais résultats, jamais déduits de cette documentation.
3. Sous JWT A, demander une séance hors ligne, suspendre `clearExpiredLocalData`, reconnecter le **même UID** avec JWT B puis reprendre : aucun nouveau `pending` ne doit être confirmé à l'écran. Le contenu d'origine doit être conservé si une écriture a déjà eu lieu.
4. Créer une opération via un appel direct à `queueOfflineMutation` avec `scope.ownerId` correct mais mauvais `accessToken` : aucune mutation Dexie ne doit être initiée.
5. Perdre la réponse d'un RPC sous JWT A, reconnecter le même UID en JWT B, appeler le secours manuel avec A. Refus avant Dexie, **aucun nouveau UUID** ou RPC ; l'opération déjà potentiellement effectuée reste à vérifier sur le serveur en lecture seule.
6. Sous Auth stable, les quatre formulaires doivent toujours ajouter leur opération, conserver leurs brouillons protégés, prévenir les doublons et déclencher leur récupération habituelle si le nettoyage local échoue.
7. Créer des lignes anciennes avec `status:pending` mais `uncertainServerOutcome:undefined`, `attemptCount:1`, `claimToken` ancien ou `lastError:'network_error'`. Aucun RPC ; mise en état d'attention, conservation de l'identifiant et des données originales.
8. Vérifier en deux onglets la concurrence de révision hebdomadaire, puis les demandes validées sans historique réseau : **un seul RPC par UUID**, exact propriétaire et bon JWT d'origine.
9. Tester enfin la rétention locale de 7 jours et la purge/confidentialité, sans exposer des JWT ou notes personnelles dans logs, React keys, exports JSON ou notifications.

## Alignement du réessai manuel sur la preuve de non-dispatch

La vérification complémentaire a révélé que `canRetryOfflineFailure(lastError, dispatchAttempted, uncertainServerOutcome)` autorisait encore `uncertainServerOutcome:undefined` lorsque `dispatchAttempted:false`. Une ligne historique pourrait donc être réactivée sans preuve complète, puis immédiatement être mise en quarantaine par le nouveau contrôle de dispatch.

Correctifs additionnels poussés :

- `retry-policy.ts` : une erreur réseau ne peut être réessayée manuellement que si **`dispatchAttempted === false` ET `uncertainServerOutcome === false`**. Une métadonnée absente ou ambiguë bloque le réessai.
- `mutations.ts` : le réessai bas niveau refuse aussi tout `claimToken` encore présent, puis remet explicitement `attemptCount:0`, `dispatchAttempted:false`, `uncertainServerOutcome:false`, `claimToken:undefined` et `lastError:undefined` pour une véritable nouvelle tentative locale autorisée.
- `retry-policy.test.ts` : les attentes antérieures tolérant la métadonnée absente ont été actualisées, sans exécution.

**Codex** doit contrôler le chemin `failed/network_error` synthétique avec preuve explicite `false/false` (bouton visible, `pending` réellement créé), puis les versions `false/undefined`, `true/false`, `false/true`, et un claim non libéré (aucun réessai). Vérifier qu'aucun `rpc_unconfirmed` n'est réactivé.

## Limite technique

Le contrôle de JWT avant et après une transaction IndexedDB n'est pas une transaction atomique avec Supabase Auth. Si Auth change pendant le commit Dexie, la copie peut persister et sera traitée comme un état local à vérifier plutôt que supprimée. Le contrat d'idempotence et les RLS SQL continuent de jouer le rôle d'autorité serveur. L'approche reste conservatrice pour les données personnelles, et n'impose aucune règle de programme sportif.
