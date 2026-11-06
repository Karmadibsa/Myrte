# Myrte — activité spontanée et modification de séance : récupération sûre

Date : 16 octobre 2026. Branche : `dev`, PR #11 Draft.
**Code effectivement poussé, tests seulement écrits ; aucun lint, typecheck, test, build, migration, déploiement ou fusion exécuté.** `main` et la DA sont inchangées.

## Périmètre

Après la sécurisation des résultats de séance, cette passe ferme des lacunes de récupération dans deux autres parcours :

1. création d'une activité spontanée, hors ligne ou après une réponse réseau perdue ;
2. modification, déplacement ou suppression d'une séance planifiée.

## Correctifs réels

### 1. Les formulaires privés suivent le jeton/session Auth, pas seulement le compte

`apps/web/src/lib/auth-session-instance.ts` attribue un identifiant **opaque**, détenu en mémoire dans un `WeakMap`, à chaque objet session Auth. `SessionPage`, `SessionEditPage` et `SpontaneousSessionPage` incluent cette référence opaque dans leur clé React. Un changement de session, y compris nouveau JWT pour le même UID, provoque un démontage immédiat du formulaire précédent **sans inscrire le JWT dans un chemin, dans les logs ou dans la clé React**. Toute donnée privée ou confirmation en mémoire est ainsi liée à l'instance Auth qui l'a ouverte.

Tests rédigés : `apps/web/src/lib/auth-session-instance.test.ts`.

### 2. Activité spontanée

`SpontaneousSessionPage.tsx` capture `(user.id, session.access_token)` avant le début d'un envoi et vérifie via `supabase.auth.getSession()` que le **même UID et le même JWT** restent actifs avant la file hors ligne, avant le marquage `potentiallySent`, avant l'appel `createSpontaneousSession`, après sa réponse, et avant le nettoyage et la navigation. Après la sauvegarde durable du marqueur, le jeton de révision IndexedDB est à nouveau consulté pour empêcher l'envoi d'un brouillon remplacé entre-temps dans un autre onglet.

La vérification **en lecture seule** d'une tentative incertaine capture également ce JWT : un résultat tardif obtenu sous une autre session n'efface pas le brouillon ni ne conduit à une confirmation sur la nouvelle session.

`packages/database/src/sessions.ts` : `findOwnSessionReceipt()`, utilisé notamment pour la reprise des créations, exige maintenant le même `access_token` **avant et après** la requête de lecture `sessions`, au lieu de comparer seulement l'UID. Ce contrôle n'émet aucun RPC métier et ne change pas les RLS.

La suppression locale du brouillon exige la même session après la confirmation native `window.confirm` et après l'attente des sauvegardes locales, avant `removeDraftGuarded`.

`apps/web/src/offline/spontaneous-activity-choice.ts` interdit une substitution silencieuse d'activité : si une activité sélectionnée dans un brouillon ancien n'existe plus dans le catalogue, son identifiant d'origine est **conservé** et rendu comme indisponible ; l'utilisateur doit choisir une option valide avant tout nouveau RPC. Un formulaire vierge peut recevoir un premier choix de catalogue, mais **jamais** une tentative déjà marquée `potentiallySent`. Le `clientRequestId` original est conservé.

Tests rédigés : `apps/web/src/offline/spontaneous-activity-choice.test.ts`.

### 3. Modification de séance : confirmation SQL réelle

`apps/web/src/session/session-edit-confirmation.ts` implémente `confirmedSessionEdit`. Pour libérer une tentative `update_planned_session` marquée en IndexedDB, un HTTP 200 ne suffit pas : la réponse doit contenir **exactement un objet avec ID valide**, même `user_id`, même séance, origine `planned`, `result_status:null`, activité, précision, jour, heure, semaine, durée, distance et note d'intention correspondant à la demande.

La comparaison respecte le format `HH:MM:SS` de PostgreSQL face au `HH:MM` du formulaire et les valeurs `null` des champs non renseignés. Les contrats proviennent de `supabase/migrations/0011_session_management.sql`, `update_planned_session` retournant `public.sessions`.

`SessionEditPage` utilise cette vérification stricte avant de nettoyer le brouillon et naviguer. Une réponse absente, appartenant à un autre compte ou décrivant un calendrier différent reste un **résultat incertain**, sans deuxième écriture automatique.

Tests rédigés : `apps/web/src/session/session-edit-confirmation.test.ts`.

### 4. Modification/suppression : contexte Auth et sauvegardes conservatrices

`SessionEditPage` vérifie le compte/JWT d'origine avant et après `updatePlannedSession` ou `deletePlannedSession`. Le jeton est capturé **avant** l'ouverture de `window.confirm` pour la suppression. Le rejet réseau incertain conserve le marqueur `uncertainOperation` durablement, comme auparavant.

Pendant une tentative incertaine, un conflit ou un RPC en cours, le formulaire bloque désormais les éditions et les sauvegardes automatiques/manuelles susceptibles d'écraser le marqueur local. `discardDraft` revalide également le JWT avant d'effacer la copie IndexedDB, après la fenêtre de confirmation et après la relecture de la séance. La fiche retournée doit avoir le même `user_id`.

Lors du chargement, la séance et les listes de catégories/raisons sont refusées si leur enveloppe est absente ou malformée ; aucune absence de catalogue ne doit être présentée comme une liste vide confirmée.

## Vérifications Codex prioritaires, non effectuées dans cette passe

1. Exécuter format/lint/TypeScript/tests unitaires/build et scénarios E2E concernés ; collecter les résultats réels avant de promouvoir PR #11.
2. Faire alterner le JWT d'un **même UID** pendant `create_spontaneous_session`, `update_planned_session`, `delete_planned_session` et `findOwnSessionReceipt` : le résultat de l'ancienne session doit être ignoré sans libérer son marqueur local incertain.
3. Créer un brouillon spontané avec activité désormais cachée ; rafraîchir le catalogue : conserver l'ancienne valeur/idempotency key, afficher l'indisponibilité, interdire l'envoi tant qu'une activité valide n'est pas choisie. Une tentative `potentiallySent` doit rester totalement figée.
4. Interrompre l'application juste après marquage durable, perdre la réponse serveur puis recharger : aucun réenvoi automatique ; conservation du même identifiant client et vérification du reçu **en lecture seule**.
5. Injecter un faux retour HTTP 200 de modification (autre `user_id`, ID, horaire, date ou durée) : aucune confirmation et pas de nettoyage du brouillon. Vérifier un vrai retour SQL avec `HH:MM:SS`, état `date`, `datetime`, `week`, durée et intention nulles.
6. Ouvrir les fenêtres `window.confirm` de suppression séance/brouillon, changer de session dans un autre onglet, puis accepter : aucun effet de l'ancienne session.
7. Simuler une erreur IndexedDB et un conflit inter-onglets avant envoi : le brouillon et sa version courante ne doivent pas être écrasés. Vérifier les durées de rétention sept jours et les autorisations RLS SQL.

## Suite

Ces protections sont un **lot non validé** tant que Codex n'a pas exécuté la recette. Claude garde le travail visuel et peut proposer de meilleures interactions, en justifiant chaque changement. Aucun programme d'entraînement prescriptif ni nouvelle contrainte sportive n'a été ajouté.
