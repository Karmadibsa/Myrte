# MYRTE — notifications personnelles, permission navigateur et transitions Auth

**16 octobre 2026. Implémenté sur `dev` ; tests écrits, non exécutés.**

Les catégories de notification et les horaires de silence contiennent des préférences privées. Avant ce changement, la page les conservait lors du changement de compte et présentait l'absence de données en cas de requête échouée comme des cases décochées. Elle pouvait aussi mélanger une souscription Push existante sur le navigateur avec un rattachement serveur au compte courant.

La nouvelle page rattache toutes les préférences, les plages, le statut et les erreurs au `user.id` courant ; les données précédentes sont masquées immédiatement, avant la réponse des nouveaux RPC. Les contrôles sont indisponibles tant qu'une lecture complète n'est pas obtenue. Les modifications sont sérialisées par un verrou synchrone ; après une réponse incertaine l'application relit les valeurs serveur avant d'afficher un nouvel état. L'abonnement Push est décrit comme une présence **sur l'appareil**, non comme preuve de rattachement au compte. Les permissions système ne sont pas demandées automatiquement.

`enableBrowserPush` requiert désormais l'identifiant du compte initiateur. Une vérification de session a lieu avant la demande de permission, après son retour et juste avant de transmettre la souscription au backend. Si une souscription a été créée pendant une transition Auth et que l'identité ne correspond plus, l'application tente de défaire uniquement cette souscription nouvellement créée, sans toucher à un éventuel abonnement préexistant.

**Limite** : aucune vérification client ne rend atomiques une requête déjà transmise et un changement d'authentification ; les RPC doivent appliquer RLS et contrôler le compte lui-même. En cas d'interruption après acceptation serveur, Codex doit vérifier la désinscription sans réitérer aveuglément l'inscription Push.

**Codex :** lancer TypeScript, Vitest, Playwright avec mocks de permission Push et deux comptes, notamment changement de compte pendant `Notification.requestPermission`, un seul RPC `register_push_subscription`, ancien endpoint présent, lecture de préférences échouée, silence désactivé et reconfirmation réseau. Vérifier les anciennes utilisations de `enableBrowserPush` avec sa nouvelle signature. Aucune permission navigateur réelle ne doit être demandée en CI.

## E2E lecture et récupération (écrit, non exécuté)

`tests/e2e/notifications-settings-load-recovery.spec.ts` simule une erreur réseau de chargement : les préférences doivent rester indisponibles, sans annoncer qu'elles sont désactivées. Après rechargement synthétique réussi, les valeurs et horaires sont restaurés et une modification passe une seule fois dans le RPC. Les routes d'écriture sont interceptées ; aucune permission Push système n'est demandée. Codex doit exécuter ce scénario et ajouter la vérification de deux comptes et du changement d'identité pendant la permission système.
