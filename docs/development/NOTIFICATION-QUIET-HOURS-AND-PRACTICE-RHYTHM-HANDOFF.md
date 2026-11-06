# Myrte — lecture du profil et cohérence des notifications

**17 octobre 2026 · `Karmadibsa/Myrte` · branche `dev` · PR #11 Draft.**

**Revue statique uniquement : aucun test, lint, typecheck, build, migration, déploiement ou merge exécuté.** Aucune direction artistique modifiée ; Codex est chargé des validations d'exécution.

## 1. Validation des rythmes du profil

### Problème

`apps/web/src/profile/read-contract.ts` validait `realistic_min_sessions_per_week >= 0`, la comparaison `minimum <= normal` et `normal <= 21`, **mais pas explicitement `normal >= 0`**. Un ensemble corrompu `minimum=-2, normal=-1` pouvait donc passer le contrôle et être affiché comme données serveur confirmées ; le minimum au-dessus de 21 était également non explicitement rejeté.

### Code poussé

- `requireOwnPracticeProfile` exige désormais pour les **deux rythmes** des entiers dans **[0,21]** et `minimum <= normal`.
- `apps/web/src/profile/read-contract.test.ts` ajoute les ensembles négatifs, les bornes excessives et les types incorrects. Les contrôles de propriétaire et les autres contraintes sont inchangés.

## 2. Cohérence globale de la plage de silence

### Problème

`get_my_notification_preferences()` dans `supabase/migrations/0082_notification_preferences_read_projection.sql` retourne des **lignes individuelles** de notification par catégorie. Les RPC plus anciennes acceptent des plages par catégorie, mais l'écran représente une seule **plage globale**. Avant ce lot, l'écran lisait la première catégorie disposant d'heures de silence et affichait ces heures comme le paramètre de l'utilisateur, même si les quatre autres catégories avaient **d'autres heures** ou aucune. Des données anciennes/incomplètes étaient donc présentées comme uniformes.

### Code poussé

- `apps/web/src/notifications/preferences-read.ts` : nouveau helper pur `summarizeNotificationQuietHours(rows)`. Il retourne `enabled`, `start`, `end` et `inconsistent`. Il distingue : aucune plage ; cinq catégories toutes identiques ; plages différentes ; nombre de catégories incomplet alors qu'une plage est présente.
- `apps/web/src/pages/NotificationSettingsPage.tsx` : l'écran affiche un avertissement explicite lorsqu'il n'existe **pas** de plage globale cohérente ; les heures d'une première catégorie restent modifiables, sans prétendre être appliquées partout. L'enregistrement passe par le RPC existant `set_notification_quiet_hours`, qui réalise déjà l'**harmonisation atomique des cinq catégories**.
- L'avertissement reste informationnel : il ne masque ni le contenu de la préférence, ni le formulaire permettant de résoudre l'écart.

### Validation du formulaire avant RPC

- `validQuietHoursWindow(start,end)` refuse les plages incomplètes, les heures impossibles et les **heures de début/fin identiques** ; les deux valeurs `null` désactivent la plage conformément au contrat SQL de `0026_notification_preferences.sql`.
- L'écran évite ainsi un RPC inutile lorsqu'un horaire est invalide.
- L'erreur de saisie est stockée dans `quietInputError`, **séparément** de l'état `error` qui désactive les contrôles faute de lecture serveur fiable. Sinon, un horaire erroné empêchait l'utilisateur de corriger ses champs. `quietInputError` disparaît dès que la plage, le bouton d'activation ou le champ horaire est modifié ; aucun rechargement n'est imposé.

### Tests écrits, non exécutés

`apps/web/src/notifications/preferences-read.test.ts` couvre :

- aucune plage, cinq plages identiques, catégorie absente, une catégorie sans plage, deux plages différentes ;
- fenêtre valide de jour ou de nuit, désactivation (`null/null`), plage partielle, heure invalide ou identique ;
- les tests préexistants de lecture stricte et de confirmation après RPC sont conservés.

## 3. Vérification SQL complémentaire : pas de migration inutile

La revue de `0026_notification_preferences.sql` pourrait laisser penser que `private.reconcile_session_reminders` fixe une notification à `p_as_of`. Mais la migration **`0022_session_reminder_guard.sql`** possède déjà le déclencheur `notification_jobs_prepare_session_reminder` sur la table, et sa fonction `private.prepare_session_reminder_job` recalcule la vraie échéance : **instant de la séance planifiée moins 30 minutes**, en tenant compte du fuseau du profil. Il n'est donc **pas justifié** d'ajouter une migration SQL sur le seul indice `p_as_of`. La recette Codex doit vérifier ce comportement dans l'état réel des migrations, y compris DST/été-hiver et les rappels déjà réconciliés.

## 4. Recette Codex prioritaire

1. `pnpm install`, puis la gate officielle dans `docs/development/LOCAL-GATE.md` sur la branche `dev`. Corriger les éventuels échecs **dans le code**, les relancer et consigner précisément le SHA, commandes et résultats. Ne pas annoncer de tests verts depuis cette revue.
2. Vérifier les valeurs négatives et supérieures à 21 du profil : refus `practice_profile_read_unconfirmed` sans masquer un autre compte ; valeurs de zéro à 21 valides lorsque `minimum <= normal`.
3. Injecter une liste de notifications avec une seule catégorie `22:00–08:00`, puis une autre sans plage : afficher l'avertissement et des heures **non confirmées globales** ; toutes les catégories identiques : aucun avertissement.
4. Enregistrer une plage depuis le navigateur et vérifier que le RPC renvoie cinq plages désormais identiques, y compris catégories désactivées. Répéter lorsque des catégories n'avaient pas de ligne préexistante.
5. Mettre heure de début = heure de fin : message local, **zéro RPC** ; modifier l'une des deux heures et réussir sans réinitialiser le formulaire ni recharge forcée. Vérifier `null/null` pour désactivation.
6. Vérifier le chemin Service Worker/notifications : test réellement planifié pour une séance future, rappel à T-30 minutes et non immédiat, report, fuseau/DST, silence nocturne et annulation lorsqu'une séance a été faite.
7. Contrôler l'absence d'exposition de textes libres, secrets ou comptes étrangers dans les préférences et les logs. Ne pas faire de changements visuels de DA ; Claude reste libre de proposer une meilleure présentation en justifiant les écarts.

## Statut

Le code a été poussé uniquement sur `dev` pour consolidation. **`main` et la PR #11 Draft sont conservées**, sans déploiement. Les scénarios mentionnés restent à valider en exécution.
