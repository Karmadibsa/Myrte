# Copie documentaire — Myrte — Modèle de données et règles métier — v0.1

Source modifiable : https://docs.google.com/document/d/1fiJyZyMjvPlh3CFc39WQzST6n0BzK1AKIkZSkIBVSoE/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — MODÈLE DE DONNÉES ET RÈGLES MÉTIER — v0.1


Statut : base technique avant schéma Supabase
Date : 5 octobre 2026


Objet du document


Ce document traduit le cahier des charges fonctionnel de Myrte en modèle métier exploitable avant la création du schéma SQL, des politiques RLS et du code.


Objectifs :
- représenter correctement les séances et leurs évolutions ;
- éviter les statuts ambigus ;
- définir les relations entre objets ;
- réduire la collecte aux données réellement utiles ;
- préparer la confidentialité et la sécurité côté serveur ;
- permettre l’analyse H1/H2 sans transformer Myrte en outil de surveillance ;
- garder le modèle suffisamment simple pour un MVP.


1. Principes structurants


1.1 Une séance n’est pas un simple statut


Une séance est un objet durable contenant :
- une intention / planification ;
- éventuellement des événements de planification ;
- éventuellement un résultat final ;
- éventuellement une adaptation ;
- éventuellement un contexte / raison ;
- éventuellement un ressenti ;
- éventuellement des personnes associées ;
- des règles de partage.


Une séance déplacée reste le même objet.


Exemple :
prévue mardi 18 h
→ déplacée jeudi 19 h
→ réalisée jeudi
→ durée raccourcie
→ raison principale : fatigue
→ ressenti +2.


Cette trajectoire ne doit jamais produire deux séances différentes.


1.2 Séparation planification / résultat


Deux dimensions distinctes sont conservées :


A. État de planification
- to_place
- scheduled


B. Résultat final
- completed_as_planned
- completed_adapted
- cancelled
- null tant que le résultat n’est pas renseigné.


Le déplacement n’est pas un résultat final : il est représenté par un événement de planification.


Une séance spontanée est un objet Session distinct avec origin = spontaneous et n’a pas de planification initiale artificielle.


1.3 Données minimales


Les champs facultatifs restent réellement facultatifs.


Myrte ne stocke pas dans le MVP :
- calories ;
- fréquence cardiaque ;
- puissance ;
- GPS ;
- sommeil ;
- poids ;
- données médicales ;
- métriques avancées d’entraînement.


2. Entités principales


2.1 Account


Rôle :
identité technique d’authentification.


Source :
Supabase Auth.


Ne pas dupliquer inutilement les secrets ou mots de passe en base applicative.


Champs métier associés :
- id UUID ;
- email via Auth ;
- created_at ;
- last_sign_in_at géré par Auth.


2.2 Profile


Rôle :
profil applicatif non sensible nécessaire à Myrte.


Champs :
- user_id UUID, PK/FK vers Auth ;
- display_name ;
- social_handle unique, optionnel mais recommandé pour le Cercle ;
- pas d’avatar uploadé dans le MVP ; l’interface utilise les initiales du display_name ;
- locale, défaut fr-FR ;
- timezone, défaut Europe/Paris à l’onboarding si détectée/confirmée ;
- theme_preference : system | light | dark ;
- week_starts_on : monday dans le MVP ;
- review_day_of_week ;
- review_time_local optionnel ;
- created_at ;
- updated_at.


Règles :
- aucun nom légal n’est requis pour utiliser Myrte ;
- display_name peut être un prénom ou pseudo ;
- social_handle sert uniquement à la découverte volontaire.


2.3 UserPracticeProfile


Rôle :
conserver le contexte personnel de pratique.


Champs :
- user_id ;
- current_situation ;
- why_text ;
- goal_text ;
- realistic_min_sessions_per_week ;
- normal_sessions_per_week ;
- created_at ;
- updated_at.


Règles :
- realistic_min <= normal_sessions ;
- minimum et rythme normal sont des repères, pas des quotas ;
- why_text reste privé dans le MVP ;
- les changements importants peuvent être historisés séparément.


2.4 PracticeProfileChange


Rôle :
historique léger des changements de repères.


Champs :
- id ;
- user_id ;
- field_name ;
- old_value ;
- new_value ;
- changed_at ;
- source : onboarding | settings | weekly_review | trend_adjustment.


Ne pas historiser chaque modification de texte caractère par caractère.


2.5 ActivityType


Rôle :
catalogue des activités disponibles.


Champs :
- id ;
- canonical_key ;
- label_fr ;
- supports_duration boolean ;
- supports_distance boolean ;
- is_system boolean ;
- owner_user_id nullable pour activité personnalisée ;
- is_hidden boolean pour activité personnalisée masquée ;
- created_at.


Activités système initiales :
- walking_hiking ;
- running ;
- cycling ;
- strength ;
- fitness_group ;
- swimming ;
- team_sport ;
- racket_sport ;
- dance ;
- combat_sport ;
- mobility_yoga ;
- other.


Règles :
- une activité système n’est pas supprimée ;
- masquer une activité ne détruit jamais les séances historiques ;
- une activité personnalisée appartient à un seul utilisateur.


2.6 UserActivityPreference
Rôle :
mémoriser les activités qu’un utilisateur a sélectionnées comme pratiquées ou envisagées, notamment pendant l’onboarding, sans attendre qu’une Session existe.
Champs :
- user_id ;
- activity_type_id ;
- sort_order ;
- created_at ;
- updated_at.
Règles :
- clé composite user_id + activity_type_id ;
- une préférence ne peut référencer qu’une activité système visible ou une activité personnalisée appartenant au même utilisateur ;
- cette sélection sert à simplifier les formulaires mais ne limite jamais les activités disponibles ;
- aucune donnée sociale ou médicale n’est déduite de cette sélection ;
- la sélection peut être remplacée atomiquement pendant l’onboarding ou depuis les paramètres.
3. Session — objet central


3.1 Session


Champs :
- id UUID ;
- user_id ;
- activity_type_id ;
- origin : planned | spontaneous ;
- planning_precision : datetime | date | week | null ;
- planned_date nullable ;
- planned_time nullable ;
- planned_week_start nullable ;
- planned_duration_minutes nullable ;
- planned_distance_meters nullable ;
- intention_note nullable ;
- current_planning_state : to_place | scheduled | none ;
- result_status : completed_as_planned | completed_adapted | cancelled | null ;
- actual_started_at nullable ;
- actual_duration_minutes nullable ;
- actual_distance_meters nullable ;
- actual_activity_type_id nullable ;
- created_at ;
- updated_at ;
- result_recorded_at nullable ;
- deleted_at nullable si soft-delete retenu techniquement.


Règles :
- origin = spontaneous → planning_precision = null et aucune donnée planifiée obligatoire ;
- origin = planned → activity_type_id et planning_precision obligatoires ;
- planning_precision = datetime → planned_date + planned_time requis ;
- planning_precision = date → planned_date requis, planned_time null ;
- planning_precision = week → planned_week_start requis, planned_date et planned_time null ;
- result_status null tant que le résultat final n’est pas connu ;
- cancelled n’a pas de Feeling Scale ;
- completed_* implique une activité réellement réalisée.


3.2 Pourquoi conserver activity_type_id ET actual_activity_type_id


Si la séance est adaptée et l’activité change, on doit pouvoir conserver :
- ce qui était prévu ;
- ce qui a réellement été fait.


actual_activity_type_id reste null lorsque l’activité réelle est identique à celle prévue.


4. Historique de planification


4.1 SessionPlanningEvent


Rôle :
conserver uniquement les changements de planification utiles à la compréhension.


Champs :
- id ;
- session_id ;
- user_id ;
- event_type : created | rescheduled | moved_to_unscheduled | scheduled_from_unscheduled ;
- previous_precision nullable ;
- previous_date nullable ;
- previous_time nullable ;
- previous_week_start nullable ;
- new_precision ;
- new_date nullable ;
- new_time nullable ;
- new_week_start nullable ;
- primary_reason_id nullable ;
- note nullable ;
- occurred_at.


Règles :
- ne pas créer un événement pour chaque microédition sans sens ;
- created peut être généré une seule fois ;
- rescheduled après le moment initial peut porter une raison ;
- déplacer une séance avant son moment prévu n’est pas automatiquement un « écart » H1 ;
- le moteur d’analyse distingue les changements d’organisation ordinaires et les déplacements déclarés après coup.


5. Résultat et adaptation


5.1 SessionAdaptation


Rôle :
détailler une séance completed_adapted.


Champs :
- session_id ;
- changed_duration boolean ;
- changed_distance boolean ;
- changed_activity boolean ;
- changed_timing boolean ;
- changed_perceived_intensity boolean ;
- changed_other boolean ;
- other_text nullable.


Au moins un changement doit être vrai si result_status = completed_adapted.


5.2 ReasonCatalog


Rôle :
référentiel stable des raisons.


Champs :
- id ;
- key ;
- label_fr ;
- active.


Valeurs initiales :
- schedule_time ;
- unexpected_change ;
- fatigue_energy ;
- motivation ;
- not_feeling_up_to_it ;
- weather_conditions ;
- equipment_place_transport ;
- different_opportunity_with_someone ;
- personal_choice ;
- other.


5.3 SessionReason


Rôle :
associer une ou plusieurs raisons à une séance ou à un événement de déplacement.


Champs :
- id ;
- session_id ;
- planning_event_id nullable ;
- reason_id ;
- priority : primary | secondary ;
- free_text nullable ;
- created_at.


Contraintes :
- une seule raison primary par contexte ;
- maximum 2 raisons secondary ;
- free_text facultatif ;
- une raison peut concerner le résultat final OU un événement de déplacement.


6. Ressenti


6.1 SessionFeeling


Champs :
- session_id PK ;
- feeling_score smallint ;
- recorded_at.


Contrainte :
-5 <= feeling_score <= +5.


Règles :
- seulement pour completed_as_planned, completed_adapted ou spontaneous réellement réalisé ;
- jamais pour cancelled ;
- jamais au moment d’un simple report ;
- ce score représente le ressenti global post-séance, pas l’effort.


7. Bilan hebdomadaire


7.1 WeeklyReview


Champs :
- id ;
- user_id ;
- week_start ;
- completed_at ;
- factual_snapshot JSONB ;
- helped_or_complicated_text ;
- wants_change : yes | no | unsure ;
- adjustment_summary nullable ;
- created_at ;
- updated_at.


factual_snapshot contient la photographie utilisée au moment du bilan :
- séances prévues ;
- résultats finaux ;
- événements de report ;
- séances spontanées ;
- raisons principales résumées.


Règle :
ce snapshot n’est pas recalculé a posteriori. Il représente ce que l’utilisateur a vu au moment du bilan.


7.2 WeeklyAdjustment


Champs :
- id ;
- weekly_review_id ;
- user_id ;
- adjustment_type : timing | duration | activity | realistic_min | normal_rhythm | other ;
- previous_value JSONB nullable ;
- new_value JSONB nullable ;
- free_text nullable ;
- applied_at.


L’ajustement n’est créé que si l’utilisateur choisit effectivement de changer quelque chose.


8. Tendances


8.1 Trend


Champs :
- id ;
- user_id ;
- trend_type : recurring_reason | planning_context ;
- window_start ;
- window_end ;
- generated_at ;
- status : new | viewed | relevant | not_relevant | unsure | adjusted | archived ;
- title ;
- statement ;
- evidence_summary JSONB ;
- suppressed_until nullable ;
- linked_adjustment_id nullable ;
- algorithm_version ;
- created_at ;
- updated_at.


Règles MVP :
- fenêtre 42 jours ;
- pas avant 21 jours d’usage ;
- recurring_reason : >=3 occurrences sur >=2 semaines ;
- planning_context : >=4 situations comparables et >=3 même motif ;
- evidence_summary contient numérateur, dénominateur et IDs des occurrences ;
- aucune génération opaque par IA ;
- le texte affiché doit pouvoir être reconstruit à partir des données ;
- not_relevant → suppression 6 semaines ;
- unsure → reproposition au plus tôt après 2 semaines si motif persistant.


8.2 TrendEvidence


Option recommandée plutôt que stocker uniquement des IDs dans JSONB.


Champs :
- trend_id ;
- session_id nullable ;
- planning_event_id nullable ;
- reason_id nullable ;
- evidence_type.


Cela permet une explication « Sur quoi cela repose » propre et vérifiable.


9. Social


9.1 Friendship


Champs :
- id ;
- requester_user_id ;
- addressee_user_id ;
- status : pending | accepted | declined | blocked | removed ;
- created_at ;
- accepted_at nullable ;
- ended_at nullable.


Règles :
- une relation active nécessite accepted ;
- pas de doublon de relation active entre les mêmes comptes ;
- le blocage prime sur toute permission de lecture.


9.2 CloseFriend


La notion d’Ami proche est directionnelle.


Champs :
- owner_user_id ;
- friend_user_id ;
- enabled boolean ;
- updated_at.


Exemple :
Axel peut considérer Camille comme Ami proche sans que Camille classe Axel de la même manière.


9.3 SocialDiscovery


Pas de table publique d’annuaire.


Deux mécanismes :
A. social_handle exact ;
B. invitation volontaire.


9.4 InviteToken


Champs :
- id ;
- creator_user_id ;
- token_hash ;
- expires_at ;
- max_uses ;
- used_count ;
- revoked_at nullable.


Le token brut ne doit pas être conservé si un hash suffit.


10. Partage


10.1 SharingPreset


Rôle :
réglages par défaut du propriétaire selon le niveau de relation.


Clé :
owner_user_id + audience : friend | close_friend.


Permissions booléennes possibles :
- completed_activity ;
- activity_type ;
- result_status ;
- planned_activity ;
- planned_day ;
- planned_exact_time ;
- duration_distance ;
- moved_cancelled ;
- goal_text ;
- feeling ;
- reasons.


Privé dans le MVP sans permission générale :
- why_text ;
- free_notes ;
- full_weekly_reviews ;
- full_trends.


10.2 SharingPersonOverride


Champs :
- owner_user_id ;
- viewer_user_id ;
- permission_key ;
- value boolean ;
- updated_at.


Règle :
l’override remplace le preset uniquement pour la permission concernée.


10.3 SessionSharingOverride


Champs :
- session_id ;
- viewer_user_id nullable ;
- audience nullable ;
- permission_key ;
- value ;
- updated_at.


À utiliser avec parcimonie.


Règle de résolution :
1. blocage / relation inexistante → refus ;
2. exception séance si présente ;
3. exception individuelle ;
4. preset du groupe ;
5. privé par défaut.


11. Encouragements


11.1 Encouragement


Champs :
- id ;
- sender_user_id ;
- recipient_user_id ;
- session_id nullable ;
- quick_reaction_key nullable ;


- created_at ;
- read_at nullable.


Le MVP utilise uniquement des réactions/encouragements prédéfinis. Aucun message social libre n’est stocké.


11.2 SupportRequest


Champs :
- id ;
- requester_user_id ;


- created_at ;
- closed_at nullable.


11.3 SupportRequestRecipient


Champs :
- support_request_id ;
- recipient_user_id ;
- response_type nullable ;


- responded_at nullable.


Règles :
- seuls les destinataires explicitement choisis voient la demande ;
- aucune zone de texte libre n’est associée aux encouragements ou demandes de soutien dans le MVP ;
- la réponse utilise un type/réaction prédéfini.


12. Notifications


12.1 NotificationPreference


Champs :
- user_id ;
- category ;
- enabled ;
- quiet_hours_start nullable ;
- quiet_hours_end nullable ;
- updated_at.


Catégories noyau :
- session_reminder ;
- weekly_review_reminder ;
- encouragement_received ;
- support_request_received ;
- friendship_action.


12.2 NotificationPersonPreference


Champs :
- user_id ;
- source_user_id ;
- category ;
- enabled.


À créer seulement pour les catégories sociales qui nécessitent une préférence par personne.


12.3 PushSubscription


Champs :
- id ;
- user_id ;
- endpoint ;
- p256dh ;
- auth ;
- user_agent_summary nullable ;
- created_at ;
- last_validated_at ;
- revoked_at nullable.


RLS :
un utilisateur ne voit et ne gère que ses propres souscriptions.


13. Étude


13.1 StudyParticipant


Rôle :
relier un compte à un code pseudonymisé de recherche.


Champs :
- user_id ;
- participant_code, ex. P01 ;
- study_version ;
- app_version_at_entry ;
- enrolled_at ;
- withdrawn_at nullable ;
- research_data_allowed boolean.


La table de correspondance identité réelle ↔ participant n’a pas vocation à être stockée dans l’application si elle peut rester séparée dans le dispositif de recherche.


13.2 StudyAction


Champs :
- id ;
- user_id ;
- action_type : initial_form | interview_initial | interview_mid | interview_final | other ;
- due_at nullable ;
- status : upcoming | available | completed | skipped ;
- external_url nullable ;
- completed_at nullable.


Règle :
un formulaire externe n’est marqué completed automatiquement que si Myrte dispose d’un signal fiable. Sinon confirmation explicite ou gestion manuelle côté recherche.


14. Événements d’usage utiles à l’étude


14.1 ProductEvent


Cette table n’est pas un journal exhaustif de clics.


Champs :
- id ;
- user_id ;
- participant_code nullable ;
- event_type ;
- entity_type nullable ;
- entity_id nullable ;
- occurred_at ;
- metadata JSONB limitée ;
- app_version.


Événements autorisés :
- onboarding_completed ;
- session_created ;
- session_rescheduled ;
- session_result_recorded ;
- session_adapted ;
- spontaneous_session_created ;
- weekly_review_completed ;
- trend_shown ;
- trend_marked_relevant ;
- trend_marked_not_relevant ;
- trend_marked_unsure ;
- adjustment_applied ;
- friendship_accepted ;
- encouragement_sent ;
- support_request_sent ;
- pwa_installed si détectable ;
- notifications_enabled si détectable ;
- study_action_completed uniquement si Myrte dispose d’un signal fiable ou d’une confirmation explicite.
Les événements pwa_installed, notifications_enabled et study_action_completed servent à documenter le contexte technique ou protocolaire de l’expérimentation. Ils ne doivent pas être interprétés comme des indicateurs directs de H1 ou H2.


Ne pas enregistrer :
- contenu complet des textes libres dans metadata ;
- chaque page vue ;
- chaque clic ;
- frappes clavier ;
- données de navigation sans utilité de recherche.


15. Suppression et conservation


15.1 Suppression d’une séance


L’utilisateur peut supprimer sa séance.


Les vues dérivées doivent se recalculer.


Si une tendance historique reposait sur cette séance :
- l’évidence peut devenir indisponible ;
- ne pas conserver secrètement la donnée uniquement pour préserver la tendance ;
- la tendance peut être marquée archived / incomplete selon implémentation.


15.2 Suppression d’une relation


Conséquences immédiates :
- accès futur aux données révoqué ;
- notifications sociales désactivées ;
- exceptions de partage inactives ;
- anciens encouragements peuvent rester comme traces privées minimales si nécessaire à la cohérence du compte du destinataire, sans donner accès au profil courant de l’ancien contact.


15.3 Suppression du compte


Le flux devra distinguer :
- données produit supprimables ;
- données pseudonymisées de recherche pouvant éventuellement être conservées selon le consentement et le protocole ;
- obligations de conservation éventuelles.


Cette décision doit respecter la notice participant et la politique de confidentialité finale.


16. Invariants métier critiques


I01 — Une Session appartient à un seul utilisateur.


I02 — Une séance déplacée garde le même session_id.


I03 — Un PlanningEvent ne crée jamais automatiquement une deuxième Session.


I04 — cancelled interdit SessionFeeling.


I05 — completed_adapted nécessite au moins un indicateur d’adaptation.


I06 — une séance spontanée n’a pas de planification initiale artificielle.


I07 — maximum une raison principale par contexte.


I08 — une tendance doit conserver ses preuves et sa version d’algorithme.


I09 — un contact bloqué ne peut lire aucune nouvelle donnée du bloqueur.


I10 — une permission sociale absente signifie privé.


I11 — une notification push n’accorde jamais un droit de lecture qu’un utilisateur ne possède pas déjà.


I12 — une suppression utilisateur prévaut sur le confort analytique.


I13 — les bilans historiques gardent leur snapshot d’origine.


I14 — les champs texte personnels ne sont jamais copiés dans les logs analytiques.


I15 — toute règle RLS est testée en positif ET en négatif.


17. Machine d’état principale d’une séance


Création planifiée :
NEW
→ TO_PLACE ou SCHEDULED.


Avant résultat :
TO_PLACE ↔ SCHEDULED.
SCHEDULED → SCHEDULED après modification.
SCHEDULED → TO_PLACE.
Chaque report significatif peut générer SessionPlanningEvent.


Après moment prévu :
SCHEDULED / TO_PLACE
→ RESULT_PENDING lorsque l’application considère qu’un résultat doit être renseigné.


Depuis RESULT_PENDING :
→ COMPLETED_AS_PLANNED ;
→ COMPLETED_ADAPTED ;
→ CANCELLED ;
→ RESCHEDULED, puis retour TO_PLACE ou SCHEDULED sur le même objet.


Après RESCHEDULED :
la séance revient dans le cycle de planification jusqu’à obtenir un résultat final.


Session spontanée :
SPONTANEOUS_CREATED
→ COMPLETED_SPONTANEOUS immédiatement, avec possibilité d’ajouter ensuite ressenti/durée/distance.


Correction :
un résultat peut être corrigé tant que la politique de conservation le permet.
La correction modifie le résultat courant mais peut conserver updated_at / result_recorded_at et un ProductEvent minimal si nécessaire à la recherche.


18. Cas de test métier obligatoires


Cas A
Prévu mardi 18 h → réalisé mardi → comme prévu.
Attendu : 1 Session, 0 report, 1 résultat.


Cas B
Prévu mardi → déplacé jeudi → réalisé jeudi comme prévu.
Attendu : 1 Session, 1 PlanningEvent, 1 résultat completed_as_planned.


Cas C
Prévu mardi → déplacé jeudi → réalisé jeudi avec durée réduite pour fatigue.
Attendu : 1 Session, 1 PlanningEvent, result completed_adapted, adaptation duration, reason fatigue, Feeling Scale autorisée.


Cas D
À placer dans la semaine → jamais planifié précisément → réalisé samedi spontanément mais correspondant à l’intention initiale.
Décision MVP : ne pas fusionner automatiquement. L’utilisateur doit pouvoir renseigner la séance à placer comme réalisée s’il la reconnaît comme cette intention ; sinon il peut créer une séance spontanée. Myrte ne devine pas.


Cas E
Prévu → annulé.
Attendu : result cancelled, raisons possibles, aucun feeling.


Cas F
Spontanée.
Attendu : origin spontaneous, pas de planned_date fictive, feeling possible.


Cas G
Séance supprimée après apparition dans une tendance.
Attendu : donnée supprimée selon règle utilisateur ; tendance recalculée / archivée si nécessaire.


Cas H
Ami retiré.
Attendu : aucune lecture ultérieure de données privées, même avec ancien lien direct.


Cas I
Ami proche → partage ressenti uniquement avec une personne.
Attendu : preset groupe refusé, override individuel accepté.


Cas J
Utilisateur hors ligne pendant un bilan.
Attendu : brouillon local uniquement ; aucun completed_at serveur avant synchronisation réelle.


19. Décisions encore à prendre avant SQL


Les points suivants sont techniques et peuvent être tranchés lors de la conception du schéma :
- soft delete ou hard delete selon entité ;
- matérialisation ou calcul à la volée de certains résumés ;
- utilisation de JSONB vs tables dédiées pour certains snapshots ;
- stratégie exacte de versioning du moteur de tendances ;
- durée des ProductEvent après la défense ;
- politiques précises de cascade SQL.


Ces choix ne changent pas le modèle métier présenté ici.


20. Prochaine étape


À partir de ce document :
1. dériver le schéma relationnel Supabase ;
2. définir les enums / contraintes SQL ;
3. écrire les politiques RLS ;
4. produire une matrice rôle × ressource × action ;
5. définir les fonctions serveur nécessaires ;
6. préparer les tests de sécurité et d’intégrité avant développement de l’interface.


21. Modèle d’autorisation — principes


Le contrôle d’accès doit être appliqué côté base / serveur et jamais seulement masqué dans l’interface.


Rôles fonctionnels :
- propriétaire : utilisateur auquel appartient la donnée ;
- ami accepté ;
- ami proche du point de vue du propriétaire ;
- participant à l’étude ;
- porteur de l’étude / administrateur de recherche ;
- système serveur pour les tâches planifiées.


Le statut Ami proche est directionnel et n’accorde aucun droit par lui-même : les droits effectifs proviennent des presets et overrides du propriétaire.


Principe deny-by-default :
si aucune règle n’autorise explicitement la lecture ou l’action, l’accès est refusé.


22. Matrice ressource × action — propriétaire


Profile
- lire : oui ;
- modifier : oui ;
- supprimer : via suppression de compte.


UserPracticeProfile
- lire : oui ;
- modifier : oui.


ActivityType personnalisé
- créer : oui ;
- lire : oui ;
- modifier : oui si propriétaire ;
- masquer : oui ;
- supprimer physiquement : seulement si non référencé, sinon masquer.


Session
- créer : oui ;
- lire : oui ;
- modifier : oui ;
- supprimer : oui selon politique de suppression retenue.


SessionPlanningEvent
- créer : via action métier sur une Session du propriétaire ;
- lire : oui ;
- modifier / supprimer directement : non dans l’interface courante ; les corrections passent par le service métier.


SessionAdaptation / SessionReason / SessionFeeling
- créer / lire / modifier : oui sur une Session appartenant au propriétaire ;
- suppression : via correction du résultat ou suppression de la Session.


WeeklyReview / WeeklyAdjustment
- créer / lire / modifier : oui pour le propriétaire ;
- réécriture historique importante : non après la période de correction retenue.


Trend / TrendEvidence
- lire : oui ;
- modifier : uniquement les champs d’interaction utilisateur prévus, jamais les preuves ou l’algorithme ;
- créer : système uniquement ;
- supprimer : selon suppression des données source / compte.


SharingPreset / SharingPersonOverride / SessionSharingOverride
- créer / lire / modifier / supprimer : propriétaire uniquement.


Encouragement
- créer : selon relation acceptée et règles d’interaction ;
- lire : expéditeur et destinataire ;
- modifier : non après envoi, sauf read_at côté destinataire ;
- supprimer : comportement à préciser, mais ne doit jamais réouvrir des droits de lecture sur une séance.


SupportRequest
- créer : propriétaire ;
- lire : demandeur + destinataires ;
- répondre : destinataire explicitement ciblé.


NotificationPreference / PushSubscription
- gérer : utilisateur concerné uniquement.


23. Lecture sociale — règle de résolution serveur


Une lecture sociale d’une donnée doit satisfaire toutes les conditions suivantes :


1. viewer_user_id est authentifié ;
2. viewer_user_id != owner_user_id ;
3. relation Friendship accepted entre les deux comptes ;
4. aucun blocage actif dans l’un ou l’autre sens ;
5. la catégorie demandée est partageable dans le MVP ;
6. la permission effective vaut true selon :
   a. SessionSharingOverride ;
   b. SharingPersonOverride ;
   c. SharingPreset close_friend si owner a classé viewer comme Ami proche ;
   d. SharingPreset friend ;
   e. false par défaut ;
7. la requête ne renvoie que les colonnes nécessaires à cette catégorie.


Important :
une politique RLS trop large du type « l’ami peut lire la ligne Session » serait insuffisante, car la ligne contient des champs plus sensibles que ce qui doit être partagé.


Le modèle doit donc éviter d’exposer directement les tables métier complètes aux contacts sociaux.


24. Vues / fonctions de lecture sociale recommandées


Pour réduire le risque de fuite de colonnes, les données sociales doivent être fournies via des vues ou fonctions contrôlées retournant uniquement les champs autorisés.


Exemples conceptuels :
- social_recent_activity ;
- social_planned_sessions ;
- social_session_summary ;
- social_profile_summary.


Ces sorties peuvent contenir uniquement :
- display_name / initiales dérivées côté UI ;
- activité si autorisée ;
- moment avec précision réduite selon permission ;
- résultat général si autorisé ;
- durée / distance si autorisées ;
- objectif / ressenti / raison seulement si permission explicite.


why_text, intention_note, free_text de raison et contenu complet des bilans/tendances ne doivent pas apparaître dans une vue sociale générique.


25. Blocage


Le blocage doit être représenté de manière explicite et vérifié avant toute relation ou permission.


Effets :
- aucune lecture sociale dans les deux sens ;
- aucune nouvelle demande d’Ami ;
- aucun encouragement ;
- aucune demande de soutien ;
- aucune notification sociale ;
- anciens liens directs deviennent inexploitables.


Le système ne révèle pas à la personne bloquée la raison exacte de l’indisponibilité.


26. Administrateur technique vs chercheur


Ne pas créer un rôle « admin » donnant arbitrairement accès à toutes les données personnelles dans l’interface.


Distinguer :
- administration technique : opérations serveur nécessaires au fonctionnement ;
- accès recherche : uniquement données prévues par le protocole ;
- accès utilisateur : données personnelles et sociales normales.


Le porteur du mémoire n’a pas besoin d’un écran « super-admin » permettant de lire toutes les notes, ressentis ou contenus sociaux.


Pour l’analyse de recherche, privilégier une vue pseudonymisée dédiée.


27. Vue de recherche pseudonymisée


Prévoir une vue / export recherche séparé de l’application utilisateur.


Identifiant :
- participant_code ;
- jamais e-mail dans l’export analytique courant.


Champs utiles possibles :
- dates relatives / timestamps nécessaires ;
- type d’activité ;
- précision de planification ;
- événements de report ;
- résultat final ;
- adaptation ;
- raison codée ;
- Feeling Scale ;
- bilan réalisé ;
- ajustement choisi ;
- tendance présentée et réponse ;
- encouragement / demande de soutien sous forme d’événement, sans contenu libre ;
- version de l’application.


Textes libres :
- ne pas les inclure par défaut dans l’export analytique automatisé ;
- si certains verbatims sont nécessaires pour l’analyse qualitative, les traiter via le protocole prévu et avec précaution, plutôt que les mélanger aux données structurées.


28. Services serveur nécessaires


Fonctions métier à isoler côté serveur lorsque la simple écriture CRUD serait risquée :


- accept_friend_request();
- remove_friend();
- block_user();
- resolve_social_permission();
- create_support_request();
- record_session_result();
- reschedule_session();
- generate_weekly_snapshot();
- evaluate_trends();
- schedule_due_notifications();
- delete_account_data();
- build_research_export().


Toutes ne nécessitent pas forcément une Edge Function : certaines peuvent être des fonctions Postgres transactionnelles sécurisées. Le choix dépendra de la logique et des secrets nécessaires.


29. Transactions critiques


Les opérations suivantes doivent être atomiques :


A. Renseigner une séance adaptée
- mettre à jour Session.result_status ;
- écrire SessionAdaptation ;
- écrire SessionReason ;
- écrire SessionFeeling si présent ;
- écrire ProductEvent ;
→ tout réussit ou rien n’est validé.


B. Déplacer une séance
- écrire SessionPlanningEvent ;
- modifier la planification courante ;
- mettre à jour / annuler le rappel concerné ;
→ transaction cohérente.


C. Accepter une relation
- valider l’état pending ;
- passer accepted ;
- initialiser uniquement ce qui est strictement nécessaire ;
→ pas de permission sociale implicite hors presets.


D. Supprimer un compte
- révoquer push ;
- révoquer relations ;
- supprimer / anonymiser selon politique ;
- invalider accès ;
→ procédure contrôlée, idempotente autant que possible.


30. Tests RLS obligatoires avant interface sociale


Pour chaque table ou vue exposée :
- propriétaire autorisé ;
- autre utilisateur sans relation refusé ;
- Ami accepté avec permission autorisée : accès au strict nécessaire ;
- Ami accepté sans permission : refus ;
- Ami proche sans permission explicite pour donnée sensible : refus ;
- override false : refus même si preset true ;
- override true : accès seulement à la catégorie concernée ;
- blocage : refus total ;
- relation supprimée : refus immédiat ;
- utilisateur non authentifié : refus ;
- tentative de modifier la donnée d’un autre utilisateur : refus.


Ces tests doivent être automatisés.


31. Décision suivante


Le modèle métier et le modèle d’autorisation sont suffisamment définis pour passer à la conception du schéma relationnel Supabase.


La prochaine étape est :
- tables ;
- clés primaires / étrangères ;
- enums ;
- contraintes ;
- index ;
- cascades ;
- vues sociales ;
- politiques RLS ;
- fonctions transactionnelles ;
- migrations.




32. Interface admin / recherche — modèle d’accès


L’interface admin desktop demandée dans le cahier des charges ne doit pas reposer sur un accès direct de type service_role dans le navigateur.


Principe :
- l’administrateur s’authentifie normalement ;
- son rôle est déterminé côté serveur / base ;
- les vues et fonctions admin appliquent leurs propres contrôles ;
- la service_role, lorsqu’elle est nécessaire, reste exclusivement dans une fonction serveur sécurisée.


33. AdminRole


Table recommandée :
- user_id UUID PK ;
- role : researcher_admin | technical_admin ;
- active boolean ;
- created_at ;
- created_by ;
- revoked_at nullable.


Pour le mémoire, un seul compte peut cumuler les deux rôles si nécessaire, mais le modèle garde la séparation conceptuelle.


researcher_admin :
- accès aux données pseudonymisées nécessaires au protocole ;
- suivi des participants ;
- exports de recherche ;
- étapes Étude.


technical_admin :
- état technique ;
- erreurs ;
- versions ;
- migrations / jobs ;
- opérations techniques autorisées.


34. AdminAuditLog


Champs :
- id ;
- admin_user_id ;
- action_type ;
- target_type nullable ;
- target_id nullable ;
- metadata JSONB minimale ;
- occurred_at.


Événements à journaliser :
- research_export_generated ;
- participant_status_changed ;
- study_action_changed ;
- account_deletion_triggered ;
- sensitive_admin_view_opened si nécessaire ;
- admin_role_changed.


Ne pas inclure de texte libre utilisateur dans metadata.


35. Vues admin recommandées


Vues / RPC dédiées plutôt qu’un select libre sur toutes les tables :
- admin_cohort_overview ;
- admin_participant_summary ;
- admin_h1_weekly_metrics ;
- admin_h2_metrics ;
- admin_study_status ;
- admin_app_versions ;
- admin_error_summary ;
- admin_research_export().


Ces vues doivent utiliser participant_code dès que l’identité réelle n’est pas nécessaire.


36. Realtime admin


Supabase Realtime n’est pas utilisé dans le MVP admin. Le rafraîchissement repose sur un polling léger pour :
- arrivée d’une nouvelle activité structurée ;
- nouveau bilan ;
- changement d’une action Étude ;
- incident technique important.


Ne pas souscrire à toutes les tables ni à tous les événements.


Le polling de référence est 60 secondes sur les vues de dashboard actives, avec invalidation immédiate après une action admin. Cela réduit la complexité et reste suffisamment « en direct » pour une dizaine ou quelques dizaines de participants.


37. Charge attendue


Avec 10, 20, 30 ou 50 participants, l’interface admin ne constitue pas une charge significative si :
- elle utilise des agrégations indexées ;
- les périodes sont bornées ;
- les vues ne recalculent pas l’ensemble de l’historique à chaque rafraîchissement ;
- les graphiques demandent uniquement les séries utiles.


Les optimisations avancées ou vues matérialisées ne sont pas requises avant mesure d’un besoin réel.


38. Décision hébergement / coût MVP


Architecture de référence :
- frontend utilisateur + admin : React / TypeScript / Vite ;
- hébergement frontend : Netlify Free ;
- backend principal : Supabase Data API / PostgreSQL RPC / RLS ;
- base : Supabase PostgreSQL Free pendant développement et expérimentation initiale ;
- Auth : Supabase Auth ;
- e-mails : Resend via le domaine du projet ;
- fonctions serveur : Supabase Edge Functions uniquement quand une fonction serveur est réellement nécessaire ;
- notifications : Web Push / VAPID ;
- brouillons : IndexedDB / Dexie.


Objectif de coût initial : 0 € / mois hors nom de domaine déjà possédé.


Supabase Pro pourra être activé plus tard si le produit gagne des utilisateurs ou si la période d’expérimentation justifie davantage de garanties de sauvegarde, de disponibilité et de ressources. Cette montée en gamme ne nécessite pas de changement d’architecture.




39. Schéma Supabase concret — document de référence


Un document dédié a été créé :
« Myrte — Schéma Supabase, RLS et architecture backend — v0.1 ».


Il devient la source de vérité de l’implémentation relationnelle avant les migrations SQL.


Le présent document reste la source conceptuelle métier. En cas d’écart de détail purement technique entre les deux, le schéma Supabase prévaut tant qu’il reste compatible avec le cahier des charges.


40. Ajustements apportés lors du passage au schéma concret


A. Séance spontanée
Le schéma concret ajoute explicitement result_status = completed_spontaneous pour une Session origin = spontaneous. Cela évite d’utiliser artificiellement completed_as_planned pour une activité qui n’avait aucune planification.


B. Blocage
Le blocage n’est plus un état de Friendship. Il est stocké dans une relation directionnelle séparée user_blocks. Cela permet de savoir qui bloque qui et de faire primer le blocage sur toute permission sociale.


C. Étude
StudyParticipant possède désormais son propre id et un user_id nullable. Si un compte produit est supprimé mais que le protocole permet de conserver des données de recherche pseudonymisées, le participant_code peut rester sans lien vers l’identité applicative.


D. Raisons
Les raisons de résultat et les raisons de déplacement sont séparées en deux tables relationnelles dans le schéma concret afin d’éviter une clé étrangère polymorphe difficile à sécuriser.


E. Social
Les tables produit sensibles ne sont jamais exposées directement aux contacts. Le partage passe par des vues / fonctions contrôlées qui ne renvoient que les colonnes autorisées.


F. Admin
L’interface admin utilise des vues dédiées et participant_code. Aucun rôle admin navigateur n’utilise directement la service_role.


41. État


Le modèle de données, les règles métier, le modèle d’autorisation et le schéma relationnel sont désormais suffisamment détaillés pour préparer les migrations SQL réelles lorsque le développement commencera.


La prochaine phase conceptuelle utile avant code est la définition des critères d’acceptation / plan de tests complet et la vérification du protocole d’instrumentation avec H1/H2.




42. Référence QA / instrumentation


Le document « Myrte — Critères d’acceptation, QA et instrumentation — v0.1 » complète désormais le modèle métier.


Il devient la source de référence pour :
- critères d’acceptation par fonctionnalité ;
- tests E2E / SQL / RLS / accessibilité / PWA ;
- événements de recherche autorisés ;
- exclusions explicites de l’analytics ;
- indicateurs exploratoires H1/H2 ;
- conditions Go / No-Go avant expérimentation.


Le schéma Supabase définit comment les données existent ; le document QA définit comment vérifier qu’elles fonctionnent correctement et qu’elles servent réellement le protocole.


43. Minimisation santé / textes libres


Le document « Myrte — Confidentialité, RGPD et minimisation des données — v0.1 » devient la référence privacy-by-design.


Le catalogue métier ne contient plus de catégorie demandant explicitement douleur, blessure ou état physique détaillé. La clé not_feeling_up_to_it correspond à la formulation utilisateur « Je ne me sentais pas en condition » et ne déclenche aucune sous-question médicale.


Les free_text restent facultatifs mais ne doivent pas être utilisés pour l’analytics. Les interfaces concernées avertissent de ne pas saisir d’informations médicales ou de santé détaillées.


Aucune logique métier ne déduit un diagnostic ou un état de santé à partir de fatigue, Feeling Scale, raisons ou tendances.