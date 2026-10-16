# Myrte — calendrier sportif, bilans et catalogues d'activités

Date : 16 octobre 2026. Branche : `dev`, PR #11 Draft.
**Travail réel poussé sur GitHub. Aucune suite de tests, typecheck, build, migration ou déploiement exécuté.**

## Défauts identifiés et corrigés dans le code

### 1. La semaine pouvait afficher un faux calendrier vide

Dans `WeekPage.tsx`, `getWeekSessions` est un RPC `RETURNS SETOF public.sessions`. La page interprétait jusqu'ici `data ?? []` comme un résultat valide et passait `sessionsVerified` à `true`. Un `null` ou une projection non conforme pouvait donc présenter **« Aucune séance »** alors que la lecture avait échoué.

Autre risque : `sessions`, `loading`, `weekLoadError` et `sessionsVerified` étaient des états indépendants non liés au `weekStart`. Sur le premier rendu après navigation d'une semaine à l'autre, les anciennes lignes pouvaient apparaître sous le nouvel en-tête.

**Correction :** `apps/web/src/week/week-read-state.ts` définit `WeekReadState` ({ compte, référence de session, semaine, `phase`, lignes, fuseau et erreur). `visibleWeekRead` refuse **au rendu** toute réponse d'un autre compte, d'une autre session ou d'une autre semaine. `requireWeekSessions` refuse `null`, une réponse hors tableau, les entrées malformées, les identifiants en doublon, les statuts inconnus et les séances spontanées sans date de début valide. `WeekPage` vérifie via `supabase.auth.getSession()` le compte/JWT d'origine avant ET après la lecture. La réponse est rattachée à la date demandée, et non à une valeur obsolète du formulaire.

### 2. Les activités spontanées pouvaient être affichées le mauvais jour

`get_week_sessions` filtre les séances spontanées entre minuits **dans `profiles.timezone`** (cf. `supabase/migrations/0011_session_management.sql`). La page les répartissait ensuite avec `actual_started_at.slice(0,10)`, c'est-à-dire la date brute UTC du timestamp PostgREST. Une séance commencée juste après minuit dans le fuseau de l'utilisateur pouvait donc apparaître sous le dimanche précédent, voire ne pas apparaître sous le bon jour.

**Correction :** `WeekPage` lit le fuseau du profil avec `getMyProfile` dans son chargement, emploie le même fallback `Europe/Paris` que le SQL lorsque le profil/fuseau est absent, et refuse les zones invalides. `apps/web/src/week/week-date.ts` convertit le timestamp avec `Intl.DateTimeFormat(...).formatToParts` dans ce fuseau : le changement d'heure et les décalages UTC négatifs sont couverts. Le fuseau est associé au snapshot de la semaine, jamais à un ancien chargement.

### 3. La lecture des bilans hebdomadaires pouvait être déclarée vérifiée malgré une réponse invalide

`WeeklyReviewsPage` faisait `(result.data ?? [])` puis `setReviewsVerified(true)`. Or ce drapeau sert à empêcher des envois en ligne sans connaître les bilans déjà présents. L'absence de projection serveur n'est pas la preuve qu'il n'existe aucun bilan.

**Correction :** `apps/web/src/week/weekly-reviews-read.ts` vérifie un vrai tableau, la propriété `user_id` **identique au compte actif**, les IDs, semaines uniques, statuts et champs nécessaires. Un `null`, un bilan d'un autre compte ou un résultat ambigu laisse `reviewsVerified` faux ; le code conserve le traitement d'erreur et de reprise déjà présent. Les brouillons, les tentatives potentiellement envoyées, la file offline et les protections anti-doublon ne sont pas refondus.

### 4. Un catalogue d'activités mal formé pouvait écraser la copie locale

`WeekPage` et `SpontaneousSessionPage` consommaient les activités serveur avec `data ?? []` et publiaient les objets sans validation. En cas de réponse `null` ou de lignes invalides, une liste locale valide pouvait disparaître de l'interface.

**Correction :** les deux pages appliquent maintenant le schéma déjà présent `cachedActivityCatalogSchema.safeParse` **avant** tout `setActivities` ou cache IndexedDB. Sur échec, elles montrent un message d'erreur sans effacer les options locales existantes. La création serveur reste validée côté RPC.

## Tests rédigés, non exécutés

- `apps/web/src/week/week-read-state.test.ts` : changement de semaine, compte, session, réponse en erreur/chargement, tableau réellement vide, projection corrompue/doublon.
- `apps/web/src/week/week-date.test.ts` : UTC dimanche soir → Paris lundi, US dimanche, passages heure d'été/hiver.
- `apps/web/src/week/weekly-reviews-read.test.ts` : vraie liste vide, owner exact, retour `null`, compte étranger, semaine/ID dupliqués, statut invalide.
- Déjà présents : `apps/web/src/offline/activity-catalog.test.ts` et tests d'idempotence/brouillons hors ligne.

## Checklist Codex avant promotion ou merge

1. Exécuter les scripts de format, lint, TypeScript, tests unitaires, build et E2E Web définis dans le dépôt. Consigner les résultats **effectifs** et corriger les erreurs rencontrées.
2. En présence de vraies séances de test, passer de semaine A à B pendant un RPC A retardé ; aucune ligne de A ne doit se retrouver sous B. Renouveler le JWT et répéter. Vérifier qu'une réponse `null` à `get_week_sessions` présente une erreur, **jamais** « Aucune séance ».
3. Créer une séance spontanée proche de minuit Paris, et une autre proche de minuit US : confirmer que le jour de rendu est le même que celui sélectionné côté SQL avec `profiles.timezone`. Vérifier les dates 2026-03-29 et 2026-10-25 lors des transitions DST.
4. Avec un utilisateur synthétique A, injecter `null` ou une ligne `user_id=B` à `getWeeklyReviews` : `reviewsVerified` doit rester faux ; ne pas débloquer l'envoi en ligne. Vérifier un `[]` réellement confirmé, un bilan existant, les brouillons persistés et le suivi hors ligne.
5. Injecter une réponse HTTP 200 `null` ou `[{id:'invalid', label:''}]` au catalogue d'activités pendant qu'un cache local valide existe. L'UI conserve ses options précédentes ; aucune entrée corrompue n'est persistée.
6. Vérifier RLS serveur, autorisations par compte, effets de rotation JWT, et conformité des RPC avec les migrations courantes. Les garde-fous client ne remplacent jamais les permissions SQL.

## Limites et Claude

Aucune refonte DA, aucun programme d'entraînement imposé, aucun changement de règles produit non discuté. Claude peut améliorer les libellés et la présentation du calendrier après audit, en argumentant toute critique des invariants. **Ne pas masquer une erreur derrière une affirmation « aucune séance » ou « aucun bilan ».**
