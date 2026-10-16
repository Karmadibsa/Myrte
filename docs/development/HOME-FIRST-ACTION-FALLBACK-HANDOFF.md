# MYRTE — première action utile lorsque le résumé d'accueil est indisponible

**16 octobre 2026 — code/E2E préparés sur `dev`, non exécutés.**

L'accueil ne doit pas devenir une impasse si le RPC `get_home_summary` échoue ou renvoie une réponse vide. Il conserve désormais les deux raccourcis métier qui existent déjà dans le parcours de première utilisation : **noter une activité réalisée** et **prévoir librement une séance sans fixer de date**.

Il ne crée aucune activité fictive, ne considère pas qu'il n'y a pas de séances prévues, ne présente pas de tendance calculée ni de bilan comme terminé si le résumé n'a pas été chargé. Le message précise la différence entre un suivi inconnu et une première action volontaire ; le bouton de réessai du résumé demeure indépendant.

**Codex :** exécuter `tests/e2e/home-first-action-fallback.spec.ts` avec un profil synthétique complété et un RPC `get_home_summary` volontairement interrompu ; vérifier les deux liens et l'absence de fausse conclusion, puis les scénarios de succès ordinaires et l'accès après onboarding. Aucune API ou politique de persistance n'est modifiée. Claude pourra améliorer le wording/présentation après revue technique.
