# Myrte — brouillons de bilans hebdomadaires

**Date :** 15 octobre 2026. **Statut :** code et tests préparés sur `dev` ; **tests non exécutés**. Pas de merge `main` ni modification de DA.

## Fonctionnement

- `offline/weekly-review-form-draft.ts` définit les champs d'un bilan non envoyé : **semaine**, texte libre (2 000 caractères maximum), choix `yes/no/unsure`, `clientRequestId` et `expectedUpdatedAt` utilisé pour la concurrence optimiste.
- Chaque semaine dispose d'une clé de brouillon indépendante `weekly-review-form:<userId>:<weekStart>`. Le compte courant reste le propriétaire, via les méthodes Dexie existantes.
- `WeeklyReviewsPage.tsx` lit les brouillons à l'ouverture, après sélection d'une autre semaine et après réponse du serveur, **sans écraser les champs modifiés depuis le début d'un chargement asynchrone**.
- Une sauvegarde différée suit les modifications ; **Enregistrer le brouillon maintenant** enregistre immédiatement le formulaire. Lors du changement de semaine, un brouillon modifié de la semaine précédente est écrit dans la file locale afin d'éviter de perdre les derniers caractères.
- La sélection d'une autre semaine recharge son propre brouillon et ne remplace pas la saisie d'une autre semaine. Les écritures différées vérifient la version du brouillon **par semaine**, afin qu'une ancienne réponse ne réécrive pas des champs plus récents.
- Si un bilan a changé sur le serveur après la préparation du brouillon, les réponses locales restent visibles, avec avertissement. L'RPC de sauvegarde reçoit **l'ancien `expectedUpdatedAt`** afin de détecter un conflit, au lieu de le remplacer silencieusement par la dernière version.
- Après enregistrement serveur confirmé ou prise en charge par la file hors ligne, le brouillon provisoire de cette semaine est supprimé. Le formulaire obtient une nouvelle clé de requête pour une intention ultérieure.
- **Effacer le brouillon du bilan** exige confirmation et n'efface aucun bilan déjà enregistré par Supabase.
- Les brouillons restent locaux, sont inclus dans l'export personnel existant, nettoyés après 7 jours et purgés à la déconnexion. Aucune règle de conservation supplémentaire.

## Tests écrits pour Codex

1. `apps/web/src/offline/weekly-review-form-draft.test.ts` : schéma strict, séparation compte/semaine, préservation de l'identifiant et de la version attendue.
2. `tests/e2e/weekly-review-draft-resume.spec.ts` : deux semaines distinctes, sauvegarde locale, changement de semaine, rechargement et reprise avec le même identifiant ; refus puis confirmation de suppression.
3. Vérifier `tests/e2e/weekly-review.spec.ts` : création, mise à jour et traitement des conflits existants.
4. Vérifier un **changement de version sur le serveur après brouillon local** : la première tentative doit signaler un conflit, sans écraser la copie serveur ni effacer silencieusement la copie locale.
5. Recetter navigation très rapide entre trois semaines, clavier mobile, fermeture avant les 250 ms de temporisation, navigateur sans IndexedDB, changement de compte, deux onglets simultanés et reprise après sept jours.

**Limites :** plusieurs onglets du même compte éditant exactement le même bilan peuvent encore entrer en compétition. La file locale vérifie les versions connues, mais une recette réelle est indispensable. L'application ne prétend pas garantir une écriture après fermeture brutale ; le bouton de sauvegarde immédiate doit attendre son accusé local.

**Passation :** Codex vérifie compilation, types, E2E, logique Dexie et concurrence ; Claude peut ensuite revoir l'ergonomie et les textes sans introduire de mise à jour forcée des versions serveur ni de pression sur la pratique sportive.
