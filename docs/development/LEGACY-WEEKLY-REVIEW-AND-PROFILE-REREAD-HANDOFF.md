# Myrte — consolidation de la migration des bilans et du formulaire de profil

**Revue statique du 17 octobre 2026 — dépôt `Karmadibsa/Myrte`, branche `dev`, PR #11 Draft.**
**Aucune exécution de tests, lint, typecheck, build, migration, déploiement ou merge.** La DA reste réservée à Claude.

## Problèmes concrets trouvés

### Bilan hebdomadaire historiquement enregistré hors ligne

Une ancienne version stockait le bilan dans `submit_weekly_review:<weekStart>`; le modèle courant le stocke dans `submit_weekly_review:<userId>:<weekStart>`.

Le code dans `queueOfflineMutation()` déplaçait l'ancienne clé dans une transaction Dexie, mais forçait **systématiquement** `dispatchAttempted:true` et une **nouvelle révision**, même si la ligne héritée portait déjà une preuve explicite `dispatchAttempted:false`, `uncertainServerOutcome:false`, `attemptCount:0`, `lastError:undefined`, aucune réservation réseau et un payload validable.

Cela provoquait un **faux état « possiblement expédié »**, bloquant la reprise de bilans réellement jamais envoyés. La nouvelle révision rendait par ailleurs obsolète l'instantané de prélecture `QueueActionSnapshot` d'un bilan légitimement modifiable.

### Profil personnel : affichage après vérification serveur

Le formulaire de `ProfilePage` utilise des champs `defaultValue` non contrôlés. Sa clé de remontage était fondée uniquement sur le nom, le rythme normal et le jour du bilan : **un changement d'objectif, « pourquoi », identifiant social, situation actuelle, minimum ou heure du bilan** pouvait être relu depuis le serveur mais rester affiché sous sa valeur initiale dans l'input.

`confirmedProfileSettings()` comparait le handle serveur à `input.socialHandle.toLowerCase()`, tandis que `supabase/migrations/0017_profile_settings.sql` stocke **`nullif(trim(p_social_handle),'')` sans transformation en minuscules**. L'interface autorise aussi les majuscules. Exemple : `Alex-Dev` sauvegardé correctement pouvait être signalé à tort comme une modification non confirmée.

## Correctifs réellement poussés

### 1. Migration locale distinguant le certain de l'incertain

- `apps/web/src/offline/mutations.ts` ajoute `prepareLegacyWeeklyReviewMigration(legacy,newId,origin,expected,replacementRevision)`, fonction métier isolée pour tests unitaires sans recours à un faux succès d'intégration.
- Elle vérifie **avant tout delete/add** que la ligne est réellement un bilan au schéma valide et que son ancienne clé et sa nouvelle clé correspondent à la **même semaine et au même propriétaire**.
- Si un préflight `offline` avait offert une version de la ligne, elle vérifie **l'exacte révision précédente**. Un snapshot `null` alors qu'une ancienne ligne existe ou une révision remplacée par un autre onglet provoque une collision explicite. Aucune suppression locale n'est autorisée dans ce cas.
- Lorsqu'un ancien bilan porte une preuve explicite de premier envoi **non tenté** (`canReplacePendingWeeklyReview`, aucune réservation), la migration conserve **`dispatchAttempted:false` et l'`actionRevision` initiale**, permettant le parcours normal ou la révision sous CAS.
- Lorsque la preuve est absente, ambiguë, anciennement expédiée ou lorsque le statut est un échec/conflit, la migration reste **conservatrice** : `dispatchAttempted:true`, nouvelle révision, puis quarantaine/récupération suivant les garde-fous déjà en place.
- La transaction Dexie conserve ses protections d'origine : impossible de migrer un ancien `syncing`, impossible d'écraser un identifiant scoped déjà occupé, aucune migration de données d'un autre compte.

### 2. Tests de migration écrits, pas exécutés

`apps/web/src/offline/mutations.test.ts` :

- bilan hérité valide, 100 % hors ligne, avec révision de prélecture exacte : migration validable sans inventer de départ réseau ;
- ancien snapshot devenu obsolète ou snapshot `null` : collision ;
- ancien `kind` différent, semaine incohérente entre payload/clé, schéma invalide et nouvelle clé d'un autre utilisateur : collision **avant modification Dexie** ;
- marqueur de dispatch manquant, `uncertainServerOutcome` inconnu, réservation ancienne, compteur non nul, statut échoué : **jamais transformés en « jamais envoyés »**.

### 3. Profil : remise à jour fidèle aux valeurs serveur

- `apps/web/src/pages/ProfilePage.tsx` introduit `formRevision` et le fait progresser **uniquement après un rechargement vérifié** du profil et de la pratique. La clé du formulaire dépend de cette révision, pas d'un sous-ensemble arbitraire de valeurs. Après un enregistrement puis une relecture (succès, refus ou conflit), tous les champs non contrôlés récupèrent **les mêmes valeurs serveur**. L'édition normale entre deux relectures n'est pas effacée.
- `apps/web/src/profile/read-contract.ts` compare désormais le handle via `trim()` **sans `toLowerCase()`**, comme `update_profile_settings` dans le SQL vérifié.
- `apps/web/src/profile/read-contract.test.ts` : handle mixte `Alex-Dev` confirmé avec sa casse d'origine, handle réellement différent par la casse rejeté, espaces autour du texte admis conformément au `trim` SQL. Tests seulement écrits.

## Plan Codex (réel, indispensable avant fusion)

1. Exécuter vérifications TypeScript, lint, tests unitaires, build et parcours navigateur sur `dev`. Noter les vraies sorties, ne pas inférer de réussite du présent handoff.
2. Créer dans IndexedDB un bilan d'ancienne génération **strictement non envoyé** (`pending`, flags `false/false`, zéro tentative, aucun claim) sous l'ancienne clé date-only. Simuler `getWeeklyReviewQueueState`, puis un enregistrement/révision sous la nouvelle clé. Le contenu original et la preuve d'absence de dispatch doivent survivre ; **un seul bilan** par propriétaire/semaine.
3. Refaire avec réponse perdue, flag absent, compteur supérieur à zéro, vieux claim, `failed` ou `conflict` : **pas de réexpédition automatique ni modification en « unsent »**. Le cas `syncing` ne doit jamais être déplacé.
4. Exécuter deux onglets et laisser le deuxième remplacer la révision entre preflight et transaction Dexie : collision opaque, pas d'effacement/doublon.
5. Insérer un ancien bilan avec payload d'une **autre semaine** ou kind corrompu : migration refusée avant delete/add. Le fichier local reste exportable.
6. Enregistrer sur Profil un identifiant social avec majuscules, puis modifier séparément le « pourquoi », l'objectif, le minimum et l'heure du bilan. Après le **read-back** réussi, vérifier que chaque `defaultValue` reflète la réponse serveur. Après une mise à jour refusée, vérifier la même remise à jour et l'absence de faux message « réussite ».
7. Vérifier les contrôles stricts de JWT d'origine, RLS, politiques d'idempotence serveur, confidentialité des textes libres, rétention de 7 jours et fonctionnement de l'export local.

## Limites

La migration conservatrice n'affirme jamais qu'un ancien RPC a échoué sous prétexte que ses données locales sont anciennes. La validation de l'absence d'envoi repose sur les flags explicites d'une ligne, pas sur un calcul d'horodatage. `formRevision` évite la persistance visuelle de vieux champs, mais ne fournit pas une transaction atomique entre les tables SQL profil et pratique. Aucun changement de DA ni fusion dans `main`.
