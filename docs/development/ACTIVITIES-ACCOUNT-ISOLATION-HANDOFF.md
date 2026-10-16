# MYRTE — Préférences et activités personnelles limitées au compte actif

**16 octobre 2026 — code poussé sur `dev` ; tests préparatoires, non exécutés.**

`ActivitiesSettingsPage` lit un catalogue qui peut contenir les activités privées de l'utilisateur et ses préférences. Auparavant, la page n'écoutait pas les changements de `user.id`, pouvait conserver les données de l'ancien compte, rendre la liste partiellement chargée si un des deux appels échouait, et permettait potentiellement des actions rapides en double clic avant le rendu de `busy`.

Les deux collections et leurs erreurs/statuts sont désormais stockées avec un propriétaire. Le masquage `visibleAccountState` intervient immédiatement pendant le rendu sur un changement de compte. Les deux appels `getSystemAndOwnActivityTypes` et `getMyActivityPreferences` doivent **tous les deux** réussir avant de publier une collection ; un échec ne signifie pas un catalogue vide. Les mutations utilisent un verrou synchrone contre les doubles clics et n'affichent pas une confirmation si la session React a changé. La création d'activité personnalisée conserve l'ordre : créer, puis ajouter aux préférences du même compte, sans retenter silencieusement si le second appel échoue.

**Codex :** TypeScript/ESLint/Vitest/E2E sur comptes synthétiques, transition A→B avec activité personnalisée de A et requêtes retardées, erreur d'un seul des deux chargements, refus RLS, double clic sur Ajouter/Masquer, création confirmée mais préférence refusée, et bascule de session entre les deux écritures. Ne pas lancer des écritures sur les comptes réels. Pas de refonte graphique ni de modification du catalogue serveur.
