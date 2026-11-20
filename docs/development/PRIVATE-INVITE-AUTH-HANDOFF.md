# Myrte — invitation privée à travers l'authentification et l'onboarding

**Date :** 15 octobre 2026. **Statut :** code et tests écrits sur `dev`, non exécutés ; pas de refonte graphique ni de merge `main`.

## Problème corrigé

L'entrée `/cercle#invite=<token>` perdait son fragment lors du renvoi vers `/connexion` : le garde Auth conservait seulement `pathname`. L'utilisateur pouvait ensuite devoir passer par l'onboarding, qui terminait systématiquement à `/accueil`. Le code était ainsi perdu alors que l'invitation avait été reçue correctement.

## Flux désormais codé

1. `RequireAuth` mémorise dans l'**état de navigation**, pour ce navigateur, le chemin de retour validé par `auth/redirect.ts` (pas de token en paramètre de requête).
2. `SignInPage` revient vers la destination sûre après connexion, ou la transmet à `SignUpPage` lors du changement de formulaire.
3. `RequireOnboardingComplete` transfère l'intention à `/onboarding` si le profil n'est pas encore configuré.
4. `OnboardingPage` ne retourne plus forcément à `/accueil` : elle restitue uniquement une destination **relative et validée** après réussite RPC.
5. `CirclePage` récupère le token issu du fragment URL dans son formulaire contrôlé, puis remplace l'URL en supprimant le fragment. **Aucun RPC d'acceptation n'est lancé automatiquement.**

`auth/redirect.ts` refuse les URL externes/protocol-relative, les chemins d'auth publics, les backslashes et les secrets de recherche arbitraires. Il conserve seulement un token `#invite=` valable sur `/cercle` ou le mode fonctionnel `/semaine?mode=souple`. Le serveur conserve toutes ses validations d'amitié, d'invitation unique et de blocage.

## Limites intentionnelles

- Le code d'invitation n'est **pas stocké** en clair dans `localStorage`, IndexedDB, un cookie ou les logs. Il transite temporairement par l'historique d'état React Router du navigateur.
- Si la confirmation par courriel se produit dans un **nouvel onglet**, le contexte de navigation ne peut pas être garanti. La page d'inscription recommande d'ouvrir à nouveau le lien reçu ; cela ne doit pas être présenté comme un parcours toujours automatique.
- Si un utilisateur quitte volontairement le parcours ou recommence la navigation dans une autre session, il peut avoir à reprendre son lien d'invitation.
- Le code ne doit pas être copié dans un rapport de diagnostic, une télémétrie ou une capture partageable.

## Tests écrits pour Codex

- `apps/web/src/auth/redirect.test.ts` : URLs sûres, préservation d'un code de 64 caractères hexadécimaux, rejet des redirections externes, suppression des fragments et paramètres inconnus.
- `tests/e2e/circle-invite-entry.spec.ts` : utilisateur déconnecté, connexion et préremplissage du code sans acceptation ; simulation d'onboarding encore en attente et de sa réussite sans modifier les données serveur ; passage vers l'inscription avec contexte préservé.
- `apps/web/src/lib/friend-invite.test.ts` : validation du format.
- `tests/e2e/circle-invite-safety.spec.ts` : acceptation explicite, réponse réseau incertaine, absence de création automatique de deuxième invitation.

**Revue attendue :** Codex doit exécuter TypeScript/Vitest/Playwright, étudier les changements de session, la navigation directe en navigateur vierge, la confirmation email dans un autre onglet et les navigateurs courants. Claude pourra ensuite réorganiser le parcours de façon accessible sans perdre la décision volontaire d'acceptation.

**Issue liée :** #12 et #17. Aucune limite de fréquence sociale ni suppression de données personnelles n'a été ajoutée dans ce lot.
