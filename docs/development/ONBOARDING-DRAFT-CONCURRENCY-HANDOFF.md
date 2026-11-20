# MYRTE — Brouillon d'onboarding protégé entre plusieurs onglets

**16 octobre 2026 — implémenté sur `dev`, tests écrits non exécutés.**

## Risque et règle

La première configuration enregistrait jusque-là le brouillon avec `saveDraft`, sans jeton de révision. Deux onglets ouverts sur le même compte pouvaient ainsi s'écraser mutuellement les réponses sur la motivation, l'objectif et le rythme hebdomadaire.

Le formulaire utilise désormais `saveDraftGuarded` et `removeDraftGuarded`, avec un `revisionToken` opaque propre à chaque sauvegarde. L'ancienne copie sans jeton reste lisible mais est mise à niveau à la première sauvegarde. En cas de modification depuis un autre onglet, les écritures et la finalisation du profil sont bloquées sur l'onglet périmé. L'utilisateur peut choisir de recharger le dernier brouillon local, après avertissement explicite sur ses modifications non sauvegardées.

Avant `completeOnboarding`, l'application rejoint les sauvegardes en cours et vérifie que la version locale n'a pas changé. La vérification se refait après la résolution d'une sauvegarde asynchrone, avec verrou immédiat en mémoire pour ne pas attendre le prochain rendu React. Après réussite serveur, l'effacement de la copie locale reste conditionné au même jeton : une copie plus récente créée dans un autre onglet n'est pas supprimée.

La dégradation prévue quand IndexedDB est totalement indisponible est conservée : la personne peut achever l'onboarding en ligne, avec indication que le brouillon n'est pas sauvegardé. Ce cas doit être explicitement vérifié à la gate.

## Recette Codex

- `tests/e2e/onboarding-draft-multitab.spec.ts` : deux onglets avec un profil serveur synthétique `onboarding_completed_at=null`, conflit sur les modifications, blocage des boutons, rechargement volontaire, puis inversion des onglets. Aucun RPC de complétion ne doit partir.
- `tests/e2e/onboarding.spec.ts` : la sauvegarde/reprise existante, le rythme réaliste et les liens de première action continuent de fonctionner.
- Tester les courses sous React StrictMode, les anciennes écritures planifiées dans `setTimeout`, le changement de compte, la fermeture d'onglet en pleine sauvegarde, le refus IndexedDB et une nouvelle modification après échec d'enregistrement serveur.
- Tester un compte disposant d'un ancien brouillon sans jeton de révision, et le cas où un second onglet modifie le brouillon pendant que `completeOnboarding` répond.
- Vérifier que le navigateur et les cookies sont synthétiques et qu'aucune réponse réelle d'onboarding n'est envoyée par les fixtures. Les mots libres restent limités à IndexedDB et ne sont jamais propagés via BroadcastChannel.

**Non fait :** compilation, tests exécutés, audit Codex, refonte DA, merge vers `main`, déploiement.

## Protection contre le clic « Continuer » avant l'autosave

Le formulaire rejoint d'abord les écritures locales en cours, puis enregistre **la version actuelle des champs**, même lorsque le délai de sauvegarde automatique n'est pas écoulé. Une nouvelle vérification de révision empêche d'envoyer la version périmée d'un autre onglet. Si l'IndexedDB est indisponible, le serveur peut toujours recevoir une configuration valide, mais aucune sauvegarde locale réussie n'est annoncée.

Scénario préparé pour Codex : `tests/e2e/onboarding-fast-submit-resume.spec.ts`, avec appel `complete_onboarding` volontairement interrompu, aucun état modifié sur le serveur, et vérification après rechargement des derniers champs saisis. Non exécuté.

## Détection précoce et réponses tardives (complément)

L'onboarding écoute l'événement d'invalidation locale `myrte:offline-queue-changed` (même origine, même onglet ou BroadcastChannel) ainsi que le retour du focus. Il attend l'achèvement d'une éventuelle sauvegarde **de son propre onglet** avant de comparer le jeton de révision afin de ne pas créer de faux conflit sur sa propre écriture. Si la révision a changé, le formulaire signale immédiatement le conflit et suspend les actions. Une lecture IndexedDB impossible ne se fait pas passer pour un conflit ; elle est signalée comme indisponibilité du stockage.

Si le compte a changé, si une purge locale a commencé ou si un conflit apparaît pendant le RPC `complete_onboarding`, le retour asynchrone ne peut plus nettoyer les brouillons du nouveau contexte ni déclencher une navigation fondée sur l'ancien compte. Ce garde-fou client ne remplace pas la vérification de session et des droits côté Supabase.

Le scénario `onboarding-draft-multitab.spec.ts` demande désormais explicitement une alerte **avant toute interaction de l'onglet périmé**, en plus du test de sauvegarde refusée. Codex doit vérifier cette chronologie et l'ordre des événements sur Chromium, Firefox et WebKit, et simuler une réponse serveur tardive après changement d'identité.

## Complément — garde d'accès, catalogue et formulaire limités au compte actif

Le garde `RequireOnboardingComplete` / `RequireOnboardingPending` dépend maintenant de `user.id`, et son résultat est accompagné de cet identifiant. Lors d'un changement de compte, le rendu masque **immédiatement** le statut terminé/en attente de l'ancien compte (avant le prochain effet React). Une réponse réseau tardive n'autorise pas le nouveau compte à utiliser le statut de l'ancien. Le helper pur et ses tests sont dans `auth/onboarding-gate-state.ts` et `auth/onboarding-gate-state.test.ts`.

Le catalogue `getSystemAndOwnActivityTypes` pouvant inclure des activités personnelles, ses lignes, son erreur et son statut sont eux aussi liés à `user.id`. Les réponses tardives d'une requête appartenant à un autre compte ne réapparaissent pas sur l'écran. Helper/tests : `onboarding/activity-catalog-state.ts` et `activity-catalog-state.test.ts`.

Le formulaire local est masqué dès que l'identité change, même si React n'a pas encore relancé la récupération IndexedDB. Helper/test : `isOnboardingDraftVisible` dans `onboarding/draft.ts`. Les boutons et la sauvegarde différée utilisent la même règle.

En présence de deux onglets, le brouillon écoute uniquement un signal fixe de changement local et le retour du focus, rejoint sa propre file de sauvegarde avant de comparer les révisions et affiche le conflit **avant** que la seconde page écrase une donnée. Une copie récupérée doit encore posséder sa révision au terme du rechargement, faute de quoi le conflit reste bloquant. Après un RPC de complétion, la réponse d'un ancien compte ou d'une session purgée ne provoque plus d'effacement ou de navigation.

Toutes les sauvegardes, y compris celle déclenchée par `Continuer`, utilisent la **même file séquentielle** `writeQueueRef`, afin que l'invalidation de son propre onglet ne soit pas prise pour un conflit inter-onglets.

### Recette complémentaire pour Codex

1. Exécuter les tests unitaires `onboarding-gate-state.test.ts`, `activity-catalog-state.test.ts` et `onboarding/draft.test.ts`.
2. Rejouer `onboarding-draft-multitab.spec.ts` et `onboarding-fast-submit-resume.spec.ts`. Vérifier explicitement l'absence de **faux conflit** après la sauvegarde déclenchée par `Continuer`.
3. Simuler une réponse tardive de `getMyProfile`, du catalogue personnalisé ou de `completeOnboarding` après changement du compte courant. Aucun ancien brouillon, activité personnalisée, message privé ou droit d'accès ne doit apparaître.
4. Vérifier les signaux BroadcastChannel et `focus` dans deux onglets, les brouillons hérités sans jeton, le mode IndexedDB indisponible et la purge en cours. Les signaux doivent demeurer sans texte, payload, ID de compte ou jeton.
5. Seul le serveur doit déterminer les droits et l'état réel de l'onboarding. Le garde React ne remplace ni les RLS ni la validation de `complete_onboarding`.

**Statut : écrit et poussé, non compilé/non exécuté.** Les essais et la gate d'audit sont confiés à Codex, l'UX/DA à Claude.
