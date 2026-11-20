# Revue de cohérence des intentions réseau

**16 octobre 2026 — modifications dans la branche `dev`, non testées.**

Une erreur de sauvegarde IndexedDB **avant** l'écriture du marqueur de dispatch ne doit jamais être présentée comme un RPC possiblement envoyé. Dans `WeekPage`, un ancien contrôle utilisait `draftTokenRef.current !== null`, vrai pour presque tout brouillon sauvegardé. La détection est maintenant liée à `markedForDispatch`, actif seulement après validation de la sauvegarde `potentiallySent`. L'identité et le brouillon ne changent pas et aucun nouvel RPC n'est créé automatiquement.

Le bouton « Conserver cette tentative sur cet appareil » était également bloqué par une condition incluant `fallbackInput`, toujours défini précisément lorsque l'action était pertinente. Le bouton est à nouveau accessible hors traitement/conflit ; c'est un transfert _local_ de la tentative d'origine, pas un nouvel envoi.

Les trois formulaires (prévu, spontané, bilan) bloquent l'enregistrement manuel du brouillon tant qu'un envoi déjà tenté n'est pas résolu : cela évite qu'un ancien snapshot de formulaire ne réécrive accidentellement l'état de sécurité.

**Codex :** contrôler TS/ESLint/Playwright, inclure une simulation d'échec d'IndexedDB avant RPC (zéro appel, pas de bouton de transfert incertain), puis un RPC interrompu avec transfert possible (un seul RPC, clé d'idempotence d'origine). Réexécuter les E2E de chaque formulaire et les deux cas de rafraîchissement. Aucun test réalisé dans ce lot.
