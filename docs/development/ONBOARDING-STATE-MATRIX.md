# Myrte — états et contrat de l'onboarding (pré-gel)

Ce document décrit les **comportements fonctionnels** livrés sur `dev`, pas la DA ni un statut de recette réussie.

## Règles produit

- L'utilisateur peut renseigner son nom/pseudo, sa situation et des repères de rythme. Les textes « pourquoi » et « objectif » restent facultatifs. Le choix d'activités est facultatif.
- Le minimum réaliste ne peut pas dépasser le rythme normal. Les bornes et la cohérence sont validées avec `onboardingSchema` avant l'appel RPC et à nouveau côté serveur.
- Aucune permission de notification Push n'est demandée à l'ouverture ou à la validation de l'onboarding.
- Les saisies peuvent être reprises après actualisation grâce à **Dexie IndexedDB existant**, sans synchronisation serveur avant validation volontaire.
- Brouillon identifié par `onboarding:<userId>` ; lecture réservée au compte connecté ; ancienneté maximale visée par nettoyage local : **7 jours** ; purge au sign-out et suppression après succès RPC. Le nettoyage est **paresseux** (à la prochaine utilisation de la fonctionnalité), pas une minuterie de suppression garantie en arrière-plan.
- Les textes libres peuvent être stockés en clair dans la base locale du navigateur. Ils ne doivent pas être ajoutés à un diagnostic, un log partagé ou une métrique.
- La configuration terminée reste protégée par le garde serveur/profil : l'UI ne suffit pas à prouver un droit ou une mutation réussie.

## Matrice des états

| Cas                                        | Comportement attendu                                                                                   | Preuve prévue                    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------------- |
| Utilisateur non connecté                   | `RequireAuth` dirige vers la connexion                                                                 | Tests E2E Auth existants         |
| Profil non chargé                          | État d'attente, aucune confirmation prématurée                                                         | E2E onboarding                   |
| Échec temporaire de vérification du profil | Message non technique + bouton **Réessayer**, sans accès forcé                                         | E2E interception d'une requête   |
| Profil en attente                          | Formulaire disponible, validation serveur unique                                                       | E2E PTEST08                      |
| Brouillon local valide                     | Restaurer nom, situation, textes, rythme et activités du compte                                        | E2E rechargement de page         |
| Brouillon corrompu                         | Ne pas appliquer les données invalides, repartir du formulaire normal                                  | Tests unitaires                  |
| IndexedDB refusé                           | Autoriser la saisie, prévenir que la sauvegarde locale est indisponible                                | À faire valider par Codex        |
| Saisie partielle                           | Sauvegarde locale différée, statut visible ; aucune requête d'onboarding serveur                       | Tests unitaires / E2E            |
| Catalogue d'activités indisponible         | Réessayer le chargement sans effacer les réponses ; sélection facultative si aucune activité mémorisée | Recette Codex                    |
| Rythme ou identifiant invalide             | Message de validation, valeurs conservées, aucun RPC réussi                                            | Tests unitaires / E2E            |
| Coupure réseau au moment de valider        | Message lisible, réponses restent sur l'appareil si stockage disponible                                | À valider en E2E                 |
| Succès de l'onboarding                     | Attendre les écritures locales, effacer le brouillon du compte, aller à `/accueil`                     | E2E PTEST08                      |
| Utilisateur déjà terminé                   | L'accès direct à `/onboarding` renvoie vers l'accueil                                                  | E2E PTEST08                      |
| Déconnexion                                | Purge du stockage local via `AuthProvider`                                                             | E2E déconnexion existant / Codex |

## Première action utile après la configuration — lot suivant

- L'Accueil présente, quand aucune séance future ou à renseigner n'apparaît dans le résumé, deux choix **facultatifs** : noter une activité déjà réalisée, ou préparer une séance sans jour ni heure.
- Le lien `/semaine?mode=souple` présélectionne le mode **À placer dans la semaine** ; il n'impose aucune durée, distance ou heure et ne modifie pas le modèle métier.
- La navigation commune `AppNavigation` rend accessibles les rubriques principales, y compris confidentialité, données et Étude. Elle est masquée pendant les pages publiques et l'onboarding ; Claude décidera de son ergonomie finale.
- Si le résumé serveur de l'Accueil échoue, l'écran affiche un message sûr et permet de **Réessayer** ; la navigation principale reste accessible.
- L'onboarding possède en plus un bouton **Enregistrer le brouillon maintenant** pour fiabiliser les interruptions immédiates. Les écritures locales initiées avant une purge de session sont invalidées dans le même onglet par `privacyEpoch` ; la validation multi-onglets reste à Codex.

**Tests préparés** : `tests/e2e/onboarding.spec.ts` (première action, mode souple, bouton manuel de sauvegarde) et `tests/e2e/authenticated.spec.ts` (navigation, erreurs/retry Accueil). **Non exécutés**.

## Critères de gel technique à confier à Codex

1. Exécuter TypeScript, Vitest, Playwright sur Node et Supabase locaux avec les fixtures synthétiques ; corriger les tests éventuels.
2. Tester les interruptions réelles : fermeture immédiate après frappe, IndexedDB bloqué, multi-onglets, plusieurs comptes sur le même navigateur.
3. Vérifier la suppression des données locales après validation et après déconnexion, y compris en présence d'une écriture IndexedDB en cours.
4. Vérifier que les règles serveur et l'idempotence du RPC restent la source de vérité.
5. Vérifier les états de navigation Auth/onboarding au retour du réseau et en cas de session expirée.
6. Ne pas réutiliser des données personnelles réelles dans les tests ou journaux.

## Décisions réservées à Claude

- Présentation mobile-first, progressivité et ordre des champs, explications des objectifs et rythme.
- Première tâche immédiatement utile après onboarding (sans imposer un programme d'entraînement).
- Wording, hiérarchie visuelle, indication discrète de sauvegarde et aide.
- Proposition de suppression/report de champs trop intrusifs ou complexes **avec justification des alternatives**.

**Statut :** comportements écrits, tests préparés mais non exécutés ; `dev` ne doit pas être promue sur `main` sur la base de ce document.
