# MYRTE — Ma semaine : confidentialité inter-comptes et état réel des séances

**16 octobre 2026 — implémenté sur `dev`, non compilé/testé.**

La page « Ma semaine » conservait `sessions` et le formulaire entre deux changements de compte. Une réponse de `getWeekSessions` échouée laissait une liste antérieure ou une liste vide présentée comme l'absence réelle de séances. Le composant est désormais recréé (clé React) lorsque `user.id` change : brouillon, activités, messages et séances ne peuvent pas rester visuellement dans le compte suivant. Les résultats de `getWeekSessions` sont liés à l'identité et à une génération de chargement, ignorée après démontage ou changement de semaine.

Un nouvel état `sessionsVerified` n'autorise la liste ni le message « aucune séance » qu'après un RPC réussi. Une erreur réseau affiche un message et un bouton de nouvelle **lecture seule** du serveur ; elle n'efface aucune séance serveur ni n'invente une absence. Les activités gardent leur cache hors ligne séparé : le fait de ne pas pouvoir lire la semaine ne doit pas empêcher de préparer une nouvelle séance, sous réserve du contrôle local et de l'identité Auth.

**Codex :** TypeScript, lint, unitaires, Playwright; tester le changement A→B avec la semaine du compte A visible, un `get_week_sessions` retardé, échec puis retour vide puis retour avec séances, navigation semaines rapide et catalogue d'activités indisponible hors ligne. Aucun test exécuté dans cette passe. Claude gèrera la DA, `main` ne change pas.

## Création : tentative d'envoi durable et identité

Le brouillon hebdomadaire accepte `potentiallySent?: boolean`. Avant un RPC de création connecté, le formulaire sauvegarde la version **courante** puis inscrit atomiquement (file Dexie séquentielle) le statut d'envoi potentiellement effectué. Si la réponse réseau disparaît, le rechargement rétablit `fallbackInput` avec l'UUID d'origine et interdit un second `create_planned_session` automatique. Le statut reste *local* et n'entre pas dans le payload RPC. Une erreur définitive explicitement retournée par Supabase peut libérer le statut uniquement après acquittement IndexedDB réussi. La file locale et les RPC sont gardés par l'identité Auth et un verrou synchrone anti-double-clic.

Attention : le mode hors ligne continue à utiliser la file de création idempotente existante et ne marque pas un RPC inexistant comme expédié. Codex doit vérifier les séquences réseau, deux onglets et les refus de stockage, puis ajouter une voie de vérification serveur en lecture seule à la place de toute réémission aveugle. Tests préparés mais non exécutés.
