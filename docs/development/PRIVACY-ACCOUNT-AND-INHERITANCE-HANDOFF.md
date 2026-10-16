# MYRTE — Paramètres de confidentialité sûrs, explicites et propres au compte

**16 octobre 2026, code/tests écrits sur `dev`, non exécutés.**

Le réglage de partage avait trois problèmes : il rendait les absences et erreurs réseau comme des cases décochées, permettait de déclencher des actions avant le chargement complet et bloquait « Amis proches » dès que « Amis » était autorisé. Cette dernière hypothèse contredisait la résolution serveur (`resolve_social_permission`) : une permission explicite pour les proches est prioritaire sur celle des amis ; si elle manque, l'autorisation des amis est héritée.

La nouvelle logique `resolvedSharingPermission` reproduit cette priorité, sans modifier SQL ni politiques de partage. Elle distingue une ligne absente d'une règle explicitement `false`. Le formulaire ne devient modifiable qu'après une lecture réussie ; le chargement, les messages et les préférences appartiennent au `user.id` courant, avec masquage immédiat si le compte change. Un verrou synchrone évite les double-clics ; après réponse perdue ou échec RPC, la page relit la projection avant de suggérer un nouvel essai, pour ne pas présenter un état local imaginé comme confirmé.

**Codex :** exécuter `privacy/sharing-preset.test.ts`, TypeScript, tests UI/E2E et l'audit des RPC/RLS, en particulier la résolution `close_friend` plus restrictive que `friend`. Tester un changement de compte pendant la requête, une erreur serveur avec une ancienne case cochée, un double clic, un RPC ayant abouti mais dont la réponse a été perdue. Aucun test exécuté lors de cette passe. Claude pourra revoir les libellés après la gate.
