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

## Complément — verrou durable contre le contournement par rechargement

- `privacy-cleanup-lock.ts` écrit **uniquement** la valeur fixe `1` sous la clé `myrte:privacy-cleanup-required-v1` dans `localStorage` lorsqu'une purge échoue. Aucun compte, erreur ou contenu métier n'y est enregistré.
- `AuthProvider` lit cette sentinelle à l'initialisation et avant de rendre une nouvelle session ; elle persiste après rechargement. L'événement `storage` permet aux autres onglets de se bloquer si l'un d'eux échoue.
- Un nettoyage IndexedDB réussi ne lève pas cette sentinelle après une défaillance ; supprimer les données du site reste l'action de remise à zéro prévue.
- Tests unitaires préparés dans `offline/privacy-cleanup-lock.test.ts` ; Codex doit ajouter/valider un E2E de rechargement après purge rejetée et vérifier les cas `localStorage` indisponible.
- Limite : lorsqu'un navigateur interdit aussi le stockage de la sentinelle, le verrou tient pour la page courante, mais sa persistance après rechargement n'est pas garantie. Cette dégradation doit être couverte par la recette navigateur.

## E2E supplémentaire (préparé, non exécuté)

- `tests/e2e/offline-remote-purge-failure.spec.ts` : injection synthétique d'un rejet de transaction IndexedDB pendant la purge annoncée par un autre onglet ; vérification du blocage des routes et de sa persistance après rechargement. Codex doit revoir l'injection navigateur et les sélecteurs sur la base locale.

## Complément : verrou posé par le moteur Dexie

- Si une purge reçue d'un autre onglet échoue, `drafts.ts` persiste maintenant lui-même la sentinelle `privacy-cleanup-required` **avant** la notification des composants. Cela évite de dépendre de la présence d'un `AuthProvider` monté pour conserver le blocage après un rafraîchissement.
- L'échec demeure bloquant pour les opérations IndexedDB et la session, même lorsque le composant d'authentification a été temporairement démonté.
- Codex : vérifier l'ordre des événements `BroadcastChannel`, `storage` et `LOCAL_PRIVACY_PURGE_EVENT`, avec un cas de composant démonté/rechargé. La sentinelle ne transporte aucune donnée utilisateur.

## Distinction erreur Auth temporaire / échec réel de purge

- Après une purge IndexedDB inter-onglets **réussie**, un `auth.getSession()` rejeté ou un objet `error` suspend les routes protégées et laisse une session **non authentifiée**. Cette erreur réseau/stockage de session ne crée pas la sentinelle durable indiquant à tort un échec de suppression IndexedDB.
- La sentinelle persistante et le blocage complet restent réservés à une **purge effectivement rejetée** (ou à un verrou déjà posé). Si le compte est différent lors d'une nouvelle vérification valide, une nouvelle purge est demandée avant publication.
- Codex : simuler `getSession()` rejeté **après purge réussie**, vérifier l'absence de blocage durable et l'absence de réapparition d'anciennes routes ; distinguer de `clearAllLocalData()` rejeté, qui doit persister le verrou. Vérifier les événements de connexion concurrents.
