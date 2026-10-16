# MYRTE — sécurité des tendances et de leurs preuves

**16 octobre 2026 : implémentation sur `dev`, non exécutée.**

Les tendances et leurs preuves sont des données personnelles : les éléments d'activité, les raisons et les dates ne doivent jamais survivre visuellement au passage d'un compte à un autre. L'ancien `TrendsPage` conservait son tableau `trends` et `evidenceByTrend` sans propriétaire explicite, et pouvait republier les réponses de RPC tardives. De plus, une panne de `getTrends` affichait « aucune tendance » et un échec de récupération des preuves pouvait être interprété comme « aucune preuve ».

La page conserve maintenant ensemble le propriétaire `userId`, les tendances, le cache de preuves, les états de chargement/erreur et l'ouverture du détail. Le helper `visibleAccountState` masque le résultat lors du rendu même avant le prochain `useEffect`. Le compteur de cycle de vie invalide les requêtes du compte précédent, et le séquenceur de chargement ignore les listes arrivées dans le désordre. Une évaluation ou un avis rafraîchit les tendances et invalide le cache de preuves. Les erreurs de liste et de preuve ont des boutons de reprise distincts. Aucune tendance ni preuve n'est inventée en cas de panne.

**Limites :** un RPC métier déjà transmis à Supabase ne peut être annulé de manière garantie côté UI. Le backend reste responsable des droits et de la validation. Les changements sur `dev` n'étendent pas le calcul métier des tendances, les règles de seuil, les RPC, ni la DA.

**Codex :** compiler/linter et exécuter tests Vitest + E2E Playwright. Examiner TypeScript et le type de résultat commun des RPC. Vérifier les séquences de changement de compte, plusieurs appels `getTrends` concurrents, un retour tardif de `getTrendEvidenceDetails` après déconnexion, les refus RLS et les retours réseau vides. Préparer les assertions sans exposer de vrais textes personnels dans les logs. Tests écrits, non exécutés dans cette passe.
