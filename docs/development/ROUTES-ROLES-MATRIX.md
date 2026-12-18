# Matrice routes, rôles et états (base de non-régression)

Issue #21. État relevé sur `dev` au commit `30ba88a` (18/12/2026), avant la refonte en 5 onglets du CDC V2.
Source : `apps/web/src/app/router.tsx` et `apps/admin/src/app/router.tsx`. À mettre à jour dans chaque PR qui ajoute, renomme ou déplace une route.

## Règle de non-régression

Une refonte peut changer l'emplacement visuel d'un écran, jamais son garde d'accès. Chaque ligne ci-dessous doit rester vraie, ou être modifiée explicitement dans la PR avec sa raison. L'accès direct par URL doit rester testé.

## apps/web

Gardes : **P** public, **A** `RequireAuth` (session), **OP** `RequireOnboardingPending` (profil à compléter), **OC** `RequireOnboardingComplete` (profil complet).

| Route                                                                     | Page                             | Garde  | Comportement attendu hors garde                                                         |
| ------------------------------------------------------------------------- | -------------------------------- | ------ | --------------------------------------------------------------------------------------- |
| `/`                                                                       | redirection                      | P      | vers `/accueil`                                                                         |
| `/connexion`, `/inscription`                                              | connexion, inscription           | P      | conserve l'invitation `/cercle#invite=…` validée (voir `auth/redirect.ts`)              |
| `/mot-de-passe-oublie`, `/nouveau-mot-de-passe`                           | réinitialisation                 | P      | —                                                                                       |
| `/onboarding`                                                             | onboarding                       | A + OP | profil déjà complet : renvoi vers la destination de retour validée (accueil par défaut) |
| `/accueil`                                                                | accueil                          | A + OC | non connecté : `/connexion` ; profil incomplet : `/onboarding`                          |
| `/semaine`                                                                | ma semaine (mode `?mode=souple`) | A + OC | idem                                                                                    |
| `/seances/spontanee`                                                      | activité spontanée               | A + OC | idem                                                                                    |
| `/seances/:sessionId`, `/seances/:sessionId/modifier`                     | détail, résultat, report         | A + OC | séance d'un autre compte : refus par RLS, jamais d'affichage                            |
| `/suivi/historique`, `/suivi/bilans`, `/suivi/tendances`                  | suivi                            | A + OC | idem                                                                                    |
| `/cercle`, `/cercle/:relationId`                                          | cercle, relation                 | A + OC | relation d'un tiers ou bloquée : refus par RLS                                          |
| `/profil`                                                                 | profil                           | A + OC | idem                                                                                    |
| `/parametres/activites`, `/confidentialite`, `/notifications`, `/donnees` | réglages                         | A + OC | idem                                                                                    |
| `/etude`                                                                  | espace Étude                     | A + OC | contenu selon l'état de participation (voir ci-dessous)                                 |
| `/aide`, `/mentions-legales`, `/confidentialite`, `/cgu`                  | pages publiques                  | P      | accessibles connecté ou non                                                             |
| `*`                                                                       | introuvable                      | P      | —                                                                                       |

États de données à conserver : compte nouveau (sans séance), onboarding incomplet puis repris (brouillon local), hors ligne (file d'attente et brouillons), participant à l'étude (inscrit, retiré, étapes disponibles ou à venir), relation (en attente, acceptée, bloquée).

## apps/admin

Toutes les routes passent par `AdminAal2Gate` (session + MFA niveau 2). Hors de ce garde, seules `/connexion` et `/mfa` sont accessibles.

| Route                                                                                 | Rôle exigé                                                  |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `/`                                                                                   | tout admin AAL2 (`RoleAwareHome` oriente selon le rôle)     |
| `/participants`, `/participants/:participantCode`, `/h1`, `/h2`, `/etude`, `/exports` | `researcher_admin`                                          |
| `/technique`                                                                          | `technical_admin`                                           |
| `/retours`                                                                            | `researcher_admin` ou `technical_admin` (lien masqué sinon) |
| `/parametres`                                                                         | tout admin AAL2                                             |

Points à surveiller : `/retours` n'a pas d'`AdminRoleGate` dans le routeur, seul le lien est masqué (le contrôle réel doit être côté RLS, à confirmer par un test négatif) ; les vues chercheur ne montrent que des identifiants pseudonymisés (`P01`…).

## À ajouter par la refonte V2

Les 5 onglets (Aujourd'hui, Cercle & Défis, Bilan, Parcours, Profil) doivent garder toutes les routes ci-dessus joignables, soit directement, soit par redirection documentée. Les nouvelles routes (défis, posts, objectifs, « Bug ou idée ? ») s'ajoutent ici avec leur garde.
