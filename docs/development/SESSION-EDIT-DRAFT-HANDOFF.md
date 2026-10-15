# Myrte — reprise sécurisée de modification / report d'une séance

**Date :** 15 octobre 2026. **Issues :** #7, #17, #20. **Statut :** code et tests écrits sur `dev`, non exécutés. Aucune migration ou nouvelle politique de conservation.

## Ce qui a changé

- `apps/web/src/offline/session-edit-draft.ts` : schéma strict Zod des modifications en cours avec identifiant de séance, **horodatage `expectedUpdatedAt` d'origine**, activité, précision (jour+heure/jour/semaine), mesures, intention et raisons du déplacement ; clé `session-edit-form:<userId>:<sessionId>`.
- `apps/web/src/pages/SessionEditPage.tsx` : tous les champs du formulaire sont contrôlés ; le brouillon est conservé sous IndexedDB avec temporisation de 250 ms et peut être enregistré immédiatement. Restauration après rechargement pour ce compte et cette séance seulement.
- Le brouillon est supprimé après **confirmation explicite du serveur** d'une mise à jour (ligne RPC avec identifiant UUID correspondant) ou d'une suppression (UUID de séance renvoyé). Un HTTP 200 vide ou incohérent **ne vaut pas confirmation**.
- Si le serveur a modifié la séance depuis la création du brouillon, son contenu reste présent, mais aucune modification/suppression ne part avec un `expectedUpdatedAt` périmé. **Effacer le brouillon de modification** exige confirmation et une nouvelle lecture de la séance courante avant de rendre le formulaire utilisable.
- Les erreurs explicites de validation ou d'autorisation sont distinguées des coupures de transport : elles affichent un message public sûr, **sans prétendre que l'opération a peut-être été appliquée**. Le verrouillage de précaution est réservé aux réponses réellement incertaines ou HTTP 200 incomplets.
- En cas de coupure pendant une **mise à jour ou une suppression**, l'issue réseau peut être incertaine. Le formulaire verrouille les écritures, propose une **relecture sans RPC de modification**, ne relance pas automatiquement l'opération et ne prétend jamais qu'une séance a été supprimée sans UUID serveur confirmé.
- La suppression réelle exige toujours la confirmation utilisateur existante et reste soumise aux règles Supabase d'autorisation, de conflit et de conservation des données.
- Une ancienne activité ou raison indisponible n'est pas remplacée silencieusement par une autre. La saisie du contexte de déplacement ne part au serveur que lorsque les propriétés de planification ont changé.
- Les écritures différées contrôlent l'identité compte/séance, une révision de saisie et un drapeau de finalisation. La suppression locale reste atomique dans Dexie. Le brouillon est inclus dans l'export personnel et dans les alertes de données non synchronisées déjà développés.

## Tests écrits pour Codex

- `apps/web/src/offline/session-edit-draft.test.ts` : isolation utilisateur/séance, restauration de la version d'origine, trois précisions, raisons facultatives, rejet d'entrées mal formées.
- `tests/e2e/session-edit-draft-resume.spec.ts` : sauvegarde explicite, restauration après reload, refus de suppression, suppression volontaire avec **relecture serveur**, conflit sur `updated_at`, et coupure réseau pendant suppression sans deuxième RPC automatique, réponse HTTP 200 sans ligne, mise à jour réseau incertaine, et erreur d'autorisation définitive sans faux verrouillage. Les lectures de séance et les échecs RPC sont **simulés** : pas de suppression de fixture réelle dans ces scénarios.
- Non-régressions : `tests/e2e/session-lifecycle.spec.ts`, `tests/e2e/session-results.spec.ts`, `tests/e2e/planned-draft-resume.spec.ts`, `tests/e2e/offline-data-safety.spec.ts`.
- Tester un **retour RPC 200 mais sans ligne/UUID** pour mise à jour et suppression, un RPC réussi dont la navigation échoue, une séance supprimée par un autre onglet, un résultat de séance enregistré entre ouverture et modification, ainsi que le contrôle de tendance qui peut empêcher la suppression.
- Exécuter TypeScript, Vitest, Playwright et contrôle des permissions/RLS sur données **synthétiques** ; vérifier le comportement de l'édition de séance dans deux onglets, du changement de compte, d'un IndexedDB indisponible et des temporisations.

## Limites à conserver

Contrairement à la création ou aux résultats idempotents, les RPC `update_planned_session` et `delete_planned_session` n'acceptent **pas de clé d'idempotence client**. Leur replay immédiat après une réponse perdue est donc volontairement interdit. Une relecture de l'état serveur et une action humaine explicite précèdent toute nouvelle tentative.

La persistance locale pendant sept jours existe déjà ; aucune suppression de données de recherche, prolongation de conservation ni restauration automatique de données plus anciennes n'a été inventée. Sauvegarder dans IndexedDB ne garantit pas l'écriture lors d'une fermeture instantanée de l'onglet.

**Passation :** Codex doit valider et corriger le code et les tests avant gel fonctionnel. Claude peut ensuite proposer une interface de récupération et de conflit plus simple, en justifiant ses alternatives et sans retirer ces garde-fous.
