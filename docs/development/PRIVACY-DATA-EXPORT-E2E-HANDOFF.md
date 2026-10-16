# MYRTE — tests de confidentialité et de téléchargement

**16 octobre 2026, `dev` — scénarios écrits, non exécutés.**

`privacy-presets-fail-closed.spec.ts` provoque un échec initial de `get_my_sharing_presets` : les cases doivent rester non modifiables, sans supposer une absence de partage. Après récupération, une permission `friend=true` et `close_friend=false` est affichée fidèlement, puis la règle spécifique des proches peut être modifiée sans changer celle des amis. Toutes les écritures sont interceptées.

`data-export-navigation-safety.spec.ts` intercepte et suspend `export_my_data` pendant le départ vers une autre rubrique, puis répond avec des données **invalides et synthétiques**. Aucun téléchargement ne doit être lancé après cette navigation. Ce cas complète les contrôles d'identité de session et de validité JSON déjà présents.

**Codex :** exécuter Playwright Chromium/Firefox/WebKit, puis ajouter un scénario de changement de compte A→B avec réponse tardive et export valide propre à A : il doit rester impossible de le télécharger pour B. Tester aussi les fichiers locaux et une purge pendant `exportMyLocalData`. Ne jamais exposer de vraies données dans les artefacts de test.
