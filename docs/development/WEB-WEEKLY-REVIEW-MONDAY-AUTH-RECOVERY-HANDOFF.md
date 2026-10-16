# Myrte — bilans hebdomadaires : lundi, sessions Auth, brouillons et confirmation

**Date : 16 octobre 2026. Branche : `dev`. PR #11 : Draft.**
**Code et tests rédigés/poussés, mais AUCUN test, typecheck, lint, build, E2E, migration, merge ou déploiement exécuté.**

## Défauts observés statiquement

1. `WeeklyReviewsPage` utilisait une expression régulière **doublement échappée** (`/^\\d{4}-\\d{2}-\\d{2}$/`) dans la validation du lundi. Contrairement au contrat du brouillon (`/^\d{4}-\d{2}-\d{2}$/`), elle ne reconnaissait pas une vraie date comme `2026-10-12` : la soumission d'un bilan valide était refusée.
2. Le formulaire de bilan était lié au seul `user.id` ; un changement de session du même compte pouvait laisser visible une saisie ou une confirmation issue de l'ancienne session pendant un rendu React.
3. `onSubmit`, `verifyOriginalReceipt`, `saveFailedAttemptLocally` et `discardCurrentWeekDraft` contrôlaient essentiellement l'identifiant utilisateur, non le **JWT exact capturé au départ**. La réponse serveur ou une suppression locale pouvaient arriver après une reconnexion du même compte.
4. `onSubmit` vérifiait la version Dexie **avant** la barrière persistante `potentiallySent`, mais pas entre cette écriture de protection et le RPC effectif : une autre fenêtre pouvait modifier le brouillon pendant cet intervalle.
5. L'écran annonçait un conflit de version serveur `draftConflict`, mais autorisait encore le bouton d'envoi malgré ce conflit connu, quitte à attendre la réponse `40001`.
6. Les anciens tests de `findOwnSessionReceipt` et `findOwnWeeklyReviewReceipt` utilisaient des fausses sessions Auth **sans access_token**. Ils ne correspondent plus aux contrats des lecteurs durcis précédemment, et pouvaient donc échouer avant même d'éprouver le comportement ciblé.

## Correctifs réellement poussés

### Calendrier des bilans

- `apps/web/src/week/review-week.ts` : `isValidReviewWeek(value, lastAllowedMonday)` vérifie la **forme ISO, une vraie date, le lundi local à 12h et l'absence de semaine future**. Cette fonction remplace la regex mal échappée et le contrôle dispersé dans `WeeklyReviewsPage`.
- `apps/web/src/week/review-week.test.ts` : tests **écrits non exécutés** pour 2026-10-12 et lundis précédents, lendemain/mardi et dimanche, dates futures, 30 février, mauvais formats, transitions DST Paris.

### Identité de session

- `WeeklyReviewsPage` se remonte dès qu'une nouvelle référence de session Auth est fournie, grâce à `authSessionInstanceKey(session)` (clé opaque **sans JWT**), tout comme les autres formulaires sportifs.
- `sameReviewSession(owner, token)` revérifie le couple `user.id + access_token` en mémoire et via `supabase.auth.getSession()`, avant les appels métier et après leurs étapes asynchrones.
- `refresh()` exige le bon JWT avant/après la lecture de `getWeeklyReviews`; aucune réponse d'une ancienne session ne doit marquer une liste comme vérifiée.
- `onSubmit` recontrôle le JWT après la sauvegarde initiale, la lecture de file, la mise en attente hors ligne, l'inscription du marqueur `potentiallySent`, et après la réponse de `submitWeeklyReview`. Elle revalide **la révision locale IndexedDB entre le marqueur et le RPC**, sans réessayer automatiquement les écritures incertaines.
- `verifyOriginalReceipt` ne nettoie le brouillon qu'après vérification en lecture seule sous le même JWT ; `saveFailedAttemptLocally` garde le **payload exact** de la tentative initiale et contrôle le JWT autour de la mise en file.
- `finishDraft(week, owner, token)` revérifie le compte et JWT avant l'effacement gardé par revisionToken. `discardCurrentWeekDraft` capture la semaine/le jeton **avant la confirmation `window.confirm`**, puis recontrôle avant suppression et avant l'affichage de son résultat.
- `packages/database/src/weekly.ts` : `findOwnWeeklyReviewReceipt` vérifie le même JWT avant/après le `SELECT`, pas seulement le même UID. `maybeSingle` vide reste une preuve **inconclusive**, jamais une autorisation de réémettre le RPC.

### Conflit déjà connu

- Quand `draftConflict=true`, le bouton et le gestionnaire d'envoi de bilan sont bloqués **avant** la mutation. L'avertissement explique la nécessité de comparer ou d'abandonner le brouillon avant une autre tentative. Aucun remplacement silencieux des données serveur.

### Tests adaptés

- `packages/database/src/receipt-lookups.test.ts` : doubles Auth avec `access_token`, nouveaux scénarios « même UID, JWT renouvelé pendant le reçu » pour les séances et les bilans.
- `apps/web/src/week/review-week.test.ts` : lundi local, faux ISO, changement d'heure et futur.
- Les tests existants `weekly-review-form-draft.test.ts`, `weekly-reviews-read.test.ts`, `weekly-review-queue.test.ts` et offline doivent être inclus dans la recette.

## Checklist Codex (NO-GO jusqu'aux résultats de recette)

1. Exécuter les commandes réelles du dépôt (typecheck, format/lint, tests unitaires, build, E2E), corriger les défauts et consigner SHA + sorties. **Ne pas interpréter les tests simplement écrits comme validés.**
2. Bilan pour la semaine de **lundi 12 octobre 2026** : avec une session active, saisir et soumettre un bilan normal ; vérifier l'absence du refus « choisir le lundi ». Vérifier semaine future, mardi, dimanche, faux 30 février, passage DST et années différentes.
3. Suspendre `getWeeklyReviews`, `submitWeeklyReview`, `findOwnWeeklyReviewReceipt`, ou la sauvegarde Dexie et changer de JWT **sans changer d'UID** : aucune réponse ancienne ni suppression d'un brouillon de la nouvelle session.
4. Suspendre la confirmation de suppression du brouillon, se déconnecter/reconnecter dans un autre onglet, accepter : `removeDraftGuarded` ne doit pas s'exécuter sur le brouillon de l'ancienne session.
5. Changer un brouillon d'une seconde fenêtre entre l'inscription de `potentiallySent=true` et `submitWeeklyReview` : **aucun RPC ne part** et le brouillon incertain reste conservé.
6. Perdre volontairement une réponse `200`/RPC après réussite SQL : conserver le même `clientRequestId`; vérifier via `findOwnWeeklyReviewReceipt` en **lecture seule**, sans renvoyer la tentative.
7. Forcer un `expectedUpdatedAt` ancien : `draftConflict` bloque explicitement l'envoi et conserve les réponses locales. Vérifier les protections RLS, l'idempotence SQL et la rétention 7 jours.
8. Vérifier que l'ancienne campagne `receipt-lookups.test.ts` ne nécessite plus de JWT absent dans ses fakes, puis enrichir les E2E pour changements de compte et multi-onglets.

## Décisions préservées

Aucun programme imposé, aucune DA figée, aucune modification des politiques SQL, de la rétention ou des règles de recherche. Claude conserve l'UX/DA et peut proposer de meilleures alternatives **en argumentant** ; ne pas retirer la distinction « non confirmé » vs « jamais envoyé » et les contrôles Auth/idempotence.
