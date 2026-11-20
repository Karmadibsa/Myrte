# Myrte — reprise d'une séance planifiée interrompue

**Date :** 15 octobre 2026. **Issues :** #7, #17, #20. **État :** développement sur `dev`, tests écrits et **non exécutés**. Aucun merge vers `main` ni modification de la direction artistique.

## Objectif

La préparation d'une séance ne doit pas être perdue lorsque la personne quitte ou recharge la page avant de l'envoyer. Les trois précisions de planification sont préservées : **jour et heure**, **jour seul** et **à placer dans la semaine**.

## Implémentation

- `apps/web/src/offline/planned-form-draft.ts` : schéma Zod du formulaire partiel (`clientRequestId`, `activityTypeId`, `weekStart`, précision, jour/heure, durée, distance et note). Clé utilisateur `planned-form:<userId>`, sans stockage serveur automatique.
- `apps/web/src/pages/WeekPage.tsx` : champs désormais contrôlés, **sauvegarde locale différée** et bouton **Enregistrer le brouillon maintenant** ; restauration après rechargement, y compris la semaine et la précision choisies.
- **Après acceptation de la saisie par le serveur ou par la file de synchronisation**, le brouillon temporaire est retiré, puis le formulaire reçoit un nouveau `clientRequestId`. Le code refuse les faux succès RPC vides grâce au contrôle existant et permet le secours explicite en cas de réponse réseau incertaine, avec l'**identifiant d'origine**.
- Les écritures en attente passent par une file locale ordonnée et vérifient la **révision** et l'identité du compte. Les écritures anciennes ou invalidées à la déconnexion sont ignorées ; la même précaution a été reportée sur `SpontaneousSessionPage.tsx`.
- `drafts.ts` : `removeDraft` vérifie le propriétaire et supprime la ligne dans **une unique transaction IndexedDB**.
- **Effacer le brouillon de séance** demande confirmation, puis efface uniquement le brouillon du formulaire, jamais une séance déjà enregistrée ni une opération de synchronisation.
- Le même retrait volontaire existe désormais pour le brouillon **d'activité spontanée** ; les champs sont réinitialisés uniquement après confirmation et effacement local effectif.
- Lorsqu'une activité mémorisée dans le brouillon a disparu du catalogue courant, elle est signalée comme **indisponible** et l'enregistrement est bloqué jusqu'à un nouveau choix explicite, sans substitution silencieuse.
- La durée de rétention locale existante (7 jours), la suppression à la déconnexion et l'export local restent inchangés. Le brouillon contient potentiellement du texte personnel et est comptabilisé comme tel dans les protections déjà développées.

## Tests préparés pour Codex

1. `apps/web/src/offline/planned-form-draft.test.ts` : restauration de la semaine, des trois précisions, champ partiel, identifiant et validation stricte des valeurs.
2. `tests/e2e/planned-draft-resume.spec.ts` : sauvegarde manuelle, rechargement, conservation du `clientRequestId`, mise en file hors ligne et suppression du brouillon provisoire ; confirmation et annulation d'une suppression manuelle.
   - `tests/e2e/spontaneous-draft-resume.spec.ts` : confirmation et annulation de suppression du brouillon spontané.
3. `apps/web/src/offline/spontaneous-form-draft.test.ts` et `tests/e2e/spontaneous-draft-resume.spec.ts` : protéger le formulaire spontané après l'ajout du garde de révision.
4. Non-régressions `tests/e2e/offline-network-rescue.spec.ts`, `tests/e2e/offline-data-safety.spec.ts` et `tests/e2e/session-lifecycle.spec.ts`.
5. Vérifier en conditions réelles avec **plusieurs onglets du même compte**, changements rapides de semaine, saisie pendant une réponse réseau lente, profil changé, stockage bloqué ou quota IndexedDB saturé, et navigation pendant la temporisation de 250 ms.
6. Contrôler les caractères/dates, la cohérence des UUID, les erreurs Zod, et que les messages de réussite locale ne sont affichés **qu'après écriture réellement effectuée**.

## Limites explicites

La sauvegarde différée est un filet de sécurité, **pas une garantie d'écriture après fermeture instantanée de l'onglet**. Le bouton de sauvegarde immédiate attend l'opération locale et doit être privilégié avant de partir. En cas de désactivation IndexedDB, le message d'indisponibilité est affiché ; l'interface reste utilisable en ligne.

Un compte peut ouvrir deux onglets et modifier le même brouillon : la cohérence inter-onglets et les versions de brouillons nécessitent une recette particulière. Les nouvelles validations côté client ne remplacent jamais les contrats d'autorisation/RLS serveur.

Ne pas confondre « brouillon local » et « séance synchronisée ». La politique de conservation des données et le traitement des mutations non synchronisées après 7 jours restent les arbitrages déjà signalés, non modifiés par cette passe.

**Processus :** Codex vérifiera compilation/TypeScript/Vitest/Playwright et conditions concurrentes ; Claude prendra ensuite le design, l'ergonomie et les libellés, sans modifier les garanties de confidentialité ou l'absence de programme prescriptif.
