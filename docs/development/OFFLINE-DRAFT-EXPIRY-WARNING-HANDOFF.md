# MYRTE — avertir avant l'expiration des brouillons personnels

**16 octobre 2026 — `dev` — code et tests écrits, non exécutés.** Aucun changement de la politique de conservation (7 jours), de SQL ou de design.

## Risque

Le panneau de synchronisation signalait uniquement les **mutations** en attente, échouées ou conflictuelles arrivant à expiration. Les brouillons personnels sont eux aussi supprimés après sept jours d'inactivité par `clearExpiredLocalData()`, sans avertissement quand leur délai approchait. Une personne pouvait perdre un brouillon jamais envoyé au serveur sans comprendre que cette échéance s'appliquait aussi aux formulaires.

## Implémentation

- `countExpiringPersonalDrafts` compte les brouillons du compte actif dont `updatedAt + 7 jours` est dans les prochaines 24 heures. Il exclut le cache technique `activity_catalog`, les données d'un autre compte et les dates illisibles.
- `getLocalQueueSnapshot` lit désormais brouillons + mutations dans **une même transaction Dexie** après nettoyage de rétention, et renvoie `expiringDraftCount` sans texte libre, identifiant de brouillon ni payload.
- `OfflineSyncStatus` affiche une alerte indépendante avec un lien vers l'export local des saisies, même lorsqu'aucune mutation réseau n'attend de synchronisation. Aucune sauvegarde, prolongation de rétention, ou téléversement automatique n'est déclenché.
- Les autres avertissements (mutations échouées, expiry, erreurs locales/réseau) sont inchangés. L'alerte est mise à jour au retour du focus et lors des notifications de données locales.

## Tests à confier à Codex

1. `apps/web/src/offline/local-queue-snapshot.test.ts` : 24 h, projet/personne propriétaire, exclusion du cache et dates invalides, absence de contenu sensible, expiration passée.
2. Vérifier qu'un brouillon modifié récemment n'est plus affiché comme imminent après rafraîchissement, dans un seul onglet et entre deux onglets.
3. Playwright : insérer un brouillon synthétique à `J-6`, déclencher le rafraîchissement, confirmer l'alerte et le lien de sauvegarde ; aucun appel d'écriture Supabase.
4. Conserver `clearExpiredLocalData` et l'export existants ; auditer la cohérence exacte des conditions `updatedAt < J-7` et de l'avertissement.
5. L'absence d'onglet ouvert dans les dernières 24 heures peut toujours empêcher l'affichage de l'alerte : ne prétendre ni notification garantie, ni récupération après effacement.

**Séquence :** Codex teste/fixe, puis Claude adapte la présentation en justifiant tout changement de règle.

## Actualisation après modification locale

- La constante des sept jours est désormais partagée entre le nettoyage dans `drafts.ts` et le calcul de l'échéance dans `local-data-risk.ts` : pas de divergence possible entre politique et avertissement.
- Après validation d'une transaction Dexie, les sauvegardes/suppressions de brouillons personnels, et le nettoyage effectif des éléments expirés, émettent un signal fixe `changed` déjà utilisé par le panneau hors ligne. Les payloads, notes, IDs de compte et identifiants des brouillons ne sont **jamais** diffusés. Le cache technique `activity_catalog` ne déclenche pas de signal de sauvegarde.
- Un brouillon prolongé par une nouvelle saisie n'est donc plus affiché comme expirant dès que sa sauvegarde est réellement terminée ; les autres onglets rechargent leur propre résumé depuis IndexedDB.
- Codex : contrôler l'absence de boucle infinie lorsqu'un nettoyage supprime un élément et déclenche un nouveau `refresh`; vérifier le volume de signaux lors des sauvegardes différées ; simuler édition puis expiration, avec deux onglets.

## E2E navigateur préparé

- `tests/e2e/offline-draft-expiry-warning.spec.ts` insère **uniquement** un brouillon synthétique, daté de six jours et une heure ; l'alerte « brouillon personnel » et le lien export doivent apparaître.
- La fixture réécrit ensuite ce même brouillon avec un `updatedAt` courant : l'alerte doit disparaître après événement local, sans RPC métier. La fixture est retirée dans `finally`.
- Codex devra exécuter ce scénario sur la base locale, confirmer les sélecteurs, vérifier la déconnexion et la propagation BroadcastChannel sur un second onglet.
