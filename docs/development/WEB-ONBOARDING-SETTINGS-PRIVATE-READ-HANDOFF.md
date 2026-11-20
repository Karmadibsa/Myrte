# Myrte — onboarding et paramètres privés : durcissement des lectures et confirmations

**Date : 16 octobre 2026. Branche `dev`, PR #11 Draft.**
Travaux réels : fichiers TypeScript et tests ajoutés/modifiés puis poussés. **Aucun test, typecheck, lint, build, migration, déploiement, merge ni modification de direction artistique exécuté pendant cette passe.**

## Défauts identifiés statiquement

- `OnboardingPage` interprétait `readOnboardingDraft() === null` comme une absence de brouillon ; or un enregistrement local préexistant et malformé peut contenir les seuls textes « pourquoi » et objectif de la personne. La première récupération réinitialisait alors un formulaire vierge, pouvant écraser les réponses sauvegardées. La page était aussi liée au seul UID, sans remontage sur remplacement du JWT d'un même compte.
- L'onboarding traitait `data ?? []` comme un catalogue d'activités confirmé même si la réponse était `null` ou malformée.
- `ActivitiesSettingsPage`, `PrivacySettingsPage`, `NotificationSettingsPage` et `ProfilePage` traitaient des réponses SQL/RPC `null` comme des listes vides valides, ne vérifiaient pas toujours la propriété des données, et les vues/actions n'étaient liées qu'au UID (pas à la session Auth exacte).
- Plusieurs réglages affichaient « Enregistré » après un HTTP 200 **même quand le rechargement de contrôle avait échoué**. Le succès transport n'établit pas à lui seul les valeurs conservées en base.
- Les créations d'activités personnalisées en deux appels (création, préférence) pouvaient démarrer la deuxième mutation sans revalider le JWT actif.

## Modifications réelles

### Onboarding : `apps/web/src/pages/OnboardingPage.tsx`

- Utilise `authSessionInstanceKey(session)` pour remonter les champs et la progression dès que la session est remplacée, **sans enregistrer le jeton dans la clé React**.
- `inspectLocalDraft(stored,'onboarding',readOnboardingDraft)` traite une ligne présente mais illisible comme `unreadable` : verrou `localConflictRef`, aucune autosave ni finalisation sur un brouillon reconstruit. Le bouton de rechargement ne débloque qu'après une lecture valide ou une vraie absence de ligne, sous garde Dexie de révision.
- Le catalogue passe par `cachedActivityCatalogSchema.safeParse`. Un `null` ou contenu hors contrat affiche une erreur et n'est pas interprété comme « aucune activité ».
- La finalisation vérifie UID **et JWT exact** avant/après `complete_onboarding`. Le verrou de double-submit est pris **après** la validation synchrone afin de ne pas bloquer indéfiniment les corrections des champs.
- Le stockage indisponible en navigation privée suit toujours le comportement initial quand aucun contenu illisible n'a été reconnu ; la purge de confidentialité continue de bloquer toute mutation.

### Activités : `apps/web/src/activities/settings-read.ts`, `ActivitiesSettingsPage.tsx`

- `requireActivitySettingsRows` valide tableau, champs essentiels, identifiants non répétés, booleans, activité système sans propriétaire et activité personnalisée **du compte d'origine**.
- `requireActivityPreferenceRows` valide IDs et `sort_order` entier non négatif ; `null` et résultats incorrects refusés.
- `confirmedNewCustomActivity` vérifie un retour RPC `create_custom_activity` appartenant bien à l'utilisateur, de type personnel ; l'ajout automatique à ses favoris ne démarre que si le JWT original est toujours actif.
- Les actions ne revendiquent une réussite qu'après un `refresh` validé sous la même session ; erreurs de relecture => boutons indisponibles, pas de faux « Enregistré ».

### Confidentialité : `sharing-preset.ts`, `PrivacySettingsPage.tsx`

- Nouveau `requireSharingPresets` : uniquement `friend/close_friend`, 11 clés autorisées, `allowed:boolean` et absence de doublons. `null` interdit ; tableau vraiment vide reste la représentation valide des permissions par défaut.
- Isolation par JWT, lecture gardée, et vérification du **réglage demandé** via `resolvedSharingPermission` sur les lignes serveur rechargées. Si l'écriture a répondu 200 mais que la valeur effective ne correspond pas, l'écran n'annonce pas de succès.

### Notifications : `preferences-read.ts`, `NotificationSettingsPage.tsx`

- Projection `get_my_notification_preferences` validée : cinq catégories connues, booleans, plages horaires SQL `HH:MM[:SS]` complètes et appariées, pas de doublons.
- Relecture sous même UID/JWT après chaque `setNotificationPreference` / `setNotificationQuietHours`. La catégorie demandée, ou les horaires attendus sur les cinq lignes SQL, doivent être observés exactement avant confirmation positive.
- La valeur désirée d'une case est capturée synchronement avant l'opération asynchrone ; aucune référence à un événement React potentiellement périmé dans la vérification de retour.
- Les opérations Push du navigateur conservent leurs limites distinctes : l'abonnement navigateur seul **ne prouve pas** le rattachement au compte.

### Profil : `profile/read-contract.ts`, `ProfilePage.tsx`

- `requireOwnProfile` et `requireOwnPracticeProfile` exigent `user_id` exact et valident les valeurs exploitées (nom/pseudo, situation, rythmes, temps de bilan). `requirePracticeChanges` rejette les historiques `null`, malformés ou dupliqués.
- Le profil se remonte sur remplacement de session Auth, vérifie le JWT avant et après lecture et écriture, et ne dit « Profil et repères enregistrés » qu'après un nouveau `SELECT` confirmant les valeurs attendues (nom, identifiant social, timezone, textes, rythme, rappels de bilan).
- La vérification de déconnexion conserve le contrôle du JWT d'origine autour de l'estimation de perte locale et de la confirmation native.

## Tests rédigés, jamais exécutés

- `apps/web/src/onboarding/draft.test.ts` complété : copie « pourquoi » illisible vs absence réelle ; conservation des textes valides.
- `apps/web/src/activities/settings-read.test.ts` : comptes différents, activités système et personnelles, résultat RPC invalide, préférence dupliquée.
- `apps/web/src/privacy/sharing-preset.test.ts` complété : `null` vs `[]`, audience/clé inconnues, autorisation non booléenne, doublons.
- `apps/web/src/notifications/preferences-read.test.ts` : catégories, plages horaires, réponse ambiguë, confirmation de chaque horaire.
- `apps/web/src/profile/read-contract.test.ts` : données de compte, rythmes/heure incohérents, relecture exacte, historique absent/dupliqué.

## Checklist Codex (NE PAS FUSIONNER sans cette validation)

1. Lancer les vraies commandes lint/format, TypeScript, unitaires, build et E2E et conserver sorties/SHA. Aucune assertion de succès ici.
2. Onboarding : créer un brouillon IndexedDB valide avec « pourquoi » personnel, le corrompre et recharger ; vérifier que les réponses ne sont **ni écrasées, ni envoyées**. Simuler changement de JWT du même UID avant réponse RPC : l'ancien écran ne reçoit aucune confirmation. Vérifier champs invalides puis corrigés : pas de verrou de submit persistant.
3. Onboarding : simuler `getSystemAndOwnActivityTypes` en `null` ou avec IDs invalides ; l'écran ne prétend pas montrer une vraie liste vide.
4. Activités : injecter une activité personnelle appartenant à un autre UID et un faux `HTTP 200` création sans ID/propriétaire ; aucune préférence ou liste ne doit être publiée. Perdre la réponse du deuxième RPC après création : proposer une relecture et éviter un doublon.
5. Confidentialité : injecter `null`, deux permissions identiques et un `allowed` non booléen ; état inconnu, actions indisponibles. Répondre 200 à une écriture mais faire relire l'ancienne valeur : pas de succès.
6. Notifications : `null`, horaires non appariés, catégories manquantes après `set_notification_quiet_hours`, JWT changé pendant lecture. Confirmer une plage de silence seulement quand les cinq catégories reflètent réellement les horaires demandés.
7. Profil : un `profiles.user_id` ou `practice_profiles.user_id` différent et un historique malformé doivent faire échouer la vue ; vérifier que les champs « Pourquoi » et objectifs ne fuitent jamais entre comptes/sessions. Simuler 200 puis relecture échouée ou valeurs inexactes : aucun succès.
8. Tester les changements de compte, déconnexion, purge locale et comptes réauthentifiés en parallèle pour vérifier qu'aucune nouvelle mutation ne se poursuit depuis un ancien formulaire. Examiner les RLS SQL comme autorité finale.
9. Conserver la règle de 7 jours, l'absence de programmes d'entraînement prescriptifs et le report de la DA à Claude. Toute alternative UX doit être justifiée sans relâcher les invariants de confidentialité et de dédoublonnage.

## Suite

La prochaine action utile est une **passe Codex d'intégration et de recette réelle sur la branche `dev`**, correction des erreurs de compilation/contrats SQL, puis revue de la PR #11 avant toute éventuelle fusion sur `main`. Aucune intervention Axel n'est nécessaire pour la phase de code actuelle.
