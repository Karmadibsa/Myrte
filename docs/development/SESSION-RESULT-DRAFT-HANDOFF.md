# Myrte — reprise des résultats de séance interrompus

**Date :** 15 octobre 2026. **Issues :** #7, #17, #20. **État :** code et tests écrits sur `dev`, **non exécutés** ; aucun merge `main`.

## Comportement développé

- `apps/web/src/offline/session-result-form-draft.ts` : schéma validé d'un résultat en cours, propre à la paire **compte/séance** (`session-result-form:<userId>:<sessionId>`). Il contient la version serveur `expectedUpdatedAt`, un `clientRequestId` stable, le statut, les mesures, le ressenti, l'activité réellement pratiquée, les adaptations et les raisons principale/secondaires.
- `SessionPage.tsx` : champs contrôlés, restauration après actualisation, sauvegarde différée et bouton **Enregistrer le brouillon maintenant**. Le brouillon est effacé **après** insertion confirmée dans la file locale ou réponse valide du serveur.
- Les six catégories d'adaptation restent explicites ; la sélection des raisons secondaires ne peut pas dépasser deux. Les valeurs cachées par un autre résultat (comme les adaptations après passage à « comme prévu » ou les mesures après annulation) ne sont pas transmises dans le RPC.
- `recordSessionResultSchema` vérifie le payload avant tout appel serveur ou enregistrement hors ligne. Les raisons incompatibles ou devenues indisponibles sont signalées ; un choix personnel n'est jamais remplacé silencieusement par le premier élément du catalogue.
- Réponse réseau incertaine : l'utilisateur peut conserver **la tentative d'origine**, avec la même clé d'idempotence, au lieu de créer un nouvel envoi. En cas d'édition volontaire après cet échec, le formulaire génère une **nouvelle** clé. Un envoi normal est bloqué tant que la tentative incertaine n'est pas résolue.
- `offline/session-result-queue.ts` détecte à chaque chargement une mutation `record_session_result` déjà présente dans la file locale **pour le même compte et la même séance**, y compris en statut conflit/échec. Tant qu'elle n'est pas résolue, un nouvel envoi depuis le formulaire est bloqué pour éviter les doublons après un rechargement. Le message distingue opérations en attente de celles qui demandent une intervention ; aucun payload ou jeton de replay n'est affiché.
- Un résultat **confirmé** par le serveur n'est jamais représenté comme un échec à resoumettre lorsque la récupération de son détail échoue. L'écran fournit alors un rechargement de lecture, sans renvoyer le RPC d'écriture.
- Si la séance a été mise à jour côté serveur pendant que le brouillon était local, le formulaire est restauré **sans écraser le serveur**, avec un avertissement et sans possibilité de le soumettre avec `expectedUpdatedAt` devenu obsolète. L'utilisateur peut exporter la copie dans **Mes données** et supprimer volontairement l'ancien brouillon pour repartir de la version serveur.
- Si le résultat existe déjà côté serveur, son écran de détail reste prioritaire. Un éventuel brouillon local historique est signalé et peut être exporté ou supprimé **séparément**, sans modifier le résultat enregistré.
- Les écritures différées utilisent une révision, l'identité du compte et une file locale ordonnée pour éviter qu'une ancienne écriture asynchrone recrée une copie après validation. La suppression de brouillon vérifie son propriétaire dans une transaction Dexie.
- Le brouillon reste dans IndexedDB, sous la politique locale existante de sept jours, avec purge au changement de compte/déconnexion. Aucune nouvelle donnée serveur ni migration SQL n'a été ajoutée.

## Tests écrits, à exécuter et compléter par Codex

- `apps/web/src/offline/session-result-form-draft.test.ts` : isolation compte/séance, restauration des adaptations et raisons, transformation du payload, statut annulé et rejet des données mal formées.
- `apps/web/src/offline/session-result-queue.test.ts` : distinction des mutations en attente par compte, séance, type et date de mise à jour.
- `tests/e2e/session-result-confirmation.spec.ts` : la confirmation d'écriture suivie d'un échec de lecture ne permet pas un deuxième RPC.
- `tests/e2e/session-result-draft-resume.spec.ts` : résultat synthétique **simulé**, saisie adaptée, sauvegarde locale, rechargement, conservation de la clé d'origine, refus de suppression, puis suppression volontaire. Second scénario : horodatage serveur modifié, blocage du nouvel envoi, conservation locale et aucun appel RPC ; reprise après reload avec une opération locale déjà en file.
- Non-régressions nécessaires : `tests/e2e/session-results.spec.ts`, `tests/e2e/offline-result-rescue.spec.ts`, `tests/e2e/session-lifecycle.spec.ts`, `tests/e2e/offline-account-switch.spec.ts`.
- À examiner : compilation TypeScript, statut `moved` qui mène à la route de report, restauration pendant un changement de séance, absence du catalogue de raisons hors ligne, restauration d'une activité supprimée, multi-onglets, modification des champs pendant un appel RPC lent, IndexedDB indisponible et fermeture brutale.
- Valider sur SQL synthétique les invariants : une raison principale distincte des secondaires, au plus deux secondaires, au moins une adaptation pour `completed_adapted`, pas de ressenti sur une annulation, et non-remplacement d'une version différente. Contrôler également les accès RLS.
- Le test E2E de résultat utilise un compte E2E synthétique et intercepte la lecture de la séance ; **aucune opération de résultat réelle** ne doit être effectuée dans les nouveaux scénarios de reprise.

## Limitations

Une sauvegarde différée (250 ms) ne garantit pas la conservation si l'onglet est fermé immédiatement. Le bouton de sauvegarde manuelle attend l'écriture locale. L'export des brouillons est une copie personnelle **pas une synchronisation serveur**, et l'application peut encore purger des entrées au terme de la durée locale existante. La cohérence de deux onglets modifiant la même saisie doit être recettée par Codex.

**Handoff :** Codex vérifie et corrige d'abord code/types/tests/sécurité. Claude peut ensuite proposer des simplifications UX/DA et critiquer les règles existantes avec justification, sans affaiblir l'idempotence ni les contrôles d'autorisation.
