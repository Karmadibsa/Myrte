# MYRTE — Vérification sans nouvel envoi des tentatives incertaines

**16 octobre 2026 — implémentation `dev`, tests préparés et non exécutés.**

Le nouveau bouton « Vérifier sur le serveur, sans nouvel envoi » est disponible dans les saisies prévues, spontanées et les bilans lorsque la première tentative n'a pas de réponse exploitable. Le client demande une projection **strictement en lecture** filtrée par `user_id`, identifiant d'origine et type/semaine. Chaque requête relit l'identité authentifiée avant et après le SELECT et continue de dépendre des RLS serveur.

Une correspondance est traitée comme confirmation : pour les séances, le brouillon peut être nettoyé et la séance affichée (spontanée) ou liée (prévue). Pour les bilans, l'état local est réconcilié avec le serveur. Si le SELECT ne trouve rien, renvoie un refus ou échoue, **aucun second RPC métier n'est lancé**, aucun brouillon n'est effacé et la personne peut conserver la tentative initiale dans le suivi de synchronisation.

**Limite fondamentale :** une lecture vide ne suffit jamais à prouver que la première mutation n'a pas été appliquée. Pour le bilan, `last_client_request_id` représente seulement la *dernière* écriture : une nouvelle modification peut remplacer cette clé. Un résultat négatif doit donc rester inconclusif.

**Tests fournis :** `packages/database/src/receipt-lookups.test.ts` couvre les filtres exacts, les changements de compte avant/après requête et les lectures sans mutation. Codex doit vérifier TypeScript/ESLint/Vitest, ajouter Playwright sur les trois boutons avec lecture positive/vide/erreur, changer de compte pendant le SELECT, vérifier la RLS finale et confirmer que l'accès aux colonnes est accordé. Le code n'a pas été compilé ni exécuté durant cette passe. Pas de refonte DA ni promotion `main`.

## Premier test navigateur de bout en bout

Le fichier `tests/e2e/spontaneous-readonly-receipt.spec.ts` intercepte `create_spontaneous_session_idempotent` en erreur de transport. Le bouton vérifie une première réponse `sessions` vide (état inconclusif sans création) puis une réponse positive simulée, qui conduit à la fiche de la séance. Le compteur de RPC de création reste à un. Le résultat de confirmation et l'UUID sont exclusivement synthétiques. **Codex :** vérifier le filtrage effectif du vrai `client_request_id` plutôt que de se limiter à la présence du paramètre et ajouter le même parcours aux séances prévues et bilans, avec cleanup local. Test non exécuté.

## Sécurité des interceptions Playwright

Les tests de création spontanée doivent intercepter le **nom RPC effectivement utilisé** par le code, `/rpc/create_spontaneous_session_idempotent` ; intercepter uniquement `/rpc/create_spontaneous_session` n'empêcherait pas une écriture réelle. Le scénario de confirmation positive conserve l'UUID de l'appel intercepté et exige que la lecture filtre exactement `client_request_id=eq.<UUID>` et `origin=eq.spontaneous`. Tous ces tests restent non exécutés et réservés au banc synthétique Codex.
