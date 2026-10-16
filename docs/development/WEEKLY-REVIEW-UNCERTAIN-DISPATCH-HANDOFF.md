# MYRTE — bilan hebdomadaire : envoi durable et réconciliation

**16 octobre 2026 — `dev` ; aucun test exécuté.**

Les brouillons de bilan comportent désormais une métadonnée `potentiallySent?: boolean`, écrite avant `submit_weekly_review` et non transmise dans le RPC. L'intention (semaine, texte libre, réponse, timestamp de conflit, UUID d'idempotence) est enregistrée via la même file Dexie que l'autosave avant toute mutation. Un F5 après réponse perdue restaure la tentative et bloque un second envoi direct. Une confirmation serveur réelle nettoie le brouillon ; un refus explicite et non lié au réseau n'autorise une nouvelle tentative qu'après acquittement durable du marqueur.

Les bilans enregistrés restent propres au compte : une session changée invalide les retours asynchrones. La queue hors ligne conserve son mécanisme préexistant de révision de l'unique demande non expédiée par semaine ; on ne transforme pas une création hors ligne en un RPC prétendument envoyé. Pendant la préparation/dispatch, les sauvegardes différées et les contrôles d'édition ne doivent pas retirer la métadonnée de sécurité. Les tentatives incertaines ne peuvent pas être effacées ou retouchées sans être d'abord conservées dans la queue de suivi.

**Codex :** compiler, linter et lancer Vitest et Playwright, notamment `weekly-review-form-draft.test.ts`, `weekly-queued-reload.spec.ts`, `weekly-review-draft-resume.spec.ts`, `weekly-review.spec.ts`. Ajouter E2E réseau avorté puis F5 (même UUID, zéro second RPC), refus 403 puis suppression du verrou, deux onglets avec même semaine, refus IndexedDB avant dispatch, changement A→B entre le marqueur et le RPC, réponse tardive, success avec nettoyage local impossible. Vérifier également qu'aucune lecture de queue inconnue n'autorise un autre `submit_weekly_review`. Seules des données synthétiques doivent être utilisées. Pas de modification DA ou `main`.

## Autosave et anti-double-clic

Le timer de 250 ms dépend désormais de `potentiallySent` : le passage à une tentative incertaine annule le timer précédent qui aurait pu enregistrer un snapshot sans marqueur. Un verrou synchrone encadre aussi le transfert volontaire de cette tentative dans la queue locale afin de ne pas insérer deux fois la même intention dans une fenêtre entre deux rendus React. Ces changements sont écrits sans exécution des tests ; Codex doit vérifier leur ordre exact avec horloges contrôlées.
