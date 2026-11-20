# MYRTE — Résumé d'accueil limité au compte courant

**16 octobre 2026 — développement sur `dev`, tests préparés et non exécutés.**

`HomePage` ne dépendait auparavant que du déclencheur de rafraîchissement, pas de l'identité de session. Un composant conservé durant une transition de compte risquait de garder en mémoire le résumé privé de l'ancien utilisateur, même si la route Auth vérifiait à nouveau son accès.

Le chargement de `get_home_summary` dépend désormais aussi de `user.id` et conserve ce propriétaire dans le même état React que le résultat, l'erreur et le chargement. La fonction pure `currentHomeLoadState` masque immédiatement le résumé d'un compte différent, avant l'effet de chargement suivant ; les promesses dont le composant est démonté ou le compte a changé ne publient pas leur résultat.

Aucun comportement métier de recommandation, d'étude ou de tendance ne change. Le fallback « première action utile » demeure disponible si **le résumé du compte actif** est indisponible, mais ne divulgue aucun résultat ancien.

À Codex : exécuter `apps/web/src/home/load-state.test.ts` et préparer/recetter une transition de deux comptes synthétiques, avec le RPC du compte A suspendu au moment où B devient courant. Vérifier le rendu immédiat, les rechargements, et l'absence de fuite des données du compte A. Aucun test exécuté dans cette passe ; pas de changement DA ni de déploiement.
