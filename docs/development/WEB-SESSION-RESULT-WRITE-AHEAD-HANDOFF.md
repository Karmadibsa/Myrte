# Myrte — enregistrement des résultats de séance, anti-doublon et récupération

Date : 16 octobre 2026. Branche : `dev`, PR #11 Draft. **Code et tests écrits et poussés ; aucun test/lint/typecheck/build/migration/déploiement exécuté.** `main` et la direction artistique sont inchangées.

## Défaut de fiabilité identifié

Dans `apps/web/src/pages/SessionPage.tsx`, le résultat planifié pouvait être transmis via `recordSessionResult(supabase,input)` sans **barrière durable** dans le brouillon IndexedDB. Si le serveur acceptait le résultat puis que la réponse ou l'onglet disparaissait, le brouillon récupéré au rechargement n'indiquait pas nécessairement qu'un RPC avait pu être lancé. En l'absence de consultation du reçu d'idempotence avant toute nouvelle action, un nouvel envoi pouvait être présenté à tort comme sûr. Les chemins création planifiée et spontanée disposaient déjà d'une protection `potentiallySent` ; **le parcours résultat était en retard**.

Autres risques constatés :

- un clic répété pouvait précéder le rendu `busy` et franchir plusieurs fois le gestionnaire `onSubmit` ;
- un clic pendant un changement de session pouvait continuer la mutation sous le compte/JWT courant au lieu du compte d'origine ;
- la confirmation ne comparait que l'ID de séance (pas le `result_client_request_id` et le statut du résultat) ;
- une séance ou sa projection détaillée provenant d'un résultat serveur erroné pouvait être affichée sans contrôler l'identité de l'utilisateur, le code de séance, la cardinalité de la projection et les tableaux de raisons/adaptations.

## Modifications réelles livrées

### 1. Marqueur durable avant tout RPC susceptible d'avoir abouti

`apps/web/src/offline/session-result-form-draft.ts` accepte `potentiallySent?: boolean` pour conserver la compatibilité avec les anciens brouillons ; les nouveaux brouillons démarrent à `false`. Le marqueur ne modifie ni le schéma RPC ni l'idempotency key.

`SessionPage` :

- verrou synchrone `submitLockRef` et `remoteDispatchRef` contre clics doubles et sauvegardes concurrentes ;
- capture `user.id` et `session.access_token` avant mutation ; vérifie via `supabase.auth.getSession()` avant et après les étapes asynchrones ;
- **persistBeforeSubmit(draft)** : attend la file existante de sauvegardes locales, écrit la dernière version et vérifie le jeton de révision IndexedDB avant mise en file hors ligne ou réseau ;
- si hors ligne : met la mutation en file avec le même `clientRequestId`, puis évite d'affirmer un résultat serveur confirmé ;
- si en ligne : écrit **`{...draft,potentiallySent:true}` de manière gardée avant `recordSessionResult`** ; remet en mémoire ce marqueur, le `fallbackInput` exact et reverifie une seconde fois le jeton IndexedDB, puis le JWT avant l'envoi ;
- réponse transport incertaine, réponse serveur vide ou reçu incohérent : **aucune répétition automatique**, tentative originale conservée et actions d'écriture verrouillées ;
- réponse d'erreur explicite du serveur non liée à un transport incertain : tente de lever le verrou **uniquement après succès d'une écriture locale gardée**. Les conflits `40001` restent signalés ; sinon le brouillon marqué est préservé et la vérification manuelle requise ;
- sur confirmation, vérifie `isConfirmedOfflineReplay({kind:'record_session_result',payload:input},result.data,owner)` : même `user_id`, `id`, `result_status`, `result_client_request_id`. Sans cette preuve, pas de message de succès.

### 2. Restauration après F5 ou coupure

`loadSession` détecte `recovered.potentiallySent` dans IndexedDB : affiche le même brouillon et prépare `fallbackInput = toSessionResultInput(recovered)` sans aucune réémission RPC. `editDraft`, le submit, la suppression du brouillon et l'enregistrement manuel du brouillon sont désactivés tant que la tentative est potentiellement envoyée. Les champs de saisie se bloquent également.

La page offre un nouveau bouton **« Vérifier le résultat sur le serveur, sans nouvel envoi »** :

1. capture et revérifie utilisateur/JWT ;
2. lit `getSession(supabase, original.sessionId)` seulement ;
3. contrôle `user_id`, séance exacte, origine planifiée, `result_client_request_id` et `result_status` via `confirmedOwnSessionResultReceipt` ;
4. si inconclusif : conserve le verrou et le brouillon ; **absence de reçu ≠ preuve d'échec** ;
5. si reçu confirmé : nettoie le brouillon gardé et recharge les détails de ce résultat, sans rappeler `recordSessionResult`.

Le bouton existant **« Conserver cette tentative sur cet appareil »** garde son flux de sauvegarde manuelle à origine incertaine. Il exige maintenant le JWT initial avant l'opération et n'envoie pas le RPC de résultat.

### 3. Isolation du détail affiché

`SessionPage` remonte un sous-composant en changeant compte ou identifiant de route afin d'éviter qu'une ancienne fiche soit rendue sous une nouvelle URL. `loadSession` vide l'ancien état serveur pendant un rechargement, vérifie `row.user_id === user.id`, `row.id === route.sessionId` et interdit les origines invalides.

`apps/web/src/session/session-detail-contract.ts` : `requireCompletedSessionDetail` exige **exactement une ligne** du RPC `get_my_session_detail`, un `session_id` exact et le statut attendu. Vérifie aussi les champs utilisés dans le rendu, notamment `secondary_reason_labels` et `adaptation_labels`, pour ne pas masquer des réponses malformées sous un résultat soi-disant confirmé. Une projection invalide provoque une erreur avec option de rechargement, pas un crash d'affichage.

## Contrats SQL lus statiquement

- `supabase/migrations/0061_session_result_idempotency.sql` et `0062_session_result_rpc_names.sql` : stockage `result_client_request_id` dans `public.sessions`, fingerprint de payload, verrou transactionnel par utilisateur+identifiant et retour `public.sessions`. L'API Web appelle `record_session_result_idempotent`.
- `supabase/migrations/0073_session_detail_activity_labels.sql` : `get_my_session_detail` est `RETURNS TABLE` avec libellés activités prévues/réelles, tableaux de raisons et d'adaptations.
- `packages/database/src/sessions.ts` : `getSession` lit `sessions.select('*').eq(id).single()`, sans mutation.

La **validité des migrations sur la base réelle, les RLS et GRANT** reste à vérifier par Codex : les garde-fous React ne constituent pas une autorisation serveur.

## Tests préparés, non exécutés

- `apps/web/src/offline/session-result-form-draft.test.ts` : nouvel indicateur restauré, même `clientRequestId`, migration implicite des anciens brouillons, indicateur malformé rejeté.
- `apps/web/src/lib/session-result-receipt.test.ts` : reçu correct, autre compte/séance/statut/idempotency key, tableau absent, tableau multi-ligne, ID vide.
- `apps/web/src/session/session-detail-contract.test.ts` : projection valide, mauvais identifiant/statut, tableaux de raisons/adaptations incorrects, réponses manquantes/ambiguës, séances spontanées et annulées.

## Scénarios Codex (NO-GO PR #11 avant preuves)

1. Contrôler format, lint, TypeScript, unit, build et Playwright Web à partir de la branche `dev` réelle, conserver les logs et réparer les erreurs. Aucun verdict « tests OK » ne peut être tiré des fichiers non exécutés.
2. Depuis une séance planifiée, saisir résultat adapté avec raisons et ressenti ; intercepter `record_session_result_idempotent` **juste avant l'envoi**, confirmer dans IndexedDB `potentiallySent:true` et même `clientRequestId`. Réaliser F5 durant la latence, vérifier blocage du formulaire et absence de second RPC spontané.
3. Faire accepter le résultat par Supabase puis perdre la réponse. Cliquer sur la vérification lecture seule : reçu exact => résultat retrouvé, brouillon supprimé gardément ; reçu absent ou correspondant à un autre identifiant => tentative protégée, pas de réémission.
4. Forcer 40001 et 23514 (refus explicite) : lever la marque persistée **uniquement** après réussite de l'écriture IndexedDB ; forcer IndexedDB indisponible et observer l'absence de nouvel envoi.
5. Effectuer deux clics rapides, changer d'onglet et modifier le même brouillon, changer de compte/jeton pendant RPC et vérifier que l'autre compte ne reçoit ni le résultat ni l'UI. Tester hors ligne : une file unique, pas deux écritures.
6. Simuler `get_my_session_detail` `null`, deux lignes, mauvais `session_id`, raisons absentes : ne pas prétendre que le détail est confirmé.
7. Vérifier le comportement après confirmation côté serveur quand `removeDraftGuarded` échoue, et la règle de rétention 7 jours.

## Instructions Claude

Claude gère DA/UX après Codex. Critiques ou meilleures idées souhaitées, **avec justification** ; ne pas retirer le verrou avant dispatch, la vérification du reçu exact, la règle « lecture seule avant toute nouvelle action » ou l'isolation des données par compte et séance. Le produit reste non prescriptif : aucune obligation d'objectif ou de durée pour enregistrer un résultat.
