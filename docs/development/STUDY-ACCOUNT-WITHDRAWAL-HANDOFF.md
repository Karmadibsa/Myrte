# MYRTE — Retrait Étude et confidentialité inter-comptes

**16 octobre 2026 — changement poussé sur `dev`. Tests préparés, non exécutés.**

L'espace Étude affiche le code participant, les actions de recherche et un bouton de retrait. Avant ce lot, il mémorisait ces données sans compte propriétaire explicite et pouvait les afficher brièvement lors d'une transition d'identité ou publier une réponse tardive du RPC de retrait après déconnexion.

`StudyPage` conserve maintenant `userId` avec les données, erreurs, chargement et résultat de retrait. `visibleAccountState` masque immédiatement un résultat appartenant à un compte précédent ; un `lifecycleRef` invalide les réponses des requêtes anciennes et un verrou synchrone bloque les doubles clics de retrait. Le retrait confirmé reste indiqué si les lectures de confirmation échouent, mais les réponses tardives ne mettent plus à jour la nouvelle session.

Le contrôle de session côté React ne remplace jamais l'autorisation SQL/RLS de `withdraw_from_study`. Un RPC effectivement transmis au serveur n'est pas annulé en cas de déconnexion ; sa réponse est seulement ignorée côté ancien écran.

**Codex :** TypeScript/ESLint, Vitest et E2E (retrait retardé puis changement de compte, échec du refresh après retrait confirmé, double clic et code participant isolé). Ne jamais appeler le RPC de retrait sur un vrai participant pendant les tests ; le simuler ou employer une base locale synthétique. Pas de nouvelle politique de consentement, de données de recherche ou de DA.
