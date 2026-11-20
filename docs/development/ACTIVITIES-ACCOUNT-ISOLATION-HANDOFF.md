# MYRTE — Préférences et activités personnelles limitées au compte actif

**16 octobre 2026 — code poussé sur `dev` ; tests préparatoires, non exécutés.**

`ActivitiesSettingsPage` lit un catalogue qui peut contenir les activités privées de l'utilisateur et ses préférences. Auparavant, la page n'écoutait pas les changements de `user.id`, pouvait conserver les données de l'ancien compte, rendre la liste partiellement chargée si un des deux appels échouait, et permettait potentiellement des actions rapides en double clic avant le rendu de `busy`.

Les deux collections et leurs erreurs/statuts sont désormais stockées avec un propriétaire. Le masquage `visibleAccountState` intervient immédiatement pendant le rendu sur un changement de compte. Les deux appels `getSystemAndOwnActivityTypes` et `getMyActivityPreferences` doivent **tous les deux** réussir avant de publier une collection ; un échec ne signifie pas un catalogue vide. Les mutations utilisent un verrou synchrone contre les doubles clics et n'affichent pas une confirmation si la session React a changé. La création d'activité personnalisée conserve l'ordre : créer, puis ajouter aux préférences du même compte, sans retenter silencieusement si le second appel échoue.

**Codex :** TypeScript/ESLint/Vitest/E2E sur comptes synthétiques, transition A→B avec activité personnalisée de A et requêtes retardées, erreur d'un seul des deux chargements, refus RLS, double clic sur Ajouter/Masquer, création confirmée mais préférence refusée, et bascule de session entre les deux écritures. Ne pas lancer des écritures sur les comptes réels. Pas de refonte graphique ni de modification du catalogue serveur.

## Complément — écritures partiellement confirmées et tests E2E

Après une action RPC renvoyant une erreur de transport ou une erreur de deuxième étape (création réussie mais préférence non confirmée), le client **relit le catalogue** avant de proposer une répétition ; il ne conclut pas que la création entière a échoué. Le message incite à vérifier la liste avant de cliquer à nouveau. Ce mécanisme ne prouve pas l'absence de duplication côté serveur ; la revue d'idempotence reste nécessaire.

Scénarios préparés, **non exécutés** : `tests/e2e/activities-partial-create-recovery.spec.ts` (catalogue initialement indisponible, puis création partiellement confirmée, aucun second appel automatique) et `tests/e2e/study-withdrawal-locked.spec.ts` (RPC de retrait **entièrement intercepté**, réponse tardive, un seul appel, état confirmé). Codex doit vérifier tous les sélecteurs, les champs de réponse et la conformité du compte synthétique.
