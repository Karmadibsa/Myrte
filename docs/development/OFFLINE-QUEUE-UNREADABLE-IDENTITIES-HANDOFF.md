# Myrte — barrières anti-doublons quand une identité de file locale est illisible

**Date : 16 octobre 2026. Branche : `dev`, PR #11 Draft.**
**Code et tests écrits/poussés. AUCUN test, typecheck, lint, build, migration, déploiement ou merge exécuté.** Pas de modification de la direction artistique.

## Problème concret (lecture statique du code)

Les prélectures des opérations IndexedDB avant RPC existent dans trois modules :

- `apps/web/src/offline/creation-queue.ts` : protéger `clientRequestId` avant `create_planned_session` / `create_spontaneous_session` ;
- `apps/web/src/offline/session-result-queue.ts` : protéger `sessionId` avant `record_session_result` ;
- `apps/web/src/offline/weekly-review-queue.ts` : protéger `weekStart` avant `submit_weekly_review` ou la révision d'un bilan encore entièrement hors ligne.

Ces modules filtraient les données dont le `payload` ne correspondait pas au contrat (`null`, tableau, chaîne, objet sans ID). **Ils concluaient alors `null` (« pas d'opération en attente »)**, même si une ligne existante du même compte pouvait contenir **une tentative réellement expédiée**, corrompue par une ancienne version ou devenue illisible.

Par conséquent, un formulaire rouvert pouvait préparer un nouvel identifiant d'idempotence et tenter une mutation sans connaître l'état de la précédente. Une simple liste vide n'est pas une preuve d'absence quand une entrée illisible a été ignorée.

## Correctifs effectivement poussés

### Créations : `creation-queue.ts`

- `pendingCreationRequestStatus` scanne désormais toutes les entrées du **même propriétaire et même type de création**.
- Si le `payload`/UUID `clientRequestId`, l'état `pending/syncing/failed/conflict` ou `updatedAt` sont illisibles, le helper lève `creation_queue_unreadable`, même lorsqu'un autre enregistrement valide apparaît.
- Les pages de création planifiée et spontanée disposent **déjà** de blocs `try/catch` autour de `getPendingCreationRequestStatus` : une exception positionne `localConflict` et bloque l'envoi. Le fichier local n'est pas supprimé.
- Une entrée appartenant à un autre compte ou à une opération reconnue d'un autre type ne crée pas de faux conflit.
- `creation-queue.test.ts` adapte les cas existants : corruption `null`/tableau/chaîne/ID absent, status inconnu, date invalide, plusieurs tentatives valides, séparation des comptes et types.

### Bilans : `weekly-review-queue.ts`

- `pendingWeeklyReviewStatus` et `pendingWeeklyReviewState` partagent un contrôle `verifiedOwnedWeeklyReviews`.
- Toute ligne possédée de type `submit_weekly_review` mais sans `weekStart` lisible ISO, état valide ou date de mise à jour vérifiable déclenche `weekly_review_queue_unreadable`.
- **La corruption d'une autre semaine du même compte est aussi bloquante** : impossible d'affirmer que cette entrée ne concerne pas la semaine demandée lorsque son identité est illisible.
- Une semaine valide au format `YYYY-MM-DD` continue d'être reconnue. Une erreur de slash échappé, repérée pendant la relecture de cette passe, a été corrigée avant handoff. Le module valide la forme ; le formulaire valide par ailleurs un **vrai lundi** non futur.
- `weekly-review-queue.test.ts` élargi : compte étranger, autre semaine valide, brouillon corrompu même si une tentative valide existe, date erronée, révision d'un bilan bloquée si l'identité de la file est inconnue.
- Le formulaire `WeeklyReviewsPage` gère déjà l'impossibilité de vérifier la file en activant un conflit local, sans effacer de brouillon.

### Résultats : `session-result-queue.ts`

- Une entrée `record_session_result` du bon compte avec `sessionId` illisible, status invalide ou horodatage invalide déclenche `session_result_queue_unreadable`.
- Le formulaire `SessionPage` traite déjà une erreur de récupération du brouillon/de la file comme un état non vérifiable : l'envoi de résultat reste bloqué.
- `session-result-queue.test.ts` adapté pour vérifier le comportement fail-closed et l'isolation des autres comptes/types.

### Type d'opération inconnu

- Nouveau `queue-preflight-integrity.ts` : `assertKnownOwnedQueueKinds(rows,userId)`. Une entrée du même propriétaire dont le `kind` n'appartient à aucun des quatre types connus déclenche `local_queue_preflight_unknown_kind` avant toute conclusion « aucune tentative ».
- Ce contrôle est réutilisé par les trois prélectures, sans inspecter ni afficher les réponses libres de l'utilisateur.
- Nouveau `queue-preflight-integrity.test.ts` : quatre kinds autorisés, kind étranger au schéma pour le même UID (refus), propriétaire différent (ignoré) et UID absent (refus).

## Critères d'acceptation pour Codex

**Tout le présent lot est uniquement préparé statiquement. Aucun résultat d'exécution ou couverture réelle n'est revendiqué.**

1. Lancer les scripts officiels (lint, TypeScript, tests unitaires, build, E2E), corriger les erreurs et consigner les sorties/SHA. Vérifier que les fausses sessions et doubles Dexie respectent les signatures actuelles des helpers.
2. Placer dans IndexedDB une création planifiée de compte A, `kind` correct, `payload:null` ou `clientRequestId` invalide. Recharger le formulaire et essayer de créer une séance : **aucun RPC**, état bloqué, conservation de la ligne locale. Refaire pour activité spontanée.
3. Placer un `record_session_result` de compte A avec `sessionId` absent, et un autre résultat valide pour la séance affichée. Aucun second RPC de résultat ne doit partir. Vérifier la même protection après F5 et entre deux onglets.
4. Placer un `submit_weekly_review` de compte A avec `weekStart` absent et une autre semaine valide ; même pour l'autre semaine, l'absence d'une tentative ne peut pas être affirmée. Aucun RPC et aucun remplacement du queued review.
5. Introduire une entrée `kind:unknown` du même UID : toutes les prélectures doivent rejeter leur résultat. Une entrée étrangère d'un autre UID ne doit pas faire fuir ses données et ne doit pas bloquer la session d'un autre compte.
6. Contrôler l'**absence réelle** de file : un compte dont la file est vide doit toujours pouvoir créer/soumettre normalement. Une simple erreur Dexie ou `null` ne doit pas être transformée en liste vide.
7. Vérifier le parcours de récupération et l'export local sous une session stable : les éléments protégés restent présents ; aucun payload privé, UUID de requête ni JWT n'est exposé dans les messages de refus.
8. Vérifier la barrière multi-onglets `actionRevision`, l'idempotence serveur, la quarantaine des RPC incertains et la rétention normale de **sept jours** après les autres migrations et nettoyages.
9. Conserver les textes UX non prescriptifs et la direction artistique ouverte aux critiques argumentées de Claude. Ces contrôles ne sont pas des substituts aux RLS SQL.

## Limitation et suite

La politique conservatrice peut bloquer des envois **sans rapport** avec l'entrée corrompue du même type, parce que l'identité manquante pourrait être celle de la tentative courante. C'est délibéré : mieux vaut expliquer un blocage et permettre l'export/récupération que promettre une absence d'envoi impossible à prouver. Codex devra confirmer le comportement via une recette complète avant promotion sur `main`.
