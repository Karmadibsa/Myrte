# Myrte — backlog qualité pré-gel (Bible IA, 14 octobre 2026)

**Base :** audit statique du commit `801993264bcedcd0e1d283d0eddf3a6c0cb8182e` et Bible IA fournie (84 règles / 14 domaines + 16 règles de première utilisation). Ce document est un registre **d'exigences et de preuves à obtenir**, pas une certification ni une recette exécutée. Utiliser le HEAD `dev` le plus récent pour toute reprise.

## Ordre de travail validé

1. **Développement pré-gel** : construire le MVP, écrire les tests, documenter les risques sans imposer de direction artistique ; tests potentiellement non exécutés.
2. **Gel métier puis Codex** : installer et figer les dépendances, générer les types DB, corriger le code et faire passer les tests, vérifier DB/RLS/RPC/E2E/Push/qualité et fournir les preuves datées.
3. **Claude** : audit critique puis UX/UI/DA ; proposer avec raisons les meilleures alternatives lorsque des décisions techniques ou produit paraissent absurdes ; conserver permissions, flux et comportements métiers non explicitement arbitrés.
4. **Recette finale** : contrôler l'artefact/SHA exact ; accord explicite avant toute promotion vers `main` ou déploiement.

## Correspondance observations → issues

| Audit  | Sujet                                  | Suivi GitHub                          |
| ------ | -------------------------------------- | ------------------------------------- |
| AUD-01 | Lockfile pnpm absent                   | #3 ; résolution à valider par Codex   |
| AUD-02 | Types Supabase placeholder             | #3                                    |
| AUD-03 | Exécution migrations/pgTAP/build       | #3                                    |
| AUD-04 | E2E, sécurité, Web Push                | #5, #6, #10                           |
| AUD-05 | Conflits et reprises offline           | #7                                    |
| AUD-06 | Suppression du compte / retrait étude  | #8 ; **à arbitrer** avec référent/DPO |
| AUD-07 | Anti-abus du Cercle                    | #12 ; **à arbitrer** avant quotas     |
| AUD-08 | Première utilisation et première tâche | #17, #21                              |
| AUD-09 | Journal/diagnostic expurgé             | #16                                   |
| AUD-10 | Erreurs compréhensibles et sûres       | #15                                   |
| AUD-11 | CI, revue Codex avant Claude           | #4, #20                               |
| AUD-12 | Sauvegarde/restauration vérifiée       | #18, #10                              |
| AUD-13 | Consolidation des scripts Windows      | #19, #3                               |
| AUD-14 | Handoff gel métier/Codex/Claude        | #20, #13, #21                         |
| AUD-15 | Partage par séance et choix UX         | #14, #13                              |

## Critères de fermeture des issues

Une issue n'est fermée que si **tous** les critères d'acceptation sont démontrés et reliés à un commit, une version de l'environnement et, si nécessaire, un journal expurgé. Distinguer : **écrit**, **exécuté**, **réussi**, **en échec**, **non testé**, **à arbitrer**. Un script présent ne vaut pas preuve de sa réussite.

## Inventaire constaté lors de l'audit

- Web et Admin, Supabase, Dexie, PWA, Push ; 97 migrations SQL et 98 fichiers pgTAP **présents**.
- Le fichier `pnpm-lock.yaml` est absent du dépôt lors de l'audit.
- `packages/database/src/database.types.ts` contient encore une définition placeholder. Génération requise sur Supabase local.
- PR #11 `dev` → `main` en Draft ; `main` à préserver.

## Lot de code lancé après l'audit

- #15 : messages d'erreur publics centralisés dans `packages/domain/src/public-errors.ts` et partagés par Web/Admin ; protections des écrans métier et administration ; neutralité des erreurs de blocage du Cercle ; tests `public-errors.test.ts`, `user-errors.test.ts`, `social-errors.test.ts` et garde statique ajoutés. **Tests écrits, non exécutés** ; issue ouverte avant revue Codex.
- Les autres lots sont à réaliser par ordre de risque, en visant la qualité fonctionnelle avant le gel, pas la DA.

## Lot #16 — diagnostic partageable Windows

- `scripts/create-safe-diagnostic.ps1` : génération du TXT et ZIP **par liste d'autorisation** (résultat, étape, date, SHA et version Node contrôlés).
- `02-MYRTE-INSTALLER-ET-TESTER.bat` : rapport automatique à la fin des gates (succès/échec/annulation) ; pas de copie des logs bruts.
- `scripts/test-safe-diagnostic.ps1` : tests synthétiques de confidentialité (ZIP contenant seulement le rapport, absence de fausses clés/tokens, états de gate) raccordés à `gate-core.bat`.
- `.gitignore` exclut `reports/` ; procédures décrites dans `docs/development/LOCAL-GATE.md`.
- **À Codex :** faire tourner le test PowerShell sur Windows, inspecter le ZIP, puis seulement envisager de fermer #16. Le ZIP ne remplace pas un extrait de log revu manuellement si l'analyse détaillée est nécessaire.

## Lot #17 — reprise de la première utilisation

- `apps/web/src/onboarding/draft.ts` : brouillon partiel contrôlé, clé par compte et validation métier finale uniquement à la soumission.
- `OnboardingPage.tsx` : sauvegarde automatique temporaire dans Dexie, rechargement d'un brouillon, reprise après interruption, réessai du catalogue d'activités et effacement de la copie locale après succès.
- `apps/web/src/offline/drafts.ts` : réemploi du magasin existant ; le nettoyage des brouillons expirés reste à 7 jours et la purge à la déconnexion est déjà câblée.
- `apps/web/src/onboarding/draft.test.ts` et `tests/e2e/onboarding.spec.ts` : tests **écrits non exécutés** (isolation, données invalides, reprise après actualisation, completion et purge IndexedDB).
- **Codex** : valider l'exécution, la compilation, les cas IndexedDB indisponible et changement rapide de compte, les validations du serveur.
- **Claude** : challenger la progressivité et le wording, organiser la première tâche utile après onboarding, sans tutoriel imposé ni demande Push au démarrage.
- **Confidentialité** : les champs de texte libre peuvent être temporairement conservés en local ; expliciter cela avant toute expérimentation.

## Lot #7 — isolation de la synchronisation lors des changements de compte

- `apps/web/src/offline/mutations.ts` vérifie la session Supabase courante **avant la file**, **avant chaque nouvelle opération** et **après la réservation locale mais avant l'envoi**. Une session absente, changée ou illisible empêche le replay ; une réservation encore non envoyée revient à `pending` si son propriétaire existe toujours.
- La mise en file locale mémorise la génération de confidentialité, puis l'examine dans sa transaction Dexie pour éviter la recréation d'une opération après purge de déconnexion.
- `OfflineSyncStatus.tsx` associe les états de synchronisation à leur `userId` : une résolution asynchrone de l'ancien compte n'affiche pas ses éléments sur la session suivante. Des verrous par compte remplacent le verrou global.
- `AuthProvider.tsx` attend la purge locale avant de rendre une nouvelle session accessible ; si elle échoue, l'application bloque l'accès par précaution et doit nécessiter la suppression des données du site.
- `retry-policy.ts` et `mutations.ts` ne stockent plus les erreurs arbitraires Supabase ou réseau en clair : `network_error`, `offline_mutation_replay_failed`, `invalid_offline_payload`, `conflict` sont des marqueurs explicites.
- Tests unitaires : `mutations.test.ts` (identité du compte), `retry-policy.test.ts` (absence de SQL/URL/secret fictif). Test Playwright `tests/e2e/offline-account-switch.spec.ts` : purge des brouillons et opérations au changement de session.
- **Limites à vérifier par Codex :** tests non exécutés ; une requête déjà transmise au serveur avant l'événement Auth ne peut pas être annulée à coup sûr ; synchronisation et purge inter-onglets, perte de connexion pendant une requête, erreur de suppression locale et rechargement du navigateur restent à recetter. La RLS/RPC serveur reste source de vérité.

## Lot #7 bis — réponses réseau tardives / onglets simultanés (15 octobre)

- `mutations.ts` / `replay-guard.ts` : jeton `claimToken` propre à chaque envoi, finalisation conditionnelle et atomique par `userId`, jeton, état `syncing` et génération de purge ; contrôle Auth avant et après les opérations réseau.
- `drafts.ts` : purge locale notifiée, quand disponible, par `BroadcastChannel` sans données privées ; purges reçues sans rebroadcast et sans bloquer les navigateurs ne supportant pas le canal.
- `replay-guard.test.ts` et `tests/e2e/offline-account-switch.spec.ts` : cas de requête ancienne, reprise, changement de compte et deuxième onglet **écrits non exécutés**.
- Passation prioritaire Codex : `docs/development/OFFLINE-RACE-HANDOFF.md`, notamment idempotence serveur, requêtes déjà parties, erreurs IndexedDB et variantes multi-onglets. #7 reste ouverte.

## Lot #8 — export personnel et retrait d'étude (15 octobre 2026)

- `data-export/validate.ts` et `DataSettingsPage.tsx` : refus d'un export serveur vide, mal formé ou appartenant à un autre compte ; vérification de session avant et après RPC, téléchargement différant la révocation de l'URL Blob.
- `data-export/local.ts` : téléchargement distinct des brouillons/mutations du compte connecté conservés dans IndexedDB, avec en-tête `server_sync: not_confirmed` et exclusion des jetons de claim/erreurs techniques brutes.
- `StudyPage.tsx` : rechargement récupérable et affichage immédiat d'un retrait **confirmé par serveur** malgré un échec de rafraîchissement ultérieur.
- `data-export/validate.test.ts`, `data-export/local.test.ts`, `tests/e2e/data-export.spec.ts` et `tests/e2e/study-participant.spec.ts` : tests **écrits non exécutés**.
- Détails et critères de reprise : `docs/development/DATA-EXPORT-AND-STUDY-HANDOFF.md`.
- **À arbitrer :** suppression irréversible du compte, statut des données de recherche exportées, conservation/audit ; aucun de ces choix n'a été codé sans validation. #8 reste ouverte.

## Lot #12 — protection anti-abus du Cercle sans quotas arbitraires (15 octobre)

- Migration `0098_friend_invite_input_hardening.sql` : expiration NULL rejetée et tokens d'invitation contrôlés avant hachage, avec maintien des verrouillages et règles de confidentialité.
- `CirclePage.tsx` : verrou immédiat des actions sociales, validation client des codes, suppression des replays involontaires lors d'un double clic, pas de faux succès si la réponse d'invitation est incertaine.
- Tests `supabase/tests/0099_friend_invite_input_hardening.test.sql`, `lib/friend-invite.test.ts` et `tests/e2e/circle-invite-safety.spec.ts` **écrits, non exécutés**.
- Passation : `docs/development/CIRCLE-ANTI-ABUSE-HANDOFF.md`.
- **Décisions ouvertes :** plafonds/cooldowns éventuels sur invitations, amitiés, encouragements et soutien ; les définir avec le produit avant toute règle serveur. #12 reste ouverte.

## Lot #12/#17 — liens d'invitation privés à travers Auth et onboarding (15 octobre)

- `auth/redirect.ts`, `RequireAuth.tsx`, `SignInPage.tsx`, `SignUpPage.tsx` et les gardes/onboarding : les liens `/cercle#invite=<token>` valides ne sont plus perdus pendant la connexion et la configuration initiale.
- `CirclePage.tsx` : récupère le code dans le formulaire, supprime le fragment de l'URL visible, laisse l'acceptation **volontaire** et n'enregistre pas le code dans les journaux ou le stockage applicatif.
- `auth/redirect.test.ts` et `tests/e2e/circle-invite-entry.spec.ts` : tests unitaires et E2E **écrits non exécutés** ; comptes synthétiques et mutation d'onboarding simulée dans l'E2E.
- Limitations explicites : confirmation d'email ouverte dans un autre onglet, reprise du lien à effectuer si le contexte de navigation est perdu ; pas de quota social ajouté.
- Passation : `docs/development/PRIVATE-INVITE-AUTH-HANDOFF.md`. Issues #12 et #17 ouvertes avant Codex/Claude.

## Lot #7 — prévention de perte hors ligne (15 octobre)

- `offline/queue-risk.ts` et `offline/local-data-risk.ts` : résumé des saisies non synchronisées, conflits et échéances proches (alerte 24 heures), limité au compte actif.
- `ProfilePage.tsx` : avertissement avant déconnexion avec possibilité d'annuler et d'exporter les brouillons ; `OfflineSyncStatus.tsx` : alerte d'expiration, actualisation après ajout/retour dans l'onglet et confirmation avant suppression irréversible.
- `DataSettingsPage.tsx` : compteurs locaux avant export. Tests : `queue-risk.test.ts` et `tests/e2e/offline-data-safety.spec.ts` **écrits, non exécutés**.
- Passation détaillée : `docs/development/LOCAL-DATA-LOSS-GUARDS.md`. **Arbitrage toujours ouvert :** politique d'une opération non synchronisée après sept jours ; les alertes ne changent pas la conservation, et l'export reste manuel.

## Lot #7/#17 — reprise des séances planifiées (15 octobre 2026)

- `offline/planned-form-draft.ts` : schéma de brouillon partiel, clé utilisateur, précision date/heure, date seule ou semaine souple, identifiant de requête stable.
- `WeekPage.tsx` : champs contrôlés, reprise après rechargement, sauvegarde différée et immédiate, suppression manuelle confirmée, nettoyage après enregistrement serveur ou insertion locale, contrôle de l'activité toujours autorisée.
- `SpontaneousSessionPage.tsx` : confirmation avant suppression du brouillon et renforcement des écritures différées par version.
- `drafts.ts` : suppression de brouillon atomique avec vérification de propriétaire au sein d'une transaction.
- Tests `offline/planned-form-draft.test.ts`, `tests/e2e/planned-draft-resume.spec.ts`, `tests/e2e/spontaneous-draft-resume.spec.ts` **écrits, non exécutés**.
- Passation `docs/development/PLANNED-DRAFT-HANDOFF.md`. Conservation existante de sept jours inchangée ; les races multi-onglets et coupures brutales restent à tester par Codex.

## Lot #7/#17 — reprise des bilans hebdomadaires (15 octobre 2026)

- `offline/weekly-review-form-draft.ts` : brouillons locaux indépendants par compte/semaine, texte et choix personnels, `clientRequestId` et version serveur attendue.
- `WeeklyReviewsPage.tsx` : sauvegarde différée et immédiate, restauration sur retour/rechargement/changement de semaine, prévention de l'écrasement par une réponse réseau tardive, avertissement de version différente sur le serveur et suppression locale confirmée.
- Tests `offline/weekly-review-form-draft.test.ts` et `tests/e2e/weekly-review-draft-resume.spec.ts` **écrits non exécutés**.
- Passation `docs/development/WEEKLY-REVIEW-DRAFT-HANDOFF.md`. Les conflits serveur, races multi-onglets, conservation existante et limites IndexedDB requièrent encore la revue Codex.

## Lot #7/#17 — reprise des résultats et prévention des doublons (15 octobre 2026)

- `offline/session-result-form-draft.ts` et `SessionPage.tsx` : sauvegarde locale du résultat complet, y compris adaptations, raisons et mesures ; restauration par compte/séance et maintien de l'horodatage serveur d'origine pour les conflits.
- Validation `recordSessionResultSchema` avant RPC ; suppression locale confirmée ; nettoyage de la copie provisoire après acceptation serveur/file hors ligne.
- `offline/session-result-queue.ts` : blocage d'un deuxième résultat si une mutation existe déjà sur l'appareil après un rechargement, y compris conflit/échec ; actualisation sans nouvel RPC.
- Confirmation serveur + échec de relecture du détail : pas de nouveau bouton d'enregistrement ; seul un rechargement de lecture est proposé.
- Tests `offline/session-result-form-draft.test.ts`, `offline/session-result-queue.test.ts`, `tests/e2e/session-result-draft-resume.spec.ts`, `tests/e2e/session-result-confirmation.spec.ts` **écrits non exécutés**.
- Passation `docs/development/SESSION-RESULT-DRAFT-HANDOFF.md`. Revue Codex exigée pour TypeScript, RPC/RLS, horodatages, IndexedDB et replay ; `main` inchangée.

## Lot #7/#17/#20 — modification et report de séance récupérables (15 octobre)

- `offline/session-edit-draft.ts` : schéma Zod du brouillon de modification par compte/séance, planification et raisons, avec version serveur de départ `expectedUpdatedAt`.
- `SessionEditPage.tsx` : sauvegarde locale différée/immédiate, reprise après rechargement, effacement manuel confirmé précédé d'une relecture de la version serveur actuelle, prévention des écritures obsolètes et du remplacement silencieux de champs.
- Réponse RPC d'édition : vérifier l'identifiant de la séance renvoyée. Réponse de suppression : vérifier le UUID renvoyé. Échec ou réponse incertaine : **aucun replay automatique** d'un RPC qui ne possède pas de clé d'idempotence.
- Tests `offline/session-edit-draft.test.ts` et `tests/e2e/session-edit-draft-resume.spec.ts` **écrits et non exécutés** ; l'E2E simule les RPC de modification/suppression et une version concurrente.
- `HelpPage.tsx` documente les risques ; passation `docs/development/SESSION-EDIT-DRAFT-HANDOFF.md`.
- Code poussé sur `dev` ; `main` et DA inchangées. Vérifications Codex TypeScript/Vitest/Playwright/RLS/concurrence encore requises.

## Lot #7/#8/#17/#20 — conflits de brouillons entre onglets et transitions de compte (15 octobre)

- `offline/drafts.ts` et `offline/draft-concurrency.ts` : version opaque par brouillon et comparaison/écriture/suppression atomiques dans Dexie, sans migration ; lecture invalide après une purge de confidentialité.
- Formulaires concernés : `SessionEditPage.tsx`, `SessionPage.tsx`, `WeekPage.tsx`, `SpontaneousSessionPage.tsx` et `WeeklyReviewsPage.tsx` (jetons par semaine). L'ancien onglet ne peut plus effacer/écraser le brouillon plus récent et doit recharger volontairement la copie locale.
- Vérification de révision avant envoi des modifications et suppressions serveur, et avant sauvegarde d'une nouvelle séance, d'une activité spontanée ou d'un bilan dans la file.
- Tests `offline/draft-concurrency.test.ts` et `tests/e2e/draft-multitab-safety.spec.ts` écrits pour Codex, **non exécutés** ; l'E2E utilise des fixtures de séance/activité synthétiques.
- Limites documentées dans `docs/development/MULTITAB-DRAFT-CONSISTENCY-HANDOFF.md` : prévention des pertes de brouillon **pas** collaboration temps réel, race résiduelle entre préflight local et RPC, serveur responsable de `expectedUpdatedAt`/idempotence.
- Aucune politique de stockage plus longue, aucune fusion `main`, ni déploiement.

## Lot #7/#17/#20 — idempotence et révision des bilans hors ligne (15 octobre 2026)

- `mutations.ts` distingue un bilan **créé hors ligne et jamais envoyé** d'un bilan **possiblement reçu par le serveur**. Les champs `dispatchAttempted` et `uncertainServerOutcome` sont enregistrés sur les opérations locales ; une ancienne entrée sans ces indicateurs est considérée incertaine et ne peut pas être remplacée silencieusement.
- `claimPendingMutation()` inscrit `dispatchAttempted: true` avec le claim Dexie ; la reprise après crash ne rend jamais une tentative ancienne à nouveau librement modifiable.
- `network-fallback.ts` conserve le même payload et `clientRequestId` d'une réponse réseau perdue et verrouille cette tentative.
- `weekly-review-queue.ts` / `WeeklyReviewsPage.tsx` repèrent les bilans déjà dans la file **par compte et semaine**, même après un rechargement, et bloquent les doublons. Une unique entrée explicitement jamais envoyée peut être corrigée **dans la même ligne locale**, jamais par un nouvel RPC direct.
- Tests unitaires `mutations.test.ts` et `weekly-review-queue.test.ts` enrichis ; E2E `weekly-queued-reload.spec.ts` et `weekly-never-sent-revision.spec.ts` écrits, **non exécutés**. La confirmation du contrat serveur reste à Codex.
- Passation : `docs/development/WEEKLY-REVIEW-QUEUE-IDEMPOTENCY-HANDOFF.md`. `main` inchangée, aucune GitHub Action.

## Lot #7/#20 — confirmation effective des réponses RPC lors du replay hors ligne (15 octobre)

- `offline/replay-confirmation.ts` : refuse de considérer une réponse HTTP 200 comme succès métier sans ligne composite UUID et champs conformes à la requête d'origine (clé client, séance, semaine et statut).
- `offline/mutations.ts` : une réponse vide, incomplète ou incohérente **ne supprime plus** l'opération locale. Marqueur terminal stable `rpc_unconfirmed`, aucun retry automatique dangereux.
- `offline/error-codes.ts` et `OfflineSyncStatus.tsx` : diagnostic sans payload/secret et message d'aide à vérifier l'opération distante avant toute suppression locale.
- Vitest `offline/replay-confirmation.test.ts` ; E2E `tests/e2e/offline-replay-unconfirmed.spec.ts` simulant HTTP 200/null et conservation de la mutation. Tests écrits, **non exécutés**.
- Handoff `docs/development/OFFLINE-RPC-CONFIRMATION-HANDOFF.md` : vérifier les formats PostgREST des 4 RPC réellement déployés, absence de double replay, RLS et état expirant à 7 jours.
- `main` non modifiée, pas de déploiement ni GitHub Actions.

## Lot #7/#8/#20 — recherche de preuve serveur sans renvoyer une requête incertaine (15 octobre)

- `offline/verify-unconfirmed.ts` : vérification strictement en **lecture seule** des opérations `rpc_unconfirmed`, par compte authentifié et identifiant de requête ; refus de la réponse si le compte, la génération de purge ou la mutation locale ont changé pendant la lecture.
- `OfflineSyncStatus.tsx` : bouton « Vérifier cet enregistrement sur le serveur », messages distinguant preuve positive et absence de preuve, sans suppression automatique ni second RPC métier.
- Contrôles positifs `user_id`, UUID de requête, origine planifiée/spontanée, statut de résultat, ou semaine de bilan. Le tout reste dépendant de la RLS Supabase en vigueur.
- Tests `offline/verify-unconfirmed.test.ts` et `tests/e2e/offline-server-reconciliation.spec.ts` **écrits non exécutés**. Passation : `docs/development/OFFLINE-SERVER-RECONCILIATION-HANDOFF.md`.
- `main` inchangée ; aucun test, CI ou déploiement lancé.

## Lot #7/#8/#20 — replay confirmé et file synchronisée entre onglets (15 octobre 2026)

- `offline/replay-confirmation.ts` : contrôle maintenant l'identité du compte `user_id` dans le runner et `result_client_request_id` pour les résultats ; exige aussi `origin = planned` pour la création planifiée.
- `offline/queue-events.ts` : notification BroadcastChannel **sans payload**, même onglet + autres onglets ; aucun identifiant de compte ou donnée privée n'est transmis.
- `offline/mutations.ts` : signalisation des changements après transaction Dexie pour claim, échec/succès, reprise d'un ancien claim, retry et retrait local.
- `offline/verify-unconfirmed.ts` / `OfflineSyncStatus.tsx` : refuse les vérifications devenues obsolètes après retry, suppression, recréation ou changement de compte ; ignore les réponses UI arrivées dans le mauvais ordre.
- Tests `offline/replay-confirmation.test.ts`, `offline/verify-unconfirmed.test.ts` enrichis ; E2E `offline-queue-multitab-notifications.spec.ts` ajouté. **Tests écrits, non exécutés.**
- Passation Codex `docs/development/OFFLINE-MULTITAB-REPLAY-HARDENING-HANDOFF.md`. `main` inchangée ; pas de déploiement ni GitHub Actions.

## Lot complémentaire — lectures d'état hors ordre

- `OfflineSyncStatus.tsx` utilise une génération de requête `refreshVersionRef` : les réponses ou erreurs issues d'une lecture de file plus ancienne ne remplacent plus les données plus récentes d'un autre onglet ou d'un retour de focus.
- Cette garantie côté présentation s'ajoute au contrôle transactionnel `actionRevision` lors des boutons « Réessayer » / « Retirer » ; elle ne constitue pas une validation des tests.
- Tests ciblés et non-régressions du dossier `docs/development/OFFLINE-QUEUE-STALE-ACTION-HANDOFF.md` à exécuter et corriger par Codex.

## Lot #7/#8/#20 — commandes de file hors ligne protégées contre les anciens onglets (15 octobre)

- `offline/queue-action-guard.ts` et `drafts.ts` : comparaison du compte et de l'opération sur un instantané (type, état, dates, tentatives, erreur, jeton opaque facultatif `actionRevision`), sans donnée privée dans les signaux.
- `mutations.ts` : rafraîchit le jeton sur chaque transition importante ; `retryFailedMutation` et `discardOfflineMutation` rejettent atomiquement une version qui a changé depuis l'affichage de l'action.
- `OfflineSyncStatus.tsx` : garde-fou appliqué aux boutons « Réessayer » et « Retirer la saisie locale » ; message de version obsolète et action de rechargement sans répéter l'écriture.
- Vitest `offline/queue-action-guard.test.ts` et E2E `tests/e2e/offline-queue-stale-actions.spec.ts` écrits **sans exécution** ; passer la matrice Codex sur plusieurs onglets, transition Auth et migrations Dexie.
- Handoff `docs/development/OFFLINE-QUEUE-STALE-ACTION-HANDOFF.md`. Aucune action sur `main`, aucun déploiement ni CI.

## Règles de confidentialité pour les preuves

Aucun secret, `.env`, clé, token, cookie, dump réel ou donnée réelle de participant ne doit être versé dans les issues, journaux partagés ou passations aux IA. Utiliser des identifiants synthétiques et expurger les diagnostics. Ne jamais lancer de reset sur une base non locale.

## Blocages pour le GO

L'état pré-gel n'est **pas** un GO. La gate #3, l'audit #10, la revue technique Codex, la revue UX Claude et la recette finale restent obligatoires avant promotion vers `main`.
