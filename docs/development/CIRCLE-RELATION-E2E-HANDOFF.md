# MYRTE — Recette du Cercle et des permissions par relation

**16 octobre 2026 — tests Playwright préparés sur `dev`, non exécutés.**

`circle-partial-read-recovery.spec.ts` intercepte les neuf sources de la vue Cercle (la table de réactions et huit RPC) avec un ami synthétique. Lorsque la lecture des activités échoue, ni l'ami fictif ni une phrase « aucun ami » ne doivent apparaître : seul le message d'indisponibilité et son action de reprise sont affichés. Après un rafraîchissement où tous les RPC réussissent, l'ami devient visible.

`relation-partial-permissions.spec.ts` simule une relation acceptée et un objectif partagé privé, mais fait échouer la première lecture des permissions effectives. L'écran doit **refuser de présenter une permission non vérifiée** ou l'objectif personnel : le rechargement réussi rétablit tous les blocs ensemble.

**Codex :** exécuter les deux scénarios et les tests existants du Cercle, vérifier leurs fixtures RPC exactes, les statuts du backend, les changements de comptes A→B et les réponses arrivées en retard. Les mutations sont absentes de ces scénarios. Vérifier que le contenu d'invitation et le jeton côté navigateur ne peuvent pas se retrouver chez l'utilisateur suivant ; contrôler l'absence d'informations privées dans les logs et les URL après l'entrée dans le Cercle.
