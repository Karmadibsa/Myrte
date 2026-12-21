# Garder une interface de qualité après chaque changement

Ces contrôles tournent sur chaque PR vers `dev` et après chaque fusion (workflow `E2E`). Ils portent sur la vraie version de production de `apps/web`, avec un compte fictif, et n'écrivent rien en base.

## Ce qui est vérifié

31 écrans, sur téléphone (390 px) et ordinateur (1280 px), en clair et en sombre : `pnpm test:e2e:qualite`.

| Contrôle                                                  | Bloque la PR si                                                      |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| Accessibilité (axe : contrastes, libellés, titres, rôles) | un défaut apparaît                                                   |
| Zones à toucher (téléphone)                               | une zone fait moins de 44 × 44 px, hors lien dans une phrase         |
| Largeur                                                   | la page dépasse à 390, 1280 ou 320 px (zoom à 400 %)                 |
| Focus clavier                                             | un élément atteint avec Tab n'a aucun repère visible                 |
| Émojis                                                    | un émoji est affiché ou lu par un lecteur d'écran                    |
| Erreurs                                                   | le navigateur signale une erreur                                     |
| Stabilité au chargement (CLS)                             | jamais : signalé dès 0,1, car la valeur varie d'un passage à l'autre |
| Nouvel écran                                              | il est au routeur mais pas dans `tests/qualite/ecrans.ts`            |

Performance :

- **Poids du premier chargement** (`scripts/check-bundle-budget.mjs`, workflow `CI`) : plafond de 230 Ko gzippés, scripts et styles compris (220 mesurés le 21/12/2026). L'objectif du cahier des charges (§11.5) est 150 Ko de JavaScript ; on en est à 193. Le plafond ne doit que baisser. Le reste vient surtout de React, du routeur, de l'authentification Supabase et de Dexie (base hors ligne, liée à l'effacement des données à la déconnexion). zod et les règles de validation ne doivent pas revenir dans le premier chargement : un écran d'entrée utilise `signInProblem` et `isEmailAddress`.
- **Lighthouse** sur la connexion et la bienvenue (en profil téléphone, il voit l'écran « Installer Myrte »), médiane de 3 passages : `pnpm audit:lighthouse <dist>`. Accessibilité 100 et bonnes pratiques 95 obligatoires. Performance visée 90, bloquante sous 70 seulement, car la vitesse dépend de la machine.

## Quand un contrôle échoue

1. Lire le message : il donne l'écran, le format et l'élément.
2. Corriger. Si la correction appartient à un autre chantier en cours, ajouter une ligne datée dans `tests/qualite/defauts-connus.ts`. Cette liste doit seulement raccourcir.
3. Ne pas désactiver le contrôle.

## Voir les écrans

Chaque passage publie `captures-ecrans` (124 images et les rapports Lighthouse) en bas de la page du workflow, pendant 7 jours. Utile pour relire une refonte sans lancer l'appli.

La comparaison automatique d'images n'est pas activée : elle échouerait à chaque PR tant que les écrans sont en refonte. À ajouter une fois les écrans stabilisés.

## Ce que ces tests ne voient pas

VoiceOver, TalkBack et la compréhension réelle restent à vérifier à la main (issue #95). Les écrans d'arrivée (`/onboarding`, `/bienvenue/etude`, `/etude/questionnaire`) et la fiche d'un ami dépendent d'un état de compte : ils ne sont couverts que par les tests de `tests/e2e`.
