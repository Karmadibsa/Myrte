# Myrte — empêcher un ancien onglet d'effacer une opération hors ligne récente

**15 octobre 2026.** Implémentation sur `dev`, tests écrits **non exécutés**. `main` inchangée, aucune CI, aucun déploiement, aucune DA.

## Problème métier

La file hors ligne est partagée entre les onglets de Myrte. Une fenêtre ancienne pouvait conserver à l'écran un bouton **Retirer la saisie locale** ou **Réessayer** alors que la même entrée IndexedDB avait changé dans un autre onglet.

La confirmation utilisateur seule ne protège pas contre ce scénario : le bouton doit désigner **la version exacte qui était visible** et jamais supprimer ou relancer une version postérieure.

## Développement

- `offline/queue-action-guard.ts` introduit un `QueueActionSnapshot` comprenant : nature, état, date de création et de mise à jour, compteur de tentative, code d'erreur et jeton opaque `actionRevision`. Le contrôle `isCurrentQueueAction` compare ces champs **et** l'identifiant du compte + de l'opération.
- `offline/drafts.ts` ajoute `actionRevision?: string` au type de mutation. Le champ est facultatif pour rester compatible avec les anciennes entrées IndexedDB ; **aucune migration Dexie**.
- `offline/mutations.ts` rafraîchit ce jeton avec un UUID aléatoire lorsque l'opération est créée, modifiée (bilan local), déclarée incertaine, migrée, claimée, finalisée, remise en attente après crash ou réactivée pour un retry.
- `retryFailedMutation` et `discardOfflineMutation` acceptent un instantané attendu optionnel et comparent sa version **dans la même transaction Dexie** que l'action. Si la version a changé, elles renvoient `false` sans toucher à la ligne.
- `OfflineSyncStatus.tsx` utilise une génération croissante lors des rafraîchissements de file : une ancienne lecture terminée après une plus récente est ignorée, y compris pour ses erreurs. Les boutons ne se basent donc pas sur un état qui aurait été réaffiché hors ordre.
- `OfflineSyncStatus.tsx` transmet l'instantané du bouton affiché. En cas de collision, il **ne relance pas** la synchronisation et signale qu'une autre fenêtre a modifié l'entrée. La personne peut actualiser le suivi et choisir à nouveau en connaissance de cause.
- La diffusion inter-onglets reste un simple signal `changed` sans contenu privé.

## Couverture écrite pour Codex

- `apps/web/src/offline/queue-action-guard.test.ts` : même version acceptée ; autre compte, autre statut, date, compteur, code erreur, type ou jeton rejetés ; ancienne entrée sans jeton tolérée uniquement tant qu'elle n'a pas changé.
- `tests/e2e/offline-queue-stale-actions.spec.ts` : entrée synthétique en conflit, affichage du bouton, modification artificielle de la même ligne dans un autre onglet, puis tentative de retrait depuis l'ancien écran ; le nouveau `actionRevision` doit rester présent et un avertissement doit apparaître.
- Revoir `tests/e2e/offline-data-safety.spec.ts`, `offline-queue-multitab-notifications.spec.ts` et `offline-account-switch.spec.ts`.
- Vérifier manuellement et en E2E qu'un **retry** après réponse tardive est également refusé, que deux confirmations quasi simultanées n'agissent qu'une fois et qu'une purge Auth rend les anciennes actions inopérantes.
- Auditer Typescript/Vitest/Playwright, types facultatifs `actionRevision`, migrations et restauration d'une ancienne base `myrte-local`.

## Limites / invariants

- L'action est conditionnelle **à la version locale exacte** ; cette sécurité n'annule jamais une écriture déjà éventuellement reçue par Supabase.
- Le jeton ne contient pas de donnée personnelle, de note ni de secret et **n'est pas une preuve d'authentification**. Les contrôles de session et de RLS serveur restent requis.
- Les anciennes lignes sans jeton disposent du garde-fou sur dates/statuts/compteur. Une mise à jour ultérieure leur attribue un jeton aléatoire, éliminant la dépendance aux collisions d'horodatage.
- La politique de rétention locale (sept jours), les décisions RGPD encore ouvertes et la séquence Codex puis Claude restent inchangées.

**À faire par Codex :** exécuter les tests, corriger leurs éventuels sélecteurs, vérifier les dépendances/types et les transactions Dexie, puis rapporter le verdict avant tout gel fonctionnel. Claude pourra ensuite simplifier les libellés en conservant cette protection.
