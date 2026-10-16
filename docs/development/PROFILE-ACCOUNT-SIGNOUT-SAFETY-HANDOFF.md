# MYRTE — profil personnel et déconnexion à sécurité renforcée

**16 octobre 2026 — code sur `dev`, tests non exécutés.**

`ProfilePage` contient notamment le pourquoi personnel, l'objectif, le rythme et des changements historiques. Ces contenus sont maintenant accompagnés du `user.id` qui les a chargés et masqués immédiatement lors d'une transition de compte, avant le lancement du nouvel effet React. Les trois lectures `getMyProfile`, `getMyPracticeProfile` et `getPracticeProfileChanges` doivent toutes réussir ; une lecture partielle ne devient pas un profil partiellement confirmé.

Les écritures disposent d'un verrou synchrone. Le client vérifie la session avant d'enregistrer et relit les valeurs réelles après un échec potentiel de transport plutôt que de supposer que rien n'a changé. Les retours asynchrones d'une autre session ne mettent plus à jour le formulaire.

La déconnexion maintient l'avertissement de perte de brouillons/mutations, refuse de partir si le risque local ne peut pas être vérifié et recontrôle l'identité avant la révocation Push puis avant le sign-out. La limitation propre aux navigateurs demeure : on ne peut annuler de façon atomique une requête déjà transmise. L'ordre des vérifications devra être audité avec des changements de compte réels.

**Codex :** TypeScript/ESLint/E2E et tests de modification profil, données sensibles A→B, réponses tardives après sign-out, présence de brouillons, refus IndexedDB, avertissement annulé, synchronisation Push pendant changement de session. Ne pas tester sur un compte de production. Claude conserve ensuite l'UX/DA.

## E2E de chargement partiellement interrompu

`tests/e2e/profile-load-recovery.spec.ts` fournit des réponses de profil **synthétiques**, provoque un échec du premier chargement `practice_profiles` puis confirme que les champs privés ne sont pas rendus partiellement. Une action explicite « Réessayer » recharge ensuite ensemble le profil, les repères et l'historique. Aucun RPC d'écriture n'est appelé ; test préparé, non exécuté.
