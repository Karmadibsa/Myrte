# Myrte — déconnexion inter-onglets et purge IndexedDB fail-closed

**15 octobre 2026.** Implémenté sur `dev` ; tests préparés, non exécutés. La base Supabase, les migrations, le design et la politique de rétention sept jours ne changent pas.

## Risque concret

Un message de purge `BroadcastChannel('myrte-local-purge-v1')` supprimait les données locales dans l'onglet destinataire en arrière-plan, mais un rejet IndexedDB était uniquement ignoré. L'application pouvait alors continuer à présenter ses routes et formulaires même si des données privées antérieures n'avaient pas été effacées. Une connexion Auth recevable ne démontre pas le succès du nettoyage local.

## Modifications

- Le destinataire émet désormais des événements locaux **sans payload** au démarrage, à la réussite et à l'échec de la purge (jamais rebroadcast). La machine `advanceRemotePrivacyPurge` compte les purges concomitantes ; une erreur reste mémorisée jusqu'à la remise à zéro du site.
- `AuthProvider` suspend les pages authentifiées dès l'arrivée d'une purge distante. Il attend **toutes** les purges reçues, puis relit la session Supabase avant d'autoriser un nouvel affichage.
- Si la suppression IndexedDB échoue ou si la session ne peut plus être vérifiée, le provider affiche le blocage existant « Impossible de sécuriser les données locales » ; un autre événement Auth ne réactive pas les pages tant que le drapeau d'échec demeure.
- La génération `privacyEpoch` et les verrous d'écriture/replay Dexie sont conservés. Aucun contenu personnel ni message d'erreur brut ne traverse les canaux.

## Scénarios Codex

1. Exécuter `apps/web/src/offline/privacy-purge-state.test.ts` : purges parallèles, échec persistant, fin excédentaire.
2. Deux onglets avec sessions synthétiques : envoyer un signal `purge` depuis l'onglet A, vérifier que B suspend ses routes pendant l'opération et ne les réactive qu'après purge + session valide.
3. Injecter un rejet IndexedDB (fermeture/permission/quota) : B doit afficher le blocage, y compris après `TOKEN_REFRESHED` ou `SIGNED_IN`.
4. Déconnecter A pendant que B sauve un brouillon puis reconnecter sous un autre compte : aucune saisie privée ne doit survivre ni s'afficher.
5. Répéter sans BroadcastChannel : la limitation cross-tab existante reste du best effort ; exiger les contrôles serveur RLS et examiner Safari/Firefox.

**Limites :** le gel de la UI est une protection de confidentialité, pas une preuve d'invalidation d'une requête déjà transmise au serveur. Les tests Browser/TypeScript/React StrictMode demeurent à exécuter avant merge ou production.
