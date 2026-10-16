# Myrte — secours des envois incertains et catalogue hors ligne

**Date :** 15 octobre 2026. **Issues :** #7, #17, #20. **Statut :** développement sur `dev`, tests écrits mais **non exécutés**. Aucune décision de rétention nouvelle.

## Pourquoi ce lot

Un navigateur peut encore être considéré comme connecté alors que la requête POST vers Supabase échoue. La réponse perdue ne prouve **ni** que le serveur a traité l'opération **ni** qu'il ne l'a pas traitée.

Avant cette passe, les écrans affichaient une erreur sans possibilité explicite de conserver la **même** tentative : un deuxième clic risquait de créer une nouvelle clé d'idempotence. Un chargement des pages directement hors ligne échouait aussi à obtenir la liste des activités si elle n'était pas déjà présente en mémoire.

## Secours local des requêtes non confirmées

- `offline/network-fallback.ts` : détecte uniquement les échecs de transport incertains (pas les erreurs de validation, permissions ou conflits). La décision de conserver une tentative est **explicite**. Une nouvelle vérification de session Supabase exige le même compte avant `queueOfflineMutation`.
- `WeekPage.tsx`, `SpontaneousSessionPage.tsx`, `SessionPage.tsx`, `WeeklyReviewsPage.tsx` : le bouton **Conserver cette tentative sur cet appareil** propose une sauvegarde locale après une réponse réseau incertaine. L'objet conservé est l'entrée qui a **réellement été transmise**, avec son `clientRequestId` d'origine. La file ne crée pas de nouveau RPC à cette étape.
- Les boutons de nouvel envoi sont bloqués tant que cette tentative doit être résolue ; modifier volontairement les champs permet de démarrer une autre tentative. Le résultat de séance réutilise désormais la même clé d'idempotence tant que le formulaire n'est pas réinitialisé, puis la renouvelle au changement de séance ou après réussite.
- **Mise à jour du 16/10 :** `OfflineSyncStatus` se contente de rafraîchir son affichage après sauvegarde d'une **réponse réseau incertaine**. Ces copies sont désormais conservées en `failed/rpc_unconfirmed` pour vérification serveur en lecture seule, **sans second RPC automatique**, y compris après reconnexion, redémarrage et synchronisation manuelle. En revanche, une opération réellement créée entièrement hors ligne reste `pending` et est synchronisée au prochain retour en ligne. Voir `OFFLINE-UNCERTAIN-RESCUE-HANDOFF.md`.
- `lib/rpc-confirmation.ts` impose la présence d'une **unique ligne** avec identifiant UUID valide avant d'annoncer un succès. Une réponse HTTP 200 mais vide, multiple ou mal formée laisse la tentative initiale disponible pour un secours local. Pour un résultat de séance, l'identifiant retourné doit correspondre à la séance consultée.
- Une requête déjà validée par Supabase avant la coupure **n'est pas annulée** par la copie locale. Il faut donc confirmer côté serveur le comportement idempotent de chaque RPC (planification, activité spontanée, résultat et bilan), notamment en cas de réponse perdue et reprise tardive.

## Catalogue des activités utilisable hors ligne

- `offline/activity-catalog.ts` réutilise le magasin Dexie `drafts`, avec clé `activity-catalog:<userId>` et type `activity_catalog`.
- Seuls `id` UUID et `label` (200 caractères max) issus d'un catalogue Supabase **effectivement reçu** sont conservés, sous validation Zod. Il n'y a aucun catalogue inventé ni téléchargement silencieux d'autres données de profil.
- `WeekPage.tsx` et `SpontaneousSessionPage.tsx` peuvent restaurer cette liste si Supabase ne répond plus, y compris après actualisation du formulaire. Sans cache préexistant, le formulaire explique qu'une consultation en ligne est d'abord nécessaire.
- Le nettoyage local existant à **7 jours** et la purge de déconnexion s'appliquent à ce cache. Une activité supprimée ou masquée entre-temps peut rester proposée tant qu'elle est locale ; la base vérifie son accès lors du replay.
- Le cache n'est **pas** compté comme brouillon personnel à protéger dans l'alerte de déconnexion, et son contenu dérivé n'est pas inclus dans le fichier d'export des saisies personnelles (`local-data-risk.ts`, `data-export/local.ts`).

## Reprise d'un formulaire spontané avant envoi

- `offline/spontaneous-form-draft.ts` : contrat Zod du formulaire partiel, clé `spontaneous-form:<userId>`, conservation du `clientRequestId` initial.
- `SpontaneousSessionPage.tsx` : champs contrôlés, restauration du brouillon au rechargement, sauvegarde différée et bouton **Enregistrer le brouillon maintenant**. Les écritures sont ordonnées ; les sauvegardes tardives sont empêchées après prise en charge de la saisie ou changement de compte.
- Après réponse serveur confirmée, ou après insertion réussie dans la file locale, le brouillon provisoire est supprimé. En cas d'échec d'envoi, les champs demeurent disponibles ; une réponse réseau incertaine offre toujours la sauvegarde locale volontaire de la tentative.
- Le brouillon reste strictement local, suit le nettoyage **7 jours** et la purge de déconnexion. Il est compté dans le risque de perte de saisies et inclus dans l'export local personnel.
- **Tests :** `offline/spontaneous-form-draft.test.ts` et `tests/e2e/spontaneous-draft-resume.spec.ts` (sauvegarde immédiate, rechargement, champs et identifiant restaurés, effacement après mise en file). Écrits mais non exécutés.

## Tests écrits pour Codex

- `offline/network-fallback.test.ts` : accepter seulement les erreurs de transport, refuser les conflits/permissions.
- `lib/rpc-confirmation.test.ts` : réponse RPC valide, vide, multiple ou mal formée.
- `offline/activity-catalog.test.ts` : clés cloisonnées, catalogues invalides et suppression des colonnes privées.
- `data-export/local.test.ts` : aucune donnée de cache technique dans l'export personnel.
- `tests/e2e/offline-result-rescue.spec.ts` : réponse de résultat perdue, UUID réutilisé, double envoi bloqué et fixture SQL non modifiée.
- `tests/e2e/offline-network-rescue.spec.ts` : réponse RPC interrompue pour séance planifiée, activité spontanée et bilan, enregistrement du même `clientRequestId` dans IndexedDB, une seule tentative HTTP avant la reconnexion.
- `tests/e2e/offline-catalog.spec.ts` : première consultation en ligne, panne de la récupération Supabase au rechargement, choix d'activité depuis le cache et sauvegarde hors ligne.
- `tests/e2e/offline.spec.ts`, `tests/e2e/session-results.spec.ts`, `tests/e2e/weekly-review.spec.ts` et tests de changement de compte : non-régressions essentielles.

## Points à vérifier

1. Compilation TypeScript, ESLint, format et Vitest ; corriger les cas React StrictMode, remount, navigation et rendu offline.
2. Replay à réponses perdues : confirmer l'idempotence de chaque RPC réellement déployé et la non-divulgation RLS.
3. Champs édités après un échec : ne jamais envoyer involontairement un payload différent avec la même clé que celui déjà accepté.
4. Changements de compte avant le clic de sauvegarde, logout durant l'écriture, interactions entre plusieurs onglets.
5. Choix d'activités supprimées depuis le serveur : conflit visible, jamais de substitution silencieuse.
6. Relecture d'une saisie locale au-delà de 7 jours : la **politique de conservation n'a pas été modifiée** ; l'expiration peut entraîner une perte, tel que documenté dans `LOCAL-DATA-LOSS-GUARDS.md`.
7. Onboarding obligatoire et premier catalogue : tester les cas PWA après fermeture, pas seulement coupure de connexion avec la page encore ouverte.

**Non fait :** tests exécutés, merge `main`, déploiement, arbitrage RGPD/rétention. Revue Codex avant Claude ; Claude pourra modifier les messages et la présentation sans effacer les protections métier.

## Révision du contrat de reprise (16 octobre 2026)

Cette passation décrivait initialement les sauvegardes après réponses réseau perdues comme des opérations `pending` à réémettre. Cette règle est **remplacée** par `OFFLINE-UNCERTAIN-RESCUE-HANDOFF.md` : une tentative déjà soumise au serveur demande une vérification en lecture seule, et ne redémarre pas automatiquement. Les tests E2E associés attendent désormais `failed/rpc_unconfirmed`. Le délai de conservation de sept jours, l'export et les opérations purement hors ligne ne changent pas.
