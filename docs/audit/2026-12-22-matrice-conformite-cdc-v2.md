# Matrice de conformité au Cahier des Charges V2 (22/12/2026)

Comparaison ligne à ligne de `docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md` avec l'application (`apps/web`) et l'admin (`apps/admin`) dans `dev` au commit `e7f1530`. Elle remplace la matrice du 18/12.

**Méthode.** La question posée à chaque ligne est : « qu'est-ce qu'une personne peut vraiment faire à l'écran ? ». Une fonction présente en base mais sans bouton est donc « Partiel » ou « Absent ». Les écrans ont été ouverts en 390 × 844 avec les données de démonstration, puis le code et les fonctions SQL ont été lus. Les suites de tests n'ont pas été relancées pour ce contrôle. Quand une décision d'Axel remplace le CDC, c'est elle qui sert de référence.

**États.** **Livré** : faisable à l'écran. **Partiel** : une partie manque, elle est nommée. **Absent** : rien à l'écran. **Remplacé** : une décision ultérieure prévaut.

La colonne « Suite » dit quel chantier prend l'écart. Les numéros sont ceux des migrations réservées.

## Objectifs, sports et semaine-type (CDC §2 à §4)

| §     | Exigence                                                    | État     | Preuve ou manque                                                                                                     | Suite  |
| ----- | ----------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------- | ------ |
| 2     | Trois catégories d'objectifs, repère sur 10                 | Livré    | `GoalsPage.tsx`, migration `0103`                                                                                    |        |
| 2     | Idées d'objectifs par sport                                 | Livré    | `SPORT_IDEAS` : six sports, et une idée en heures                                                                    |        |
| 2     | Trois modes d'échéance                                      | Livré    | `deadline_mode`, `flexible_period`, `due_on`                                                                         |        |
| 2     | Poids et mensurations                                       | Remplacé | Poids seul, sous consentement séparé (décision du 19/12) : `BodyMetricsPage.tsx`, `0123`                             |        |
| 3     | Les sept sports                                             | Livré    | 12 activités système, dont le trail (`0152`) ; les sports créés suivent « Autre »                                    |        |
| 3     | Étiquettes de séance (EF, fractionné, sortie longue…)       | Livré    | `src/labels`, `0152` : sur une séance et sur un créneau de la semaine-type                                           |        |
| 3     | Étiquettes personnalisées                                   | Livré    | Créées dans les réglages, posées avec les étiquettes du sport ; vue du chercheur dans `0145`                         |        |
| 3     | Mesures par sport (km, D+/D−, longueurs)                    | Partiel  | Kilomètres, D+ et D− livrés ; la natation se saisit en kilomètres, pas en longueurs                                  | Mineur |
| 3     | « Avec qui ? »                                              | Livré    | `CompanyPills.tsx`, `0132`, `0133`                                                                                   |        |
| 3, 12 | Fiches « Comprendre »                                       | Livré    | `src/understand`                                                                                                     |        |
| 4.1   | Semaine-type (jours fixes ou flottants)                     | Livré    | `RoutinePanel.tsx`, `SlotEditor.tsx`, migration 0143                                                                 |        |
| 4.1   | Plan de secours préparé à l'avance                          | Livré    | Saisi avec le créneau (`SlotEditor.tsx`), repris par `HomePlanBCard.tsx`                                             |        |
| 4.2   | Repères relatifs (au réveil, pause midi, après le travail…) | Livré    | `day-moments.ts`, `SlotEditor.tsx`, migration 0143                                                                   |        |
| 4.3   | « Fait comme prévu » en un geste, adapté, décalé, annulé    | Livré    | `SessionPage.tsx`, `session-lifecycle.spec.ts`, `session-results.spec.ts`                                            |        |
| 4.3   | « J'ai fait plus » et « Repos choisi »                      | Livré    | `SessionPage.tsx`, migration 0141 ; mise à jour de la semaine-type proposée : `KeepMore.tsx`                         |        |
| 4.3   | Ressenti de −5 à +5, conditions du jour                     | Livré    | `MeasuresAfterResult.tsx`, `0121`, `0138`                                                                            |        |
| 4.3   | Coup de mou                                                 | Livré    | Demande, réponses et huit encouragements tout prêts, dont trois pour alléger, décaler ou se reposer (`0150`, `0156`) |        |

## Social (CDC §5, §8.3, §8.4 et §10)

| §         | Exigence                                    | État  | Preuve ou manque                                                                                                                           | Suite |
| --------- | ------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| 5.1       | Amis et relation réciproque                 | Livré | `CirclePage.tsx`, `friendship-lifecycle.spec.ts`                                                                                           |       |
| 5.1       | Ami proche mutuel                           | Livré | Accord des deux personnes, arrêt pour les deux                                                                                             | 0149  |
| 5.2       | Cartes à partager, photos WebP de 100 Ko    | Livré | `src/share`, `0126`                                                                                                                        |       |
| 5.2, 10.3 | Publications et commentaires en trois modes | Livré | Création, visibilité, réactions, correction et suppression : `PostCard.tsx`, `PostReactions.tsx`                                           | 0149  |
| 5.3       | Six formats de défis, plafonds 110 et 115 % | Livré | `0128`, `0130`, `circle-challenges.spec.ts`                                                                                                |       |
| 5.3       | Équipes équilibrées                         | Livré | `TeamBalance.tsx`, `0156` : la personne qui crée le défi reçoit une proposition (effectif, contrats, avec ou contre ses proches) et décide |       |
| 5.3       | Sorties par ville et rayon, sans GPS        | Livré | Recherche (`0127`, `0131`) ; « Je participe » ajoute un créneau à la semaine-type, retiré si on quitte la sortie                           | 0150  |
| 10.1      | Cycle de vie d'un défi ou d'une sortie      | Livré | Départ et durée au choix, annulation avec « Annuler » : `ChallengeForm.tsx`, `ChallengesTab.tsx`, `OutingsTab.tsx`                         |       |
| 8.3       | Lien, code et e-mail d'invitation           | Livré | `InviteByEmail.tsx`, `circle-invite-entry.spec.ts`                                                                                         |       |
| 8.3       | Recherche par nom, QR code, amis en commun  | Livré | Recherche et amis en commun limités à ceux qui l'ont accepté (décision du 22/12) ; code QR personnel                                       | 0150  |
| 8.4       | Visibilité par publication                  | Livré | Trois niveaux dans le fil                                                                                                                  |       |
| 8.4       | Visibilité par séance                       | Livré | `SessionAudience.tsx`, `0156` : privé, amis proches ou tous les amis ; sans choix, les réglages généraux s'appliquent                      |       |
| 8.4       | Visibilité par objectif                     | Livré | `GoalEdit.tsx`, `FriendGoals.tsx`, `0153` ; privé par défaut                                                                               |       |

## Étude et questionnaires (CDC §6)

| §        | Exigence                                       | État  | Preuve ou manque                                                                                          | Suite                  |
| -------- | ---------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------- | ---------------------- |
| 6.1      | Questionnaires J0, J14, J28, J42+ et volet E   | Livré | `src/study`, `0104`, `0121`, `study-questionnaire.spec.ts`                                                |                        |
| 6.1      | Notes sur les objectifs (B2 et B3) dès J0      | Livré | Au moins un objectif est demandé avant le questionnaire d'arrivée, `GoalFirst.tsx` ; questions inchangées | Décision d'Axel, 22/12 |
| 6.2      | Fenêtres souples et report au lendemain        | Livré | `study_due_questionnaire`, reports                                                                        |                        |
| 6.2, 9.2 | Double consentement, app utilisable sans étude | Livré | `StudyEnrollment.tsx`, `onboarding-study-first.spec.ts`                                                   |                        |
| 9.2      | Notice et accords avant le questionnaire       | Livré | Notice en quatre écrans                                                                                   |                        |

## Bilan, chiffres et cas particuliers (CDC §7, §8 et §13)

| §        | Exigence                                         | État  | Preuve ou manque                                                                      | Suite |
| -------- | ------------------------------------------------ | ----- | ------------------------------------------------------------------------------------- | ----- |
| 7.1, 9.4 | Cartes de chiffres (régularité, volumes, social) | Livré | `KeyFigures.tsx`, migrations 0151 et 0152 (dénivelé)                                  |       |
| 13.1     | Sankey du prévu au réalisé                       | Livré | `SessionFlowSankey.tsx`                                                               |       |
| 13.2     | Barres des quatre semaines                       | Livré | `WeeklyBars.tsx`, repère de la semaine prévue et part du Plan B                       |       |
| 13.2     | Courbes des objectifs                            | Livré | `GoalCurve.tsx`                                                                       |       |
| 13.2     | Comparaison solo, à deux, en groupe              | Livré | `CompanyCompare.tsx`, part des séances prévues tenues                                 |       |
| 8.1      | Semaine en pause ou allégée                      | Livré | `WeekAdjust.tsx`, `WeekAdjustSheet.tsx`, migration 0143                               |       |
| 8.2      | Rattrapage et séance bonus                       | Livré | Lien « Noter » de l'accueil, `SpontaneousSessionPage.tsx`                             |       |
| 8.2      | Remplacer une séance prévue par une autre        | Livré | « À la place d’une séance prévue ? » dans l’activité spontanée : `ReplacePlanned.tsx` |       |
| 8.5      | Notifications sobres, heures calmes              | Livré | `NotificationSettingsPage.tsx`                                                        |       |

## Admin chercheur (CDC §7.2)

| §   | Exigence                                              | État  | Preuve ou manque                                                        | Suite |
| --- | ----------------------------------------------------- | ----- | ----------------------------------------------------------------------- | ----- |
| 7.2 | Entonnoir, H1 en quatre catégories, H2 par mécanisme  | Livré | `FunnelPage.tsx`, `H1Page.tsx`, `H2Page.tsx`                            | 0151  |
| 7.2 | Sankey de groupe, trajectoires des objectifs, exports | Livré | `ParcoursPage.tsx`, `ExportsPage.tsx`                                   |       |
| 7.2 | Modération, tri des retours, liste d'attente          | Livré | `ModerationPage.tsx`, `FeedbackTriagePage.tsx`, `WaitlistPage.tsx`      |       |
| 7.2 | Adhérence selon solo, à deux ou en groupe             | Livré | `CompanySection.tsx`                                                    | 0146  |
| 7.2 | Étiquettes et sports créés par les participants       | Livré | Nom visible dès trois participants consentants : `admin-labels-view.ts` | 0145  |

## Identité, accès, qualité et exploitation (CDC §9 à §12, §14 à §16)

| §    | Exigence                                          | État    | Preuve ou manque                                                                                                | Suite                   |
| ---- | ------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 9.1  | Prénom et nom, pseudonymes à l'export             | Partiel | Pseudonymes livrés ; le champ demandé est « Nom ou pseudo »                                                     | À garder (minimisation) |
| 9.3  | Aucun émoji, icônes SVG                           | Livré   | `scripts/static-audit.mjs`, `@myrte/ui`                                                                         |                         |
| 9.4  | Cinq onglets                                      | Livré   | `AppNavigation.tsx`                                                                                             |                         |
| 9.4  | Activité des amis proches sur l'accueil           | Livré   | Activité du jour selon leur partage, réponse à un Coup de mou en un geste                                       | 0150                    |
| 10.2 | Mode hors ligne, mot de passe oublié              | Livré   | `src/offline`, suites `offline-*.spec.ts`                                                                       |                         |
| 11.2 | Accessibilité                                     | Partiel | Contrôles automatiques (`tests/qualite`) ; pas de revue au lecteur d'écran                                      | Fil tests               |
| 11.3 | Modifier un objectif                              | Livré   | `GoalEdit.tsx`, `0153` : but, échéance, visibilité ; intitulé figé dès la première valeur                       |                         |
| 11.4 | Règles d'accès par ligne                          | Livré   | `supabase/tests`                                                                                                |                         |
| 11.5 | Premier chargement sous 150 Ko, listes par 15     | Partiel | Listes par 15 livrées ; budget de la CI à 270 Ko                                                                | PR 174                  |
| 11.5 | Export, suppression du compte, retrait de l'étude | Livré   | `DataSettingsPage.tsx`, `0111`, `0129`                                                                          |                         |
| 11.5 | Suppressions automatiques aux échéances           | Livré   | `0142` (comptes inactifs et données d'étude) ; à activer en production sur demande                              |                         |
| 11.5 | AIPD                                              | Partiel | `docs/legal/aipd.md` rédigée, pas encore validée                                                                | Axel                    |
| 12   | Divulgation progressive, dix règles UX            | Livré   | Refonte du 21/12                                                                                                |                         |
| 14   | « Bug ou idée ? » avec choix d'un élément         | Livré   | Ciblage, aperçu, envoi, gravité et « Comment reproduire ? » : `WebBugIdeaModal.tsx`                             |                         |
| 15   | Maquette, vitrine, personnages                    | Livré   | `apps/prototype`, `docs/development/MAQUETTE.md`                                                                |                         |
| 16.1 | Quatre e-mails                                    | Partiel | `supabase/functions/send-emails`, `0112` ; la planification et le service d'envoi se règlent à la mise en ligne | 0148                    |
| 16.2 | Modèles de tickets et de PR                       | Livré   | `.github`                                                                                                       |                         |

## Ce qui reste

1. Interface sociale : visibilité d'une séance précise, équilibrage proposé des équipes, plus d'encouragements tout prêts pour un Coup de mou.
2. Natation en longueurs (mineur).
3. Revue au lecteur d'écran, validation de l'AIPD par Axel, réglages d'envoi à la mise en ligne.

La matrice est mise à jour dans la PR qui comble chaque ligne.
