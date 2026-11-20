# Myrte — conservation des brouillons existants lors d'une récupération locale incertaine

**Date : 16 octobre 2026. Branche : `dev`. PR #11 : Draft.**
Code et tests écrits/poussés. **Aucune exécution de lint, test, typecheck, build, migration ou déploiement. Aucun merge, aucune modification DA.**

## Défaut transversal confirmé par lecture du code

Les pages de création planifiée, création spontanée, enregistrement du résultat, édition de séance et bilan hebdomadaire utilisent des brouillons IndexedDB et des jetons de révision anti-écrasement.

Plusieurs restaurations interprétaient `read*Draft(payload) === null` comme **« aucun brouillon »**. Or cela peut signifier :

- une ligne Dexie existe, mais son `kind` n'est pas celui attendu ;
- la structure du `payload` est devenue invalide (ancienne version, données tronquées, schéma désynchronisé) ;
- une ligne enregistrée pour une autre séance/semaine porte la même clé ;
- une lecture IndexedDB ou la vérification de file hors ligne échoue.

Dans ces cas, certains écrans recréaient un brouillon neuf avec un nouvel identifiant de demande, pouvaient proposer un envoi susceptible de doubler une écriture serveur antérieure, et pouvaient écraser la seule copie locale des réponses de l'utilisateur. Les boutons de rechargement dans la création spontanée et planifiée effaçaient en outre `localConflict` même lorsque la relecture avait échoué.

## Correctifs livrés

### Contrat de restauration

Nouveau `apps/web/src/offline/draft-restore-validation.ts` :

`inspectLocalDraft(stored, expectedKind, parser, accepts?)` distingue strictement trois issues :

- `absent` : aucune ligne connue dans le stockage pour cette clé ;
- `restored` : ligne existante, type, schéma et identité métier valides ; restitue **l'objet et le request ID d'origine** ;
- `unreadable` : ligne existante mais type, schéma, identité ou parsing invalide (y compris exception du parseur).

**`unreadable` ne doit jamais devenir `absent`**. Cette fonction ne modifie ni les données IndexedDB ni leur durée de conservation.

### Écrans Web couverts

- `WeekPage.tsx` : si le brouillon planifié est illisible ou la lecture locale a échoué, bascule en `localConflict`, conserve les données stockées et bloque le nouvel envoi. Le rechargement ne lève le conflit qu'après une lecture valide, sans supprimer les marqueurs `potentiallySent`.
- `SpontaneousSessionPage.tsx` : même distinction et rechargement conservateur. Une création spontanée `potentiallySent` est en plus **refusée au niveau du gestionnaire d'envoi** (pas seulement par le bouton désactivé).
- `SessionPage.tsx` : lors du chargement du résultat, un brouillon `session_result` invalide ou lié à une autre séance déclenche `localConflict` ; une erreur **du contrôle de la file des résultats en attente** ou de la restauration locale bloque également le nouvel envoi. Il est incorrect de traiter une file illisible comme vide.
- `SessionEditPage.tsx` : un brouillon `session_edit` invalide ou une lecture locale impossible ne peut plus être remplacé par un formulaire vierge et envoyable. L'édition, la suppression et les autosaves demeurent bloquées sous `localConflict`.
- `WeeklyReviewsPage.tsx` : un brouillon `weekly_review` existant mais invalide, lié à une autre semaine, ou une exception de restauration entraînent un conflit local pour la semaine concernée. Pas de deuxième soumission. Une semaine saine reste indépendante d'une semaine illisible.

Les messages d'alerte expliquent désormais que le problème peut provenir **soit d'une modification concurrente, soit de données locales illisibles**. Les liens vers l'export des données locales sont ajoutés aux écrans concernés quand utiles. Rien n'est effacé de force.

### Tests rédigés, non exécutés

Nouveau `apps/web/src/offline/draft-restore-validation.test.ts` :

1. absence réelle vs présence illisible ;
2. restauration d'une tentative déjà potentiellement envoyée en conservant le `clientRequestId` original ;
3. mauvais type de brouillon, mauvaise identité de séance/semaine ;
4. erreur de parseur => `unreadable`, jamais `absent`.

Les suites de tests préexistantes des brouillons et de synchronisation sont à conserver.

## Plan de validation Codex obligatoire

1. **Exécuter les vraies commandes** de format, lint, TypeScript, unitaires, build et E2E sur `dev` ; consigner logs, résultats et SHA. Aucun verdict de réussite n'est annoncé ici.
2. Pour chacune des cinq pages, placer manuellement une ligne IndexedDB existante avec `kind` correct mais `payload` malformé, puis recharger : **pas de mutation RPC**, pas de remplacement automatique local, alerte, garde `localConflict`, export possible.
3. Répéter avec `kind` erroné et avec une identité métier différente mais structure valide. Le parseur doit distinguer `unreadable` de `absent`.
4. Simuler `getDraft()` rejeté : il ne faut pas retomber sur une nouvelle soumission possible. Dans `SessionPage`, simuler également `getUnsettledSessionResultStatus()` rejeté et vérifier l'absence de double envoi.
5. Mettre une tentative `potentiallySent:true` dans un brouillon local puis simuler perte de réponse après succès serveur. Aucun bouton, rerender React ou événement programmatique ne doit relancer l'appel RPC tant qu'une vérification en lecture seule n'a pas établi le reçu exact.
6. Déclencher **Recharger le brouillon** avec payload toujours corrompu sur les pages planifiée et spontanée : `localConflict` doit rester actif. Corriger la donnée dans un autre onglet, recharger à nouveau : la version valide peut être restaurée sans changement de `clientRequestId`.
7. Vérifier que les données restent privées par compte, que les tokens Dexie compare-and-swap ne sont pas réutilisés à tort, et que la purge normale sept jours et les mécanismes de déconnexion restent fonctionnels.

## Contraintes métier et suites

Aucun programme d'entraînement prescriptif ajouté et aucun choix DA figé. Claude pourra proposer des formulations UX et un parcours de réparation mieux adapté, **en motivant toute alternative** ; il ne doit pas lever la quarantaine des données illisibles ou considérer une absence de preuve comme une preuve d'absence d'envoi.

**Prochaine priorité :** recette technique Codex, en particulier l'intégration TypeScript/Web et les tests de multi-onglets, puis seulement consolidation de PR et fusion éventuelle. Pas d'intervention Axel nécessaire pour poursuivre le travail de code.
