# MYRTE — Ma semaine : confidentialité inter-comptes et état réel des séances

**16 octobre 2026 — implémenté sur `dev`, non compilé/testé.**

La page « Ma semaine » conservait `sessions` et le formulaire entre deux changements de compte. Une réponse de `getWeekSessions` échouée laissait une liste antérieure ou une liste vide présentée comme l'absence réelle de séances. Le composant est désormais recréé (clé React) lorsque `user.id` change : brouillon, activités, messages et séances ne peuvent pas rester visuellement dans le compte suivant. Les résultats de `getWeekSessions` sont liés à l'identité et à une génération de chargement, ignorée après démontage ou changement de semaine.

Un nouvel état `sessionsVerified` n'autorise la liste ni le message « aucune séance » qu'après un RPC réussi. Une erreur réseau affiche un message et un bouton de nouvelle **lecture seule** du serveur ; elle n'efface aucune séance serveur ni n'invente une absence. Les activités gardent leur cache hors ligne séparé : le fait de ne pas pouvoir lire la semaine ne doit pas empêcher de préparer une nouvelle séance, sous réserve du contrôle local et de l'identité Auth.

**Codex :** TypeScript, lint, unitaires, Playwright; tester le changement A→B avec la semaine du compte A visible, un `get_week_sessions` retardé, échec puis retour vide puis retour avec séances, navigation semaines rapide et catalogue d'activités indisponible hors ligne. Aucun test exécuté dans cette passe. Claude gèrera la DA, `main` ne change pas.
