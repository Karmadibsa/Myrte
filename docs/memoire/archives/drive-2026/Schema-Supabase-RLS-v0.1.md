# Copie documentaire — Myrte — Schéma Supabase, RLS et architecture backend — v0.1

Source modifiable : https://docs.google.com/document/d/1Ts6hTwBXnE5058yKfklac2wCnZiyLULBEh86t85O0po/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — SCHÉMA SUPABASE, RLS ET ARCHITECTURE BACKEND — v0.1


Statut : spécification relationnelle de référence avant migrations SQL
Date : 5 octobre 2026


Source fonctionnelle :
« Myrte — Cahier des charges fonctionnel — v0.2 — pré-Figma »


Source métier :
« Myrte — Modèle de données et règles métier — v0.1 »


Objet


Ce document fixe la traduction relationnelle du modèle Myrte pour PostgreSQL / Supabase. Il définit les tables, types, contraintes, index, cascades, vues contrôlées, principes RLS, fonctions transactionnelles et ordre de migration.


En cas de contradiction entre ce document et une formulation conceptuelle antérieure, le présent schéma prévaut pour l’implémentation technique, tant qu’il ne contredit pas le cahier des charges fonctionnel.


1. Principes d’architecture retenus


Frontend :
- React + TypeScript + Vite ;
- PWA ;
- Netlify pour l’hébergement frontend.


Backend principal :
- Supabase Data API / PostgREST ;
- PostgreSQL RPC pour les opérations métier atomiques ;
- Row Level Security ;
- Edge Functions uniquement lorsque des secrets, appels externes ou traitements serveur spécifiques sont nécessaires.


Base :
- PostgreSQL Supabase ;
- Free pendant développement et expérimentation initiale ;
- passage éventuel à Pro sans modification d’architecture.


Auth :
- Supabase Auth ;
- e-mail + mot de passe ;
- vérification e-mail ;
- récupération mot de passe ;
- SMTP Resend via le domaine du projet.


2. Convention générale SQL


Clés primaires applicatives :
- UUID ;
- default gen_random_uuid() lorsqu’elles ne sont pas créées côté client.


Temps :
- timestamptz ;
- stockage UTC ;
- timezone utilisateur stockée séparément dans profile.timezone.


Nommage :
- tables / colonnes en snake_case ;
- enums en snake_case ;
- timestamps : created_at, updated_at, deleted_at lorsque nécessaire.


Suppression :
- hard delete par défaut lorsque la donnée n’a aucune raison légitime d’être conservée ;
- soft delete uniquement lorsqu’un besoin fonctionnel précis le justifie ;
- les données de recherche éventuellement conservées après suppression d’un compte sont séparées de l’identité produit.


3. Extensions PostgreSQL


À prévoir :
- pgcrypto pour gen_random_uuid() ;
- éventuellement citext pour social_handle / e-mail métier si besoin ;
- aucune extension exotique nécessaire au MVP.


4. Enums


4.1 current_situation
- starting
- restarting
- irregular
- stable
- other


4.2 theme_preference
- system
- light
- dark


4.3 session_origin
- planned
- spontaneous


4.4 planning_precision
- datetime
- date
- week


4.5 planning_state
- scheduled
- to_place
- none


4.6 session_result_status
- completed_as_planned
- completed_adapted
- completed_spontaneous
- cancelled


Décision importante :
completed_spontaneous existe explicitement dans le schéma concret. Cela évite de forcer une séance spontanée dans completed_as_planned.


4.7 planning_event_type
- created
- rescheduled
- moved_to_unscheduled
- scheduled_from_unscheduled


4.8 reason_priority
- primary
- secondary


4.9 practice_change_source
- onboarding
- settings
- weekly_review
- trend_adjustment


4.10 weekly_change_answer
- yes
- no
- unsure


4.11 adjustment_type
- timing
- duration
- activity
- realistic_min
- normal_rhythm
- other


4.12 trend_type
- recurring_reason
- planning_context


4.13 trend_status
- new
- viewed
- relevant
- not_relevant
- unsure
- adjusted
- archived


4.14 friendship_status
- pending
- accepted
- declined
- removed


Le blocage est séparé dans user_blocks car il est directionnel.


4.15 sharing_audience
- friend
- close_friend


4.16 sharing_permission_key
- completed_activity
- activity_type
- result_status
- planned_activity
- planned_day
- planned_exact_time
- duration_distance
- moved_cancelled
- goal_text
- feeling
- reasons


Non partageables dans le MVP :
- why_text
- intention_note
- free_text reason
- full_weekly_review
- full_trend


4.17 notification_category
- session_reminder
- weekly_review_reminder
- encouragement_received
- support_request_received
- friendship_action


4.18 study_action_type
- initial_form
- interview_initial
- interview_mid
- interview_final
- other


4.19 study_action_status
- upcoming
- available
- completed
- skipped


4.20 admin_role
- researcher_admin
- technical_admin


5. profiles


But :
profil produit minimal lié à auth.users.


Colonnes :
- user_id uuid PK references auth.users(id) on delete cascade
- display_name text not null
- social_handle text unique nullable


- locale text not null default 'fr-FR'
- timezone text not null default 'Europe/Paris'
- theme_preference theme_preference not null default 'system'
- review_day_of_week smallint nullable
- review_time_local time nullable
- onboarding_completed_at timestamptz nullable
- created_at timestamptz not null default now()
- updated_at timestamptz not null default now()


Contraintes :
- review_day_of_week between 1 and 7
- social_handle normalisé en minuscules côté fonction métier
- longueur display_name bornée, par exemple 1–80
- social_handle format borné, par exemple 3–30 caractères, lettres/chiffres/_/-


Index :
- unique lower(social_handle) lorsque non null
- onboarding_completed_at si utile admin, sinon pas nécessaire.


RLS :
- propriétaire SELECT/UPDATE sa ligne ;
- profil social public non exposé directement : utiliser une vue sociale contrôlée.


6. practice_profiles


Colonnes :
- user_id uuid PK references auth.users(id) on delete cascade
- current_situation current_situation not null
- why_text text nullable
- goal_text text nullable
- realistic_min_sessions_per_week smallint not null
- normal_sessions_per_week smallint not null
- created_at timestamptz not null default now()
- updated_at timestamptz not null default now()


Contraintes :
- realistic_min_sessions_per_week >= 0
- normal_sessions_per_week >= 0
- realistic_min_sessions_per_week <= normal_sessions_per_week
- bornes raisonnables produit, par exemple <= 21, afin d’éviter valeurs aberrantes accidentelles.


RLS :
- owner only.
- les catégories partageables éventuelles passent par une vue sociale contrôlée.


7. practice_profile_changes


Colonnes :
- id uuid PK
- user_id uuid not null references auth.users on delete cascade
- field_name text not null
- old_value jsonb nullable
- new_value jsonb nullable
- source practice_change_source not null
- changed_at timestamptz not null default now()


Index :
- (user_id, changed_at desc)


Écriture :
- fonction métier / RPC ou application sur champs autorisés.
- pas de journalisation caractère par caractère.


RLS :
- propriétaire SELECT ;
- INSERT via fonction métier de préférence.


8. activity_types


Colonnes :
- id uuid PK
- canonical_key text nullable
- label text not null
- supports_duration boolean not null default true
- supports_distance boolean not null default false
- is_system boolean not null default false
- owner_user_id uuid nullable references auth.users on delete cascade
- hidden_at timestamptz nullable
- created_at timestamptz not null default now()


Contraintes :
- system => owner_user_id is null
- custom => owner_user_id is not null
- canonical_key obligatoire pour system et null pour custom
- unique canonical_key where is_system = true


Index :
- owner_user_id
- lower(label) pour recherche si nécessaire.


RLS :
- system rows lisibles par utilisateurs authentifiés ;
- custom rows lisibles/modifiables uniquement par owner ;
- historique Sessions conserve FK même si custom hidden.


8B. user_activity_preferences
But : conserver la sélection d’activités pratiquées ou envisagées issue de l’onboarding et des paramètres.
Champs : user_id, activity_type_id, sort_order, created_at, updated_at.
Clé primaire : user_id + activity_type_id.
Règles : sélection propriétaire uniquement ; activité système visible ou activité personnalisée du même utilisateur ; la sélection simplifie les formulaires mais ne limite jamais le catalogue complet.
RLS : owner SELECT ; écritures via RPC métier.
9. sessions


Table centrale.


Colonnes :
- id uuid PK
- user_id uuid not null references auth.users on delete cascade
- activity_type_id uuid not null references activity_types(id) on delete restrict
- origin session_origin not null
- planning_precision planning_precision nullable
- planned_date date nullable
- planned_time time nullable
- planned_week_start date nullable
- planned_duration_minutes integer nullable
- planned_distance_meters integer nullable
- intention_note text nullable
- current_planning_state planning_state not null
- result_status session_result_status nullable
- actual_started_at timestamptz nullable
- actual_duration_minutes integer nullable
- actual_distance_meters integer nullable
- actual_activity_type_id uuid nullable references activity_types(id) on delete restrict
- result_recorded_at timestamptz nullable
- created_at timestamptz not null default now()
- updated_at timestamptz not null default now()


Contraintes principales :


A. origin spontaneous
- planning_precision is null
- planned_date is null
- planned_time is null
- planned_week_start is null
- current_planning_state = none
- result_status = completed_spontaneous


B. origin planned
- planning_precision not null
- current_planning_state in (scheduled, to_place)


C. precision datetime
- planned_date not null
- planned_time not null


D. precision date
- planned_date not null
- planned_time is null


E. precision week
- planned_week_start not null
- planned_date is null
- planned_time is null


F. métriques
- planned_duration_minutes > 0 si non null
- planned_distance_meters > 0 si non null
- actual_duration_minutes > 0 si non null
- actual_distance_meters > 0 si non null


G. résultat
- completed_spontaneous uniquement si origin spontaneous
- cancelled interdit actual_started_at/duration/distance si aucune activité n’a eu lieu
- completed_as_planned / completed_adapted impliquent origin planned.


Index critiques :
- (user_id, planned_date)
- (user_id, planned_week_start)
- (user_id, result_recorded_at desc)
- (user_id, created_at desc)
- partial index sur sessions où result_status is null pour « À renseigner »
- activity_type_id.


RLS :
- owner CRUD ;
- aucun SELECT social direct sur la table complète ;
- social via vues/RPC dédiées.


10. session_planning_events


Colonnes :
- id uuid PK
- session_id uuid not null references sessions on delete cascade
- user_id uuid not null references auth.users on delete cascade
- event_type planning_event_type not null
- previous_precision planning_precision nullable
- previous_date date nullable
- previous_time time nullable
- previous_week_start date nullable
- new_precision planning_precision nullable
- new_date date nullable
- new_time time nullable
- new_week_start date nullable
- occurred_at timestamptz not null default now()


Règles :
- user_id doit être identique à sessions.user_id ;
- la fonction reschedule_session() garantit cette cohérence ;
- un événement n’est jamais créé par accès direct depuis le client.


Index :
- (session_id, occurred_at)
- (user_id, occurred_at desc)


RLS :
- owner SELECT ;
- INSERT uniquement via fonction métier sécurisée.


11. reason_catalog


Colonnes :
- id smallserial PK ou uuid
- key text unique not null
- label_fr text not null
- active boolean not null default true
- sort_order smallint not null


Données système :
- schedule_time
- unexpected_change
- fatigue_energy
- motivation
- not_feeling_up_to_it
- weather_conditions
- equipment_place_transport
- different_opportunity_with_someone
- personal_choice
- other


Lecture :
- authentifiés.


Écriture :
- admin / migration uniquement.


12. session_result_reasons


Colonnes :
- id uuid PK
- session_id uuid not null references sessions on delete cascade
- reason_id references reason_catalog on delete restrict
- priority reason_priority not null
- free_text text nullable
- created_at timestamptz not null default now()


Contraintes :
- unique partial index : une seule primary par session
- maximum 2 secondary contrôlé par RPC record_session_result(), pas seulement RLS
- free_text utilisé principalement avec other ou précision facultative.


RLS :
- owner via session ownership ;
- social ne lit jamais directement cette table.


13. planning_event_reasons


Colonnes :
- id uuid PK
- planning_event_id uuid not null references session_planning_events on delete cascade
- reason_id references reason_catalog on delete restrict
- priority reason_priority not null
- free_text text nullable
- created_at timestamptz not null default now()


Contraintes :
- une primary max par planning_event
- maximum 2 secondary via fonction.


14. session_adaptations


Une ligne au maximum par session adapted.


Colonnes :
- session_id uuid PK references sessions on delete cascade
- changed_duration boolean not null default false
- changed_distance boolean not null default false
- changed_activity boolean not null default false
- changed_timing boolean not null default false
- changed_perceived_intensity boolean not null default false
- changed_other boolean not null default false
- other_text text nullable


Contrainte :
au moins un changed_* = true.


15. session_feelings


Colonnes :
- session_id uuid PK references sessions on delete cascade
- feeling_score smallint not null
- recorded_at timestamptz not null default now()


Contrainte :
feeling_score between -5 and 5.


Intégrité :
trigger ou fonction métier vérifie que session.result_status in
(completed_as_planned, completed_adapted, completed_spontaneous).


16. weekly_reviews


Colonnes :
- id uuid PK
- user_id uuid not null references auth.users on delete cascade
- week_start date not null
- completed_at timestamptz not null
- factual_snapshot jsonb not null
- helped_or_complicated_text text nullable
- wants_change weekly_change_answer not null
- created_at timestamptz not null default now()
- updated_at timestamptz not null default now()


Contrainte :
unique (user_id, week_start)


Règle :
factual_snapshot est immuable après la fenêtre de correction retenue.


Index :
- (user_id, week_start desc)


17. weekly_adjustments


Colonnes :
- id uuid PK
- weekly_review_id uuid not null references weekly_reviews on delete cascade
- user_id uuid not null references auth.users on delete cascade
- adjustment_type adjustment_type not null
- previous_value jsonb nullable
- new_value jsonb nullable
- free_text text nullable
- applied_at timestamptz not null default now()


Index :
- user_id, applied_at desc
- weekly_review_id


18. trends


Colonnes :
- id uuid PK
- user_id uuid not null references auth.users on delete cascade
- trend_type trend_type not null
- window_start date not null
- window_end date not null
- generated_at timestamptz not null default now()
- status trend_status not null default new
- title text not null
- statement text not null
- numerator integer nullable
- denominator integer nullable
- evidence_summary jsonb not null default '{}'::jsonb
- suppressed_until timestamptz nullable
- linked_adjustment_id uuid nullable references weekly_adjustments on delete set null
- algorithm_version text not null
- created_at timestamptz not null default now()
- updated_at timestamptz not null default now()


Index :
- (user_id, status, generated_at desc)
- (user_id, trend_type, window_end desc)
- suppressed_until.


RLS :
- owner SELECT ;
- UPDATE uniquement sur status et interaction autorisée via RPC ;
- INSERT système / RPC evaluate_trends().


19. trend_evidence


Colonnes :
- id uuid PK
- trend_id uuid not null references trends on delete cascade
- session_id uuid nullable references sessions on delete set null
- planning_event_id uuid nullable references session_planning_events on delete set null
- reason_id nullable references reason_catalog on delete set null
- evidence_type text not null
- created_at timestamptz not null default now()


Contrainte :
au moins session_id ou planning_event_id non null lors de la création.


But :
permettre « Voir sur quoi cela repose » sans boîte noire.


20. friendships


Une seule ligne durable par paire de comptes.


Colonnes :
- id uuid PK
- requester_user_id uuid not null references auth.users on delete cascade
- addressee_user_id uuid not null references auth.users on delete cascade
- status friendship_status not null
- created_at timestamptz not null default now()
- responded_at timestamptz nullable
- ended_at timestamptz nullable
- updated_at timestamptz not null default now()


Contraintes :
- requester != addressee
- unique expression index sur least(requester_user_id, addressee_user_id), greatest(...)


Règle :
si une relation removed est recréée plus tard, la ligne existante peut repasser pending avec historique minimal dans updated_at / audit event plutôt que créer des doublons.


RLS :
- chaque partie peut lire la relation ;
- création / acceptation / retrait via fonctions RPC afin de contrôler les transitions.


21. close_friend_flags


Directionnel.


Colonnes :
- owner_user_id uuid not null references auth.users on delete cascade
- friend_user_id uuid not null references auth.users on delete cascade
- enabled boolean not null default true
- updated_at timestamptz not null default now()
PK (owner_user_id, friend_user_id)


Contrainte métier :
friendship accepted doit exister.


RLS :
- owner gère son flag ;
- l’autre personne n’a pas besoin de voir comment elle est classée si le produit ne l’affiche pas.


22. user_blocks


Directionnel.


Colonnes :
- blocker_user_id uuid not null references auth.users on delete cascade
- blocked_user_id uuid not null references auth.users on delete cascade
- created_at timestamptz not null default now()
PK (blocker_user_id, blocked_user_id)


Contraintes :
- blocker != blocked.


Effet :
toute résolution sociale vérifie l’absence de blocage dans les deux sens.


23. invite_tokens


Colonnes :
- id uuid PK
- creator_user_id uuid not null references auth.users on delete cascade
- token_hash text unique not null
- expires_at timestamptz not null
- max_uses integer not null default 1
- used_count integer not null default 0
- revoked_at timestamptz nullable
- created_at timestamptz not null default now()


Contraintes :
- max_uses >= 1
- used_count >= 0 and <= max_uses


Le token brut est montré au créateur au moment de la génération mais seul son hash est conservé.


24. sharing_presets


Colonnes :
- owner_user_id uuid not null references auth.users on delete cascade
- audience sharing_audience not null
- permission_key sharing_permission_key not null
- allowed boolean not null
- updated_at timestamptz not null default now()
PK (owner_user_id, audience, permission_key)


Valeurs initiales créées lors de l’onboarding ou à la première activation du Cercle.


25. sharing_person_overrides


Colonnes :
- owner_user_id uuid not null references auth.users on delete cascade
- viewer_user_id uuid not null references auth.users on delete cascade
- permission_key sharing_permission_key not null
- allowed boolean not null
- updated_at timestamptz not null default now()
PK (owner_user_id, viewer_user_id, permission_key)


RLS :
owner only.


26. session_sharing_overrides


MVP : override par personne uniquement.


Colonnes :
- session_id uuid not null references sessions on delete cascade
- owner_user_id uuid not null references auth.users on delete cascade
- viewer_user_id uuid not null references auth.users on delete cascade
- permission_key sharing_permission_key not null
- allowed boolean not null
- updated_at timestamptz not null default now()
PK (session_id, viewer_user_id, permission_key)


owner_user_id dupliqué volontairement pour simplifier index/RLS, mais doit égaler sessions.user_id via fonction/trigger.


27. encouragements


Colonnes :
- id uuid PK
- sender_user_id uuid not null references auth.users on delete cascade
- recipient_user_id uuid not null references auth.users on delete cascade
- session_id uuid nullable references sessions on delete set null
- quick_reaction_key text nullable


- created_at timestamptz not null default now()
- read_at timestamptz nullable


Contraintes :
- sender != recipient
- quick_reaction_key obligatoire dans le MVP
- aucune colonne de message social libre dans le MVP.


RLS :
- sender INSERT si relation acceptée et non bloquée ;
- sender + recipient SELECT ;
- recipient peut UPDATE read_at uniquement via RPC/policy ciblée.


28. support_requests


Colonnes :
- id uuid PK
- requester_user_id uuid not null references auth.users on delete cascade


- created_at timestamptz not null default now()
- closed_at timestamptz nullable


29. support_request_recipients


Colonnes :
- support_request_id uuid references support_requests on delete cascade
- recipient_user_id uuid references auth.users on delete cascade
- response_reaction_key text nullable — seule forme de réponse sociale dans le MVP ; aucune réponse libre en texte


- responded_at timestamptz nullable
PK (support_request_id, recipient_user_id)


RLS :
- requester voit sa demande et les réponses ;
- chaque recipient voit uniquement la demande qui lui est adressée et sa propre réponse ;
- recipients ne voient pas la liste complète des autres destinataires sauf décision produit contraire. MVP recommandé : ne pas l’exposer.


30. notification_preferences


Colonnes :
- user_id uuid references auth.users on delete cascade
- category notification_category not null
- enabled boolean not null default false
- quiet_hours_start time nullable
- quiet_hours_end time nullable
- updated_at timestamptz not null default now()
PK (user_id, category)


Règle :
les quiet hours pourront éventuellement être normalisées dans une table globale plus tard ; pour MVP, ce modèle suffit si elles sont identiques par catégorie ou un réglage global peut être ajouté à profile.


31. notification_person_preferences


Colonnes :
- user_id uuid references auth.users on delete cascade
- source_user_id uuid references auth.users on delete cascade
- category notification_category not null
- enabled boolean not null
- updated_at timestamptz not null default now()
PK (user_id, source_user_id, category)


Usage limité aux catégories sociales.


32. push_subscriptions


Colonnes :
- id uuid PK
- user_id uuid not null references auth.users on delete cascade
- endpoint text unique not null
- p256dh text not null
- auth text not null
- user_agent_summary text nullable
- created_at timestamptz not null default now()
- last_validated_at timestamptz nullable
- revoked_at timestamptz nullable


RLS :
owner SELECT/DELETE ;
INSERT via fonction sécurisée ou owner policy stricte.


33. notification_jobs


Pour les rappels dus.


Colonnes :
- id uuid PK
- user_id uuid not null references auth.users on delete cascade
- category notification_category not null
- session_id uuid nullable references sessions on delete cascade
- weekly_review_week_start date nullable
- due_at timestamptz not null
- status text not null default 'pending'
- idempotency_key text unique not null
- created_at timestamptz not null default now()
- sent_at timestamptz nullable
- cancelled_at timestamptz nullable
- last_error_code text nullable


Index :
- partial (due_at) where status='pending'
- user_id
- session_id


Écriture :
server only / RPC.
Le déplacement d’une séance annule ou reprogramme le job existant dans la même transaction. Le MVP conserve un seul job session_reminder par séance, 30 minutes avant l’horaire prévu.


34. study_participants


Décision importante :
l’identité de recherche est indépendante de l’existence future du compte produit.


Colonnes :
- id uuid PK
- participant_code text unique not null
- user_id uuid unique nullable references auth.users on delete set null
- study_version text not null
- app_version_at_entry text not null
- enrolled_at timestamptz not null
- consent_verified_at timestamptz nullable
- research_data_allowed boolean not null default true
- withdrawn_at timestamptz nullable
- study_completed_at timestamptz nullable
- created_at timestamptz not null default now()


Pourquoi user_id nullable :
si un compte est supprimé mais que le protocole autorise la conservation de données pseudonymisées déjà collectées, participant_code peut rester sans identité applicative.


La table de correspondance recrutement / identité réelle ↔ Pxx reste hors de l’application lorsque possible.


35. study_actions


Colonnes :
- id uuid PK
- study_participant_id uuid not null references study_participants on delete cascade
- action_type study_action_type not null
- due_at timestamptz nullable
- status study_action_status not null
- external_url text nullable
- completed_at timestamptz nullable
- admin_note text nullable
- created_at timestamptz not null default now()
- updated_at timestamptz not null default now()


admin_note :
strictement note administrative, jamais texte utilisateur issu de Myrte.


36. study_event_log


Journal pseudonymisé structuré utile à l’analyse.


Colonnes :
- id uuid PK
- study_participant_id uuid not null references study_participants on delete cascade
- user_id uuid nullable references auth.users on delete set null
- event_type text not null
- entity_type text nullable
- entity_id uuid nullable
- occurred_at timestamptz not null
- metadata jsonb not null default '{}'::jsonb
- app_version text not null
- created_at timestamptz not null default now()


Règles :
- metadata sans texte libre utilisateur ;
- pas de chaque page vue / clic ;
- uniquement événements prédéfinis utiles à H1/H2 et au protocole ;
- si recherche_data_allowed devient false selon protocole, suppression/anonymisation appliquée.


Index :
- (study_participant_id, occurred_at)
- event_type
- app_version.


37. app_releases


Colonnes :
- version text PK
- git_sha text not null
- environment text not null
- deployed_at timestamptz not null
- notes text nullable


But :
relier les observations de l’étude à une version réellement testée.


38. admin_roles


Colonnes :
- user_id uuid references auth.users on delete cascade
- role admin_role not null
- active boolean not null default true
- created_at timestamptz not null default now()
- created_by uuid nullable references auth.users on delete set null
- revoked_at timestamptz nullable
PK (user_id, role)


RLS :
aucun utilisateur ordinaire ne lit cette table.
Fonctions SECURITY DEFINER strictes ou policies admin ciblées.


39. admin_audit_log


Colonnes :
- id uuid PK
- admin_user_id uuid references auth.users on delete set null
- action_type text not null
- target_type text nullable
- target_id text nullable
- metadata jsonb not null default '{}'::jsonb
- occurred_at timestamptz not null default now()


Règles :
- aucune note/ressenti/message privé dans metadata ;
- INSERT système ;
- SELECT researcher_admin / technical_admin selon périmètre.


40. technical_events


Option MVP utile à l’admin technique.


Colonnes :
- id uuid PK
- severity text not null
- source text not null
- error_code text not null
- user_id uuid nullable references auth.users on delete set null
- app_version text nullable
- metadata jsonb not null default '{}'::jsonb
- occurred_at timestamptz not null default now()
- resolved_at timestamptz nullable


Règles :
- pas de mot de passe/token ;
- pas de textes utilisateur ;
- metadata nettoyée.


41. Vues sociales contrôlées


Ne jamais donner aux amis un SELECT générique sur sessions ou practice_profiles.


Vues / fonctions recommandées :


41.1 social_profile_summary(viewer_id)
Retourne selon autorisation :
- user_id public technique si nécessaire ;
- display_name ;


- relation ;
- objectif uniquement si permission.


41.2 social_recent_activity(viewer_id, limit)
Retourne seulement :
- session_id si utile ;
- owner display ;
- activity label si autorisée ;
- result_status si autorisé ;
- duration/distance si autorisées ;
- timestamp réduit à la précision permise.


41.3 social_planned_sessions(viewer_id)
Granularité :
- planned_activity false => aucune séance ;
- true + planned_day false => « activité prévue cette semaine » ;
- planned_day true + planned_exact_time false => jour seulement ;
- planned_exact_time true => heure.


41.4 resolve_social_permission(owner_id, viewer_id, session_id, permission_key)
Ordre :
1. owner == viewer => true ;
2. blocage dans un sens => false ;
3. friendship accepted requis ;
4. session override ;
5. person override ;
6. close_friend preset si flag actif ;
7. friend preset ;
8. false.


Cette fonction doit être stable, testée et utilisée par toutes les vues sociales.


42. Vues admin


42.1 admin_cohort_overview
Agrégats :
- participants inscrits ;
- onboarding terminé ;
- actifs récemment ;
- bilans dus / faits ;
- séances sur période ;
- tendances générées ;
- encouragements / demandes de soutien ;
- versions actives ;
- erreurs techniques récentes.


42.2 admin_participant_summary
Par participant_code :
- statut ;
- entrée ;
- dernière activité structurée ;
- semaines d’usage ;
- bilan courant ;
- étapes étude ;
- version.


42.3 admin_h1_weekly_metrics
Par participant / semaine :
- planned_count ;
- completed_as_planned_count ;
- completed_adapted_count ;
- cancelled_count ;
- spontaneous_count ;
- rescheduled_events_count ;
- main_reason counts ;
- feeling descriptive stats si utile.


42.4 admin_h2_metrics
- accepted_friendships_count ;
- close_friend_flags_count ;
- encouragements sent/received ;
- support requests sent/received/responded.


42.5 admin_study_status
- participant_code ;
- study actions / dates / statuses.


Toutes ces vues privilégient participant_code plutôt que l’e-mail.


43. RLS — stratégie générale


Activer RLS sur toutes les tables du schéma public contenant des données utilisateur.


Principes :
- auth.uid() = owner pour données personnelles ;
- aucun accès anonyme sauf contenu explicitement public, ce qui est presque inexistant dans Myrte ;
- social via fonctions/vues contrôlées ;
- admin via fonctions dédiées et rôle explicite ;
- service_role uniquement serveur.


Ne jamais considérer qu’une colonne cachée dans React est protégée.


44. RLS — catégories


A. Owner-only direct
- profiles
- practice_profiles
- practice_profile_changes
- sessions
- session_planning_events
- session_result_reasons
- planning_event_reasons
- session_adaptations
- session_feelings
- weekly_reviews
- weekly_adjustments
- trends
- trend_evidence
- sharing_presets
- sharing_person_overrides
- session_sharing_overrides
- notification_preferences
- notification_person_preferences
- push_subscriptions


B. Shared between explicit parties
- friendships
- encouragements
- support_requests
- support_request_recipients


C. System/read-mostly
- reason_catalog
- system activity_types
- app_releases selon besoin


D. Study/admin controlled
- study_participants
- study_actions
- study_event_log
- admin_roles
- admin_audit_log
- technical_events


45. Fonctions transactionnelles de référence


45.1 create_or_update_profile(...)
- init profile ;
- init practice profile ;
- init sharing presets au besoin.


45.2 create_session(...)
- valide activity ownership/system ;
- valide précision ;
- INSERT session ;
- INSERT planning_event created ;
- crée un unique reminder si exact datetime + préférence activée, avec due_at = planned_at - 30 minutes dans le MVP ;
- écrit study_event_log si participant.


45.3 reschedule_session(session_id, new_plan, reason...)
Transaction :
- lock session ;
- vérifie owner ;
- INSERT planning_event ;
- UPDATE session plan courant ;
- reprogramme notification_job ;
- event study.


45.4 record_session_result(...)
Transaction :
- lock session ;
- vérifie owner ;
- valide transition ;
- UPDATE result ;
- upsert adaptation si nécessaire ;
- replace result reasons ;
- upsert feeling si autorisé ;
- annule reminder restant ;
- study event.


45.5 create_spontaneous_session(...)
- INSERT Session origin spontaneous/result completed_spontaneous ;
- feeling éventuel ;
- study event.


45.6 complete_weekly_review(...)
- calcule factual snapshot côté serveur ;
- INSERT weekly_review ;
- adjustment optionnel ;
- study event ;
- peut déclencher evaluate_trends.


45.7 evaluate_trends(user_id)
- vérifie >=21 jours usage ;
- fenêtre 42 jours ;
- raisons récurrentes >=3 sur >=2 semaines ;
- contextes >=4 dont >=3 motif identique ;
- anti-duplication / suppression ;
- INSERT trend + evidence ;
- pas d’IA opaque.


45.8 update_trend_response(...)
- transitions status contrôlées ;
- suppressed_until si not_relevant / unsure.


45.9 send_friend_request(...)
- vérifie blocage ;
- upsert paire ;
- status pending.


45.10 accept_friend_request(...)
- valide destinataire ;
- status accepted ;
- initialise presets si manquants ;
- journal minimal.


45.11 remove_friend(...)
- status removed ;
- close_friend flags désactivés ;
- notifications per-person désactivées ;
- accès social cesse immédiatement.


45.12 block_user(...)
- INSERT user_blocks ;
- relation éventuelle removed ;
- accès et interactions révoqués.


45.13 send_encouragement(...)
- relation accepted ;
- no block ;
- INSERT encouragement ;
- crée notification sociale si préférences/permission système compatibles.


45.14 create_support_request(...)
- recipients explicitement autorisés ;
- INSERT request + recipients ;
- notifications ciblées.


45.15 register_push_subscription(...)
- owner only ;
- upsert endpoint ;
- pas de secrets VAPID privés côté client.


45.16 delete_account_data(...)
- révoque push ;
- clôt relations ;
- applique cascades produit ;
- traite étude selon consentement ;
- log admin si action admin.


46. Index supplémentaires


À créer selon requêtes réelles :


sessions :
- user_id + coalesce(planned_date, planned_week_start)
- result_status
- partial result_status is null


planning events :
- user_id + occurred_at


weekly reviews :
- user_id + week_start


trends :
- user_id + status + generated_at


friendships :
- expression unique unordered pair
- requester/status
- addressee/status


encouragements :
- recipient + created_at desc
- sender + created_at desc


support recipients :
- recipient + responded_at


study events :
- participant + occurred_at
- event_type + occurred_at


notification jobs :
- pending due_at


Éviter d’indexer chaque colonne par défaut.


47. Cascades


ON DELETE CASCADE :
- profile / practice profile depuis auth.users ;
- sessions depuis user ;
- planning events / adaptations / feelings / reasons depuis session ;
- weekly adjustments depuis weekly review ;
- trend evidence depuis trend ;
- sharing overrides depuis owner/session ;
- push subscriptions depuis user.


ON DELETE SET NULL :
- study_participants.user_id ;
- study_event_log.user_id ;
- admin_audit_log.admin_user_id ;
- technical_events.user_id ;
- trends.linked_adjustment_id ;
- trend_evidence session/event lorsque la tendance doit rester comme trace historique temporaire.


ON DELETE RESTRICT :
- activity types référencés par sessions ;
- reason catalog référencé.


48. Données dérivées vs stockées


Stocker :
- résultat de séance ;
- planning actuel ;
- événements de planning ;
- snapshot du bilan ;
- tendance générée + preuves ;
- réponses utilisateur ;
- journal étude structuré.


Calculer à la volée :
- compteurs d’Accueil ;
- résumé de semaine courant ;
- nombre d’activités récentes ;
- état de relation ;
- permission sociale effective.


Matérialiser seulement si mesures montrent un problème :
- gros agrégats admin ;
- séries historiques longues.


49. Realtime


Aucune souscription Realtime dans le MVP.


Utilisateur :
- rafraîchissement via navigation/focus/invalidation TanStack Query ;
- pas nécessaire pour planning local classique.


Admin :
- polling 60 s sur dashboard actif ;
- invalidation immédiate des queries après action admin locale.


Le polling est la stratégie retenue pour le MVP. Realtime est reporté.


50. Sécurité supplémentaire


- toutes les fonctions SECURITY DEFINER fixent search_path explicitement ;
- revoke execute public sur fonctions sensibles ;
- grant execute uniquement authenticated ou rôle serveur nécessaire ;
- validation des IDs côté serveur ;
- pas de SQL dynamique non nécessaire ;
- pas de service_role frontend ;
- CORS Edge Functions limité aux origines Myrte lorsque pertinent ;
- secrets dans Supabase Secrets / Netlify env, jamais Git ;
- CAPTCHA sur Auth si abus réel observé, pas obligatoire au premier test fermé ;
- rate limiting applicatif pour invitations/support si nécessaire.


51. Tests d’intégrité


À automatiser :


T01 séance planned datetime valide.
T02 séance week sans date.
T03 spontaneous interdit planned_date.
T04 completed_spontaneous interdit origin planned.
T05 completed_adapted exige adaptation.
T06 cancelled interdit feeling.
T07 une primary reason max.
T08 max 2 secondary via RPC.
T09 reschedule garde session_id.
T10 reschedule modifie reminder atomiquement.
T11 suppression session cascade détails.
T12 weekly snapshot ne se recalcule pas.
T13 trend evidence correspond au même user.
T14 friendship paire unique.
T15 close friend exige friendship accepted.
T16 block supprime accès social.
T17 friend preset false => aucune donnée.
T18 close friend permission sensible false => refus.
T19 person override false prévaut.
T20 session override prévaut.
T21 autre utilisateur ne modifie jamais session.
T22 service role absent du bundle frontend.
T23 study export sans e-mail par défaut.
T24 suppression compte avec conservation recherche autorisée => participant_code conservé, user_id null.
T25 suppression compte sans conservation autorisée => données recherche supprimées selon protocole.
T26 push subscription owner only.
T27 notification job déplacé avec séance.
T28 support request visible uniquement destinataires.
T29 admin non autorisé refusé.
T30 admin export journalisé.


52. Ordre des migrations


0001_extensions
0002_enums
0003_profiles_practice
0004_activities
0005_sessions
0006_session_details
0007_weekly_reviews
0008_trends
0009_social_relations
0010_sharing
0011_social_interactions
0012_notifications
0013_study
0014_admin
0015_views_functions
0016_rls
0017_seed_catalogs
0018_tests_or_test_helpers


Ne jamais créer toutes les tables puis « faire la sécurité plus tard ». Les migrations RLS doivent arriver avant utilisation réelle.


53. Seed initial


reason_catalog : valeurs validées.
activity_types : 12 catégories initiales.
sharing_presets : créés par fonction à l’activation du Cercle, pas seed global par user.
app_releases : alimenté au déploiement.


54. Environnements


Local :
- Supabase CLI local ;
- base jetable ;
- seed de test ;
- faux utilisateurs.


Staging :
- projet Supabase séparé si quota / organisation le permet au moment du développement ;
- sinon environnement de test clairement séparé et aucun participant réel avant validation.


Production / étude :
- projet dédié ;
- migrations uniquement ;
- pas de modification manuelle non tracée du schéma depuis le dashboard ;
- sauvegardes externes régulières pendant l’étude ;
- passage éventuel Pro avant période critique si souhaité.


55. Coût et montée en charge


Le schéma est conçu pour fonctionner sur Supabase Free avec quelques dizaines de participants.


À 10–50 utilisateurs :
- pas de besoin anticipé de cache serveur ;
- pas de vue matérialisée nécessaire ;
- pas de serveur backend permanent ;
- polling admin raisonnable.


Passage Pro :
- ne change pas le schéma ;
- apporte davantage de ressources / garanties selon l’offre au moment du passage ;
- peut être décidé avant l’expérimentation critique ou plus tard si Myrte grandit.


56. Décisions à ne plus rouvrir sans raison


- PostgreSQL comme base relationnelle ;
- Supabase comme solution MVP ;
- PostgREST/RPC/RLS comme backend principal ;
- Edge Functions secondaires ;
- séance reportée = même session ;
- résultat final séparé du planning ;
- blocs sociaux via permissions serveur ;
- aucun SELECT social direct sur les tables sensibles ;
- participant_code comme identifiant principal de recherche ;
- admin desktop pseudonymisé ;
- journal étude limité aux événements utiles ;
- pas d’offline-first complet.


57. Prochaine étape


À partir de cette spécification, on peut maintenant produire :
1. le premier fichier de migration SQL complet ;
2. les fonctions RPC critiques ;
3. les policies RLS table par table ;
4. un jeu de tests SQL / intégration ;
5. le contrat TypeScript généré depuis Supabase ;
6. puis intégrer le schéma au futur repo lorsque le développement commencera.


Avant le développement, le schéma devra subir une revue finale de cohérence avec les maquettes Figma, notamment pour vérifier que tous les objets affichés existent bien côté données et qu’aucun écran n’exige une information volontairement non stockée.




58. Référence cycle de vie / backup


Le document « Myrte — Cycle de vie des données, sauvegardes et restauration — v0.1 » complète désormais ce schéma.


Il précise notamment :
- les données qui peuvent être purgées automatiquement ;
- le comportement de delete account / withdraw study ;
- la séparation StudyParticipant / user_id ;
- la sauvegarde externe ;
- la restauration ;
- les données interdites dans Git ;
- les durées opérationnelles de logs / jobs.


Les migrations devront rester compatibles avec ces règles.




59. Privacy-by-design — impact schéma


Le schéma s’aligne sur « Myrte — Confidentialité, RGPD et minimisation des données — v0.1 ».


reason_catalog utilise not_feeling_up_to_it au lieu d’une catégorie explicitement médicale / douleur.


Les champs free_text sont techniquement conservés là où le produit en a besoin, mais :
- ils ne sont jamais copiés dans study_event_log.metadata ;
- ils ne sont jamais inclus dans les vues admin globales ;
- ils ne sont jamais inclus dans les vues sociales génériques ;
- ils sont exclus des exports recherche automatiques par défaut ;
- ils restent supprimables avec la donnée propriétaire.


Aucun index full-text global n’est prévu sur ces champs dans le MVP.


60. Durcissement sécurité — schémas, grants et vues


Le document « Myrte — Threat model et sécurité applicative — v0.1 » devient la référence sécurité applicative.


Décisions ajoutées :


A. RLS + GRANT
Une policy RLS ne suffit pas à elle seule. Les privilèges PostgreSQL des rôles anon/authenticated sont explicitement révoqués puis accordés au strict nécessaire.


B. Schéma private
Les tables sans besoin de lecture directe navigateur sont placées dans un schéma non exposé lorsque cela reste simple.


Tables retenues dans private par défaut :
- admin_roles ;
- admin_audit_log ;
- technical_events ;
- notification_jobs ;
- study_event_log ;
- study_participants ;
- study_actions ;
- invite_tokens ;
- helpers internes.


Les accès Study nécessaires au navigateur/admin passent par RPC ou vues contrôlées ; ces tables ne sont pas exposées directement.


C. Vues
Toute vue exposée au navigateur est créée avec security_invoker=true.
Une vue sans security_invoker n’est jamais exposée aux rôles anon/authenticated.


D. Fonctions
SECURITY INVOKER par défaut.
SECURITY DEFINER uniquement lorsqu’un contournement RLS est réellement nécessaire, avec search_path explicite, revoke execute from public, grants ciblés et tests négatifs.


E. Admin
MFA aal2 devient obligatoire avant accès aux données admin en production / expérimentation.
Les policies / RPC sensibles vérifient (select auth.jwt()->>'aal') = 'aal2'.


F. Rôles
Aucun rôle admin / autorisation critique n’est stocké dans raw_user_meta_data.


61. Cache PWA — interdiction données privées


Le service worker ne doit jamais mettre en cache les réponses Supabase Data API, Auth, RPC, admin ou étude.


Cache autorisé :
- app shell ;
- assets statiques versionnés.


Les endpoints authentifiés sont NetworkOnly ou hors runtime cache.


62. Realtime


Realtime n’est pas utilisé par le MVP sur les données produit, sociales, étude ou admin.
Toute activation future nécessitera une décision documentée avec :
- justification ;
- authorization testée ;
- test de non-divulgation.


L’admin utilise un polling de 60 s comme défaut MVP.


63. Headers sécurité


Le déploiement Netlify doit fournir au minimum :
- CSP ;
- frame-ancestors 'none' ;
- object-src 'none' ;
- base-uri 'self' ;
- X-Content-Type-Options nosniff ;
- Referrer-Policy restrictive ;
- Permissions-Policy minimale ;
- HSTS après stabilisation du domaine.


La CSP sera testée en staging avant enforcement si nécessaire.