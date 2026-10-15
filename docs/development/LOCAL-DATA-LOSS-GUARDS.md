# Myrte — avertissement et prévention de perte de saisies locales

**Lot pré-gel :** 15 octobre 2026. **Issues :** #7, #8, #20. **Statut :** code et tests écrits sur `dev` ; aucun test exécuté ni recette réussie revendiquée.

## Constat sur le code existant

- `clearExpiredLocalData()` supprime automatiquement les brouillons de plus de **7 jours**, ainsi que les mutations dont `expiresAt` est dépassé, même si leur statut est `pending`, `syncing`, `failed` ou `conflict`. Ce comportement existe avant ce lot : c'est une **politique de conservation** non modifiée ici, mais qui peut causer une perte de données non synchronisées.
- La déconnexion déclenche `clearAllLocalData()`, qui supprime **toutes** les données locales de Myrte et diffuse un signal de purge aux autres onglets pris en charge.
- L'export séparé des brouillons/mutations depuis `/parametres/donnees` est déjà disponible et ne prétend pas synchroniser avec le serveur.

## Protections développées

1. `offline/queue-risk.ts` : fonction pure qui compte les opérations non synchronisées, les conflits/échecs et celles arrivant à échéance dans **les prochaines 24 heures**, sans transmettre de texte libre ni identifiant à l'interface. Le seuil de 24 h est un **seuil d'avertissement**, pas une extension de conservation.
2. `offline/local-data-risk.ts` : lecture transactionnelle Dexie limitée au compte actif, génération de confidentialité vérifiée avant et après, renvoie aussi le nombre de brouillons restants. Aucun payload dans le résultat.
3. `ProfilePage.tsx` : vérifie les brouillons et opérations non synchronisées avant de déconnecter l'utilisateur. Lorsqu'il en existe, **confirmation explicite** avertissant de la suppression locale et possibilité d'annuler pour exporter les données. La suppression Push et Auth n'est exécutée **qu'après** confirmation.
4. `OfflineSyncStatus.tsx` : affiche un avertissement lorsque des opérations approchent leur échéance, avec lien direct vers l'export local. Les valeurs sont rechargées après ajout à la file, retour au premier plan, visibilité de l'onglet et synchronisation.
5. `offline/queue-events.ts` : notification de même onglet, sans donnée personnelle, émise après la mise en file ; elle actualise l'état et relance la synchronisation si la connexion est disponible.
6. `DataSettingsPage.tsx` : synthèse des brouillons et opérations non synchronisées de ce compte pour permettre de comprendre le contenu de l'export avant téléchargement.
7. `OfflineSyncStatus.tsx` : avant **Retirer la saisie locale**, demande explicitement confirmation et explique qu'une action déjà validée par le serveur ne peut pas être annulée. Un clic annulé ne supprime rien.

## Tests écrits à confier à Codex

- `apps/web/src/offline/queue-risk.test.ts` : seuil 24 h, opérations échouées/en conflit, expiration invalide, absence de données privées.
- `tests/e2e/offline-data-safety.spec.ts` : vraie déconnexion annulable, conservation du brouillon après refus, effacement après accord ; signal de file et avertissement d'expiration sans rechargement, retrait local avec confirmation.
- Non-régressions : `tests/e2e/offline.spec.ts`, `tests/e2e/offline-account-switch.spec.ts`, `tests/e2e/data-export.spec.ts`.
- À inspecter manuellement avec navigateur hors ligne pendant plus de sept jours, plusieurs onglets, IndexedDB indisponible, installation PWA et retour après veille.
- Vérifier la concurrence entre `clearExpiredLocalData()`, export local et replay après un changement de compte. Ne jamais utiliser de données participantes réelles dans la recette.

## Limites / arbitrages non effectués

**Le système peut encore supprimer automatiquement une opération non synchronisée après 7 jours.** L'avertissement ne garantit pas sa livraison : il nécessite qu'un onglet Myrte soit ouvert ou réactivé avant l'expiration. L'export vers un fichier JSON reste un **sauvetage manuel** et n'est pas une restauration automatique dans Myrte.

La définition juridique et produit de la conservation des données de recherche et de la durée des opérations locales doit être validée via #7/#8 avant toute expérimentation impliquant des données réelles. Ne pas transformer implicitement 7 jours en stockage illimité. Toute proposition de grace period/quarantaine doit être motivée et respecter la confidentialité.

**Processus :** gel fonctionnel seulement après revue des exigences ; Codex exécute et corrige tests/compilation/sécurité, puis Claude revoit l'expérience de récupération/avertissement. Pas de fusion `dev` → `main` sans recette et accord.
