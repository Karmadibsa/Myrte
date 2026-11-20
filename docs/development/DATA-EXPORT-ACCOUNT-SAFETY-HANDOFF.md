# MYRTE — Sécurité des exports en transition de compte

**16 octobre 2026 — code sur `dev` ; tests préparés, non exécutés.**

Un export JSON contient du texte personnel. Les deux types d'export vérifient désormais l'identité de session avant de commencer **et après** les lectures asynchrones, puis juste avant le téléchargement. Les réponses et messages d'erreur appartiennent au compte initiateur et sont masqués immédiatement lorsqu'un autre compte devient actif. Un verrou synchrone empêche deux exports simultanés, y compris avant le rendu React.

Le compteur de brouillons et mutations locales est associé au compte du chargement ; les résultats tardifs sont ignorés par une version de rafraîchissement, et un échec de lecture affiche « impossible de vérifier » plutôt qu'une absence supposée de saisies. Les événements de changement de file et de focus rafraîchissent le bilan.

La validation serveur `isValidPersonalExport` reste obligatoire. Les données locales traversent le contrôle `exportMyLocalData` qui vérifie la session avant et après Dexie. Il reste impossible de garantir l'effacement d'un fichier **déjà téléchargé** ni de révoquer rétroactivement un téléchargement commencé avant une déconnexion.

**Codex :** exécuter TypeScript/Vitest/Playwright. Simuler deux utilisateurs synthétiques, une réponse `exportMyData` retardée suivie d'un changement de compte (aucun téléchargement/alerte de l'ancien compte), un export local durant une purge, double clic, refus IndexedDB, reconnexion et export valide. Inspecter aussi les règles RLS et la forme exacte du JSON ; ne pas exporter des données réelles en CI. Pas de DA ni de changement de conservation.
