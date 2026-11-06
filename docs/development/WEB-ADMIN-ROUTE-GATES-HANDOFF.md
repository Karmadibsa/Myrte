# Myrte — matrice des routes Web/Admin et de leurs garde-fous

**16 octobre 2026 — inventaire statique sur `dev`.** Contrat fonctionnel **à vérifier par Codex**, pas une preuve de tests verts ni un audit exhaustif des RPC SQL. La DA, la mise en page, les libellés et l'architecture visuelle restent à challenger par Claude après validation technique. Conserver les parcours existants sauf décision produit explicite et justifiée.

## Sources de vérité

- `apps/web/src/app/router.tsx`, `auth/RequireAuth.tsx`, `auth/OnboardingGate.tsx`, `auth/AuthProvider.tsx`, `auth/redirect.ts`.
- `apps/admin/src/app/router.tsx`, `auth/AdminAal2Gate.tsx`, `pages/MfaPage.tsx`, `auth/AuthProvider.tsx`.
- La garde UI n'autorise **aucune** lecture ni mutation serveur à elle seule : Supabase Auth, RLS, GRANT et chaque RPC de vérification restent les frontières d'autorisation.

## Web — routes

| URL / famille                  | Usage                                                   | Condition UI en code                                                                                       |
| ------------------------------ | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `/`                            | Entrée → accueil                                        | Redirection vers `/accueil`, puis gardes de cette route                                                    |
| `/connexion`                   | Connexion                                               | Publique                                                                                                   |
| `/inscription`                 | Création du compte                                      | Publique                                                                                                   |
| `/mot-de-passe-oublie`         | Demande de récupération                                 | Publique                                                                                                   |
| `/nouveau-mot-de-passe`        | Nouveau mot de passe                                    | Publique ; opération Auth à autoriser côté Supabase                                                        |
| `/aide`                        | Aide fonctionnelle                                      | Publique **dans le routeur**, même si le lien de navigation est montré seulement après Auth                |
| `*` (adresse Web inconnue)     | Message neutre « Page introuvable », liens Accueil/Aide | Dans `Shell`, sans donnée privée ni erreur développeur ; les destinations normales conservent leurs gardes |
| `/onboarding`                  | Première configuration                                  | Auth obligatoire, profil `pending` ; redirection si déjà terminé                                           |
| `/accueil`                     | Actions utiles/résumé                                   | Auth et onboarding terminé                                                                                 |
| `/semaine`                     | Séances prévues, mode souple                            | Auth et onboarding terminé                                                                                 |
| `/seances/spontanee`           | Activité non prévue                                     | Auth et onboarding terminé                                                                                 |
| `/seances/:sessionId`          | Détail + résultat                                       | Auth et onboarding terminé ; ownership côté RLS/RPC à contrôler                                            |
| `/seances/:sessionId/modifier` | Modifier/déplacer/supprimer                             | Auth et onboarding terminé ; édition serveur/concurrence à contrôler                                       |
| `/suivi/historique`            | Historique                                              | Auth et onboarding terminé                                                                                 |
| `/suivi/bilans`                | Bilans hebdomadaires                                    | Auth et onboarding terminé                                                                                 |
| `/suivi/tendances`             | Tendances explicables                                   | Auth et onboarding terminé                                                                                 |
| `/cercle`                      | Cercle et invitations                                   | Auth et onboarding terminé ; relations/permissions côté serveur                                            |
| `/cercle/:relationId`          | Relation sociale                                        | Auth et onboarding terminé ; autorisation relationnelle côté RPC                                           |
| `/profil`                      | Profil et déconnexion                                   | Auth et onboarding terminé                                                                                 |
| `/parametres/activites`        | Activités personnelles                                  | Auth et onboarding terminé                                                                                 |
| `/parametres/confidentialite`  | Permissions de partage                                  | Auth et onboarding terminé                                                                                 |
| `/parametres/notifications`    | Préférences de notification                             | Auth et onboarding terminé                                                                                 |
| `/parametres/donnees`          | Exports et copies locales                               | Auth et onboarding terminé                                                                                 |
| `/etude`                       | Contexte et retrait de l'étude                          | Auth et onboarding terminé                                                                                 |

**Règles et cas d'erreur du garde :**

- `RequireAuth` affiche un chargement avant de choisir ; utilisateur absent → `/connexion`. Le chemin de retour est normalisé par `safePostAuthDestination`, qui refuse URL externes, chemins `//`, backslashes, fragments arbitraires et paramètres inconnus. Exceptions autorisées : jeton d'invitation normalisé sous `/cercle#invite=...` et `/semaine?mode=souple`.
- `RequireOnboardingComplete` : profil en attente → `/onboarding` et conservation d'un retour interne sûr ; profil complet → route demandée. `RequireOnboardingPending` fait l'inverse.
- Une erreur de lecture de profil → **message sûr + action Réessayer**, sans franchissement du garde. Contrôler particulièrement URL saisie manuellement, rechargement, expiration Auth, panne réseau et changement de compte.
- `AppNavigation` masque le menu si non connecté et sur les pages d'identification/onboarding. Le fait qu'un lien soit caché ne constitue **pas** un contrôle d'accès.
- `Shell` embarque les notifications de synchronisation et de mise à jour PWA ; ces éléments doivent rester compatibles avec la navigation directe, la suspension Auth et les brouillons hors ligne.

## Administration — routes

| URL                              | Usage                                                      | Condition UI en code                                                                                               |
| -------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `/connexion`                     | Connexion admin                                            | Page publique                                                                                                      |
| `/mfa`                           | Enrôler/vérifier TOTP                                      | Page hors `AdminAal2Gate`, mais `MfaPage` exige une session Auth ; rôle admin encore non attesté dans ce composant |
| `/`                              | Accueil par rôle                                           | Session + AAL2 + au moins un rôle admin ; priorité `researcher_admin` pour l'accueil recherche, sinon technique    |
| `/participants`                  | Participants pseudonymisés                                 | AAL2 + `researcher_admin`                                                                                          |
| `/participants/:participantCode` | Fiche participant                                          | AAL2 + `researcher_admin` + contrôles de lecture serveur                                                           |
| `/h1`                            | Hypothèse H1                                               | AAL2 + `researcher_admin`                                                                                          |
| `/h2`                            | Hypothèse H2                                               | AAL2 + `researcher_admin`                                                                                          |
| `/etude`                         | Vue étude                                                  | AAL2 + `researcher_admin`                                                                                          |
| `/exports`                       | Exports de recherche                                       | AAL2 + `researcher_admin` ; permissions RPC/exports à recetter                                                     |
| `/technique`                     | Surface technique                                          | AAL2 + `technical_admin`                                                                                           |
| `/parametres`                    | Paramètres admin                                           | AAL2 + **au moins un rôle admin**, sans gate de rôle supplémentaire                                                |
| `*` (adresse Admin inconnue)     | Message neutre « Page introuvable », retour vers l'accueil | **Sous** `AdminAal2Gate` : Auth, AAL2 et rôle admin d'abord                                                        |

**Règles du garde admin :**

- `AdminAal2Gate` vérifie d'abord la session, puis l'assurance `aal2`, puis récupère les rôles effectifs. Si AAL1 → `/mfa` ; aucun rôle → refus, lecture rôles/MFA en erreur → refus, sans déverrouillage par la seule UI.
- `AdminRoleGate` redirige vers `/` en l'absence du rôle exigé. Aucun lien de navigation caché ne remplace cette restriction, ni une RLS serveur.
- `/mfa` demande Auth mais n'impose pas un rôle administrateur dans le composant : **point de revue** (expérience et surface MFA) pour Codex, à ne pas traiter comme privilège administrateur accordé.
- Un compte avec les deux rôles peut accéder à toutes les surfaces prévues, sous réserve de ses permissions serveur. Le comportement admin en cas d'expiration du facteur doit être confronté aux RPC sensibles réellement utilisés.

## Matrice d'états à conserver dans tous les parcours critiques

| État                          | Contrat de non-régression                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| Initial / en chargement       | Ne pas présenter « aucune donnée » tant qu'une lecture non terminée/échouée ne le prouve pas      |
| Vide confirmé                 | Afficher une action utile, sans induire une absence de droit ou un problème réseau                |
| Données accessibles           | N'exposer que ce que l'utilisateur, la relation ou le rôle peut lire                              |
| Hors ligne                    | Préserver le brouillon si stockage disponible ; ne pas annoncer « synchronisé » sans reçu serveur |
| Conflit de version            | Ne pas écraser la copie locale/serveur ; action de reprise explicite                              |
| Réponse d'écriture incertaine | Vérification en lecture seule possible, aucune réémission implicite ni suppression automatique    |
| Auth changée/expirée          | Suspendre anciennes lectures et actions ; ne pas présenter un autre compte pendant une purge      |
| Permission refusée            | Message neutre, sans présence/identité d'un tiers ni détail interne                               |
| Erreur technique              | Message public sûr, récupération si possible ; pas de SQL, clé, token ni trace dans l'UI          |
| Chargement de la nouvelle PWA | Pas d'activation silencieuse pendant une saisie en cours                                          |

## Critères de gel Codex (preuves à produire)

1. Construire un test d'accès direct pour **chaque famille** Web/Admin, avec et sans Auth et pour profils `pending`/`complete`, AAL1/AAL2, rôles `researcher_admin`/`technical_admin`/aucun.
2. Tester un identifiant de séance/relation/participant non autorisé et un export interdit : **refus serveur** démontré, pas seulement redirection visuelle.
3. Vérifier liens de retour sans open redirect, jeton privé de cercle, rafraîchissement de page, compte changé pendant un chargement, fermeture d'onglet et routes inconnues : `tests/e2e/unknown-route.spec.ts` et `tests/e2e-admin/admin-unknown-route.spec.ts` préparés **sans exécution**. Les 404 Web sont publics et génériques ; les 404 Admin restent derrière AAL2 et les rôles.
4. Mapper par écran les SELECT et RPC effectifs, puis vérifier GRANT/RLS/politiques SQL correspondants dans la base générée (ne pas déduire les permissions serveur de cette matrice de routes).
5. Documenter code SHA, commandes, comptes **synthétiques** et verdicts ; laisser toute gate non exécutée ouverte.

## Transmission Claude

La présente matrice fixe le **périmètre fonctionnel** à conserver, pas son expression graphique. Claude pourra critiquer la hiérarchie, l'accès mobile, l'onboarding, la navigation ou l'emplacement des permissions, proposer des alternatives justifiées et refondre les écrans sans supprimer les gardes Auth/AAL2/RLS, les états d'erreur, les confirmations de suppression et les protections d'idempotence.
