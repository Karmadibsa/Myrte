# Myrte — idempotence des bilans lors d'un retour réseau incertain

**Date :** 15 octobre 2026. **Branche :** `dev`. **Statut :** implémentation et tests écrits, non exécutés. `main` inchangée.

## Problème corrigé

Les mutations `submit_weekly_review` étaient identifiées par **compte + semaine**, et non par l'UUID de requête. Elles autorisaient la modification du payload d'une entrée en statut `pending`. En cas de perte de réponse HTTP, la personne pouvait choisir « Conserver cette tentative sur cet appareil ». Une nouvelle rédaction du même bilan aurait alors pu remplacer **la tentative déjà possiblement traitée** par le serveur, avec un nouvel `clientRequestId`.

Il faut distinguer deux situations :

- **Saisie totalement hors ligne, jamais transmise :** un bilan en attente peut être remplacé tant que le replay n'a jamais tenté d'atteindre le serveur.
- **Réponse serveur incertaine ou replay déjà tenté :** la tentative est **immuable**. Le même `clientRequestId` et le même payload restent conservés pour permettre une reprise idempotente.

## Changements du code

- `offline/drafts.ts` : deux marqueurs facultatifs sur `OfflineMutation` : `dispatchAttempted` (claim d'une requête pour envoi) et `uncertainServerOutcome` (récupération volontaire après réponse perdue). **Aucune migration IndexedDB** ; champs inclus dans les lignes existantes du store.
- `offline/mutations.ts` : `canReplacePendingWeeklyReview()` interdit un remplacement lorsque l'origine n'est pas purement hors ligne, si un claim/réessai a pu dispatcher la requête, si une erreur existe ou si l'entrée est héritée d'une version sans marqueurs. Seule une mutation `pending`, jamais envoyée, `attemptCount=0`, avec marqueurs explicites `false`, peut être modifiée.
- `canReplacePendingWeeklyReview()` exige aussi un ancien payload **valide selon le schéma du domaine**, et non de simples indicateurs de statut : une entrée locale corrompue ou héritée sans UUID valide reste protégée contre l'écrasement.
- Le premier claim écrit `dispatchAttempted: true` **dans la même transaction Dexie** que `status: syncing`. Les opérations `syncing` récupérées après un crash restent marquées comme possiblement envoyées, même lorsque `attemptCount` était historiquement à zéro.
- `network-fallback.ts` : `saveUncertainSubmissionLocally()` passe désormais `origin: 'uncertain'`, conservant la tentative qui a effectivement été envoyée. Si une entrée identique existait déjà, le code élève sa protection sans toucher au payload.
- `offline/weekly-review-queue.ts` : repère **par compte et semaine** un bilan local en `pending`, `syncing`, `conflict` ou `failed` sans exposer le texte privé. `pendingWeeklyReviewState()` distingue une unique entrée `pending` explicitement jamais envoyée (`canReviseBeforeFirstDispatch`) de toute tentative déjà dispatchée, incertaine ou historique. Deux anciennes entrées pour une même semaine sont toujours considérées comme non révisables.
- `WeeklyReviewsPage.tsx` : vérifie les opérations en attente lors du chargement, au changement de semaine **et juste avant l'envoi** ; bloque toute nouvelle tentative tant que l'état est incertain. Une unique entrée `pending` n'ayant jamais été dispatchée peut toutefois être **modifiée dans la même ligne Dexie** : le bouton précise « Mettre à jour le bilan local », même si le navigateur a retrouvé Internet. Le code ne tente aucun RPC direct tant que cette entrée locale existe. Une entrée dispatchée/incertaine reste bloquée. L'action « Vérifier l'état de ce bilan » relit la file mais n'envoie aucune requête métier.
- En cas de **collision d'identité** (une tentative différente déjà conservée pour le même compte et la même semaine), l'interface explique que la copie précédente a été préservée et conseille de consulter la synchronisation / l'export personnel. L'état IndexedDB **inaccessible** est distinct d'un conflit de synchronisation réellement confirmé.
- Une autre semaine reste indépendante. Un brouillon local personnel peut continuer à être sauvegardé/consulté même si une tentative de synchronisation de cette semaine est protégée ; ce brouillon **ne remplace jamais** automatiquement le payload de la file.

## Tests écrits pour Codex

1. `offline/mutations.test.ts` : collision locale à message sûr, entrée mal formée, cas modifiable 100 % hors ligne, immutabilité après réponse incertaine, claim, retry, crash, statut erreur et entrée héritée sans marqueur.
2. `offline/weekly-review-queue.test.ts` : même compte/semaine, statuts, séparation d'identités, filtres sur payload et tri. Teste aussi la distinction entre brouillon local révisable, tentative émise et entrées historiques concurrentes.
3. `tests/e2e/weekly-queued-reload.spec.ts` : un bilan synthétique en conflit inséré dans IndexedDB ne doit pas pouvoir être renvoyé après reload. L'API de bilan est interceptée ; suppression de l'entrée synthétique puis nouveau contrôle de l'état. **Aucun RPC réel ne doit être modifié.**
4. `tests/e2e/weekly-never-sent-revision.spec.ts` : bilan synthétique jamais envoyé, navigation simulée hors ligne, modification dans **la même ligne de file**, sans RPC direct.
5. Scénarios supplémentaires à vérifier : réponse perdue après POST effectivement accepté, ancien `pending` avec `dispatchAttempted` absent, double onglet qui essaie simultanément de modifier la même semaine, et suppression éventuelle de la mutation par l'indicateur de synchronisation.
6. Comparer les RPC Supabase et leur table d'idempotence : l'existence d'une clé identique doit empêcher un doublon **côté serveur**, indépendamment des protections du client.

## Limitations et décisions conservées

- Les entrées plus anciennes sans marqueur de dispatch sont **gelées par précaution**, car le navigateur ne sait pas établir si le serveur a déjà reçu le POST. Cela peut nécessiter un examen manuel après migration.
- Le statut `pending` signifie « pas encore réconcilié », pas nécessairement « jamais envoyé ».
- Le replay automatique peut envoyer de nouveau la **même** tentative et son UUID ; cela dépend de l'idempotence réelle des RPC serveur à faire confirmer par Codex.
- La conservation locale reste de **7 jours** ; cet ajout ne change aucune durée ni règle de suppression.
- Pas de DA : Claude reste responsable de l'ergonomie finale, après validation technique Codex.

**Pas encore fait :** TypeScript, format/lint, Vitest, Playwright, vérification des contrats RPC, déploiement ou merge `main`.
