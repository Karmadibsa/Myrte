begin;

create extension if not exists pgcrypto;

create type public.current_situation as enum ('starting','restarting','irregular','stable','other');
create type public.theme_preference as enum ('system','light','dark');
create type public.session_origin as enum ('planned','spontaneous');
create type public.planning_precision as enum ('datetime','date','week');
create type public.planning_state as enum ('scheduled','to_place','none');
create type public.session_result_status as enum ('completed_as_planned','completed_adapted','completed_spontaneous','cancelled');
create type public.planning_event_type as enum ('created','rescheduled','moved_to_unscheduled','scheduled_from_unscheduled');
create type public.reason_priority as enum ('primary','secondary');
create type public.practice_change_source as enum ('onboarding','settings','weekly_review','trend_adjustment');
create type public.weekly_change_answer as enum ('yes','no','unsure');
create type public.adjustment_type as enum ('timing','duration','activity','realistic_min','normal_rhythm','other');
create type public.trend_type as enum ('recurring_reason','planning_context');
create type public.trend_status as enum ('new','viewed','relevant','not_relevant','unsure','adjusted','archived');
create type public.friendship_status as enum ('pending','accepted','declined','removed');
create type public.sharing_audience as enum ('friend','close_friend');
create type public.sharing_permission_key as enum (
  'completed_activity','activity_type','result_status','planned_activity','planned_day',
  'planned_exact_time','duration_distance','moved_cancelled','goal_text','feeling','reasons'
);
create type public.notification_category as enum (
  'session_reminder','weekly_review_reminder','encouragement_received','support_request_received','friendship_action'
);
create type private.study_action_type as enum ('initial_form','interview_initial','interview_mid','interview_final','other');
create type private.study_action_status as enum ('upcoming','available','completed','skipped');
create type private.admin_role as enum ('researcher_admin','technical_admin');

alter table public.profiles drop constraint if exists profiles_theme_preference_check;
alter table public.profiles drop constraint if exists profiles_social_handle_key;

alter table public.profiles
  alter column theme_preference drop default,
  alter column theme_preference type public.theme_preference using theme_preference::public.theme_preference,
  alter column theme_preference set default 'system'::public.theme_preference;

alter table public.profiles add column onboarding_completed_at timestamptz;

create unique index profiles_social_handle_lower_unique
  on public.profiles (lower(social_handle)) where social_handle is not null;

alter table public.profiles add constraint profiles_social_handle_format
  check (social_handle is null or social_handle ~ '^[A-Za-z0-9_-]{3,30}$');

create table public.practice_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_situation public.current_situation not null,
  why_text text,
  goal_text text,
  realistic_min_sessions_per_week smallint not null check (realistic_min_sessions_per_week between 0 and 21),
  normal_sessions_per_week smallint not null check (normal_sessions_per_week between 0 and 21),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint practice_profiles_rhythm_order check (realistic_min_sessions_per_week <= normal_sessions_per_week)
);
create trigger practice_profiles_set_updated_at before update on public.practice_profiles
for each row execute function public.set_updated_at();

create table public.practice_profile_changes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  field_name text not null,
  old_value jsonb,
  new_value jsonb,
  source public.practice_change_source not null,
  changed_at timestamptz not null default now()
);
create index practice_profile_changes_user_changed_idx on public.practice_profile_changes(user_id, changed_at desc);

create table public.activity_types (
  id uuid primary key default gen_random_uuid(),
  canonical_key text,
  label text not null check (length(trim(label)) between 1 and 80),
  supports_duration boolean not null default true,
  supports_distance boolean not null default false,
  is_system boolean not null default false,
  owner_user_id uuid references auth.users(id) on delete cascade,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  constraint activity_types_system_owner check (
    (is_system and owner_user_id is null and canonical_key is not null)
    or (not is_system and owner_user_id is not null and canonical_key is null)
  )
);
create unique index activity_types_system_key_unique on public.activity_types(canonical_key) where is_system;
create index activity_types_owner_idx on public.activity_types(owner_user_id);

insert into public.activity_types(canonical_key,label,supports_duration,supports_distance,is_system) values
  ('walking_hiking','Marche / randonnée',true,true,true),
  ('running','Course',true,true,true),
  ('cycling','Vélo',true,true,true),
  ('strength','Renforcement / musculation',true,false,true),
  ('fitness_group','Fitness / cours collectif',true,false,true),
  ('swimming','Natation',true,true,true),
  ('team_sport','Sport collectif',true,false,true),
  ('racket_sport','Sport de raquette',true,false,true),
  ('dance','Danse',true,false,true),
  ('combat_sport','Sport de combat',true,false,true),
  ('mobility_yoga','Mobilité / yoga',true,false,true);

create table public.user_activity_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type_id uuid not null references public.activity_types(id) on delete cascade,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(user_id, activity_type_id)
);
create trigger user_activity_preferences_set_updated_at before update on public.user_activity_preferences
for each row execute function public.set_updated_at();

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type_id uuid not null references public.activity_types(id) on delete restrict,
  origin public.session_origin not null,
  planning_precision public.planning_precision,
  planned_date date,
  planned_time time,
  planned_week_start date,
  planned_duration_minutes integer check (planned_duration_minutes is null or planned_duration_minutes > 0),
  planned_distance_meters integer check (planned_distance_meters is null or planned_distance_meters > 0),
  intention_note text,
  current_planning_state public.planning_state not null,
  result_status public.session_result_status,
  actual_started_at timestamptz,
  actual_duration_minutes integer check (actual_duration_minutes is null or actual_duration_minutes > 0),
  actual_distance_meters integer check (actual_distance_meters is null or actual_distance_meters > 0),
  actual_activity_type_id uuid references public.activity_types(id) on delete restrict,
  result_recorded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sessions_origin_shape check (
    (origin = 'spontaneous' and planning_precision is null and planned_date is null and planned_time is null
      and planned_week_start is null and current_planning_state = 'none' and result_status = 'completed_spontaneous')
    or
    (origin = 'planned' and planning_precision is not null and current_planning_state in ('scheduled','to_place')
      and result_status is distinct from 'completed_spontaneous')
  ),
  constraint sessions_planning_shape check (
    (planning_precision is null)
    or (planning_precision = 'datetime' and planned_date is not null and planned_time is not null and planned_week_start is null)
    or (planning_precision = 'date' and planned_date is not null and planned_time is null and planned_week_start is null)
    or (planning_precision = 'week' and planned_week_start is not null and planned_date is null and planned_time is null)
  ),
  constraint sessions_result_origin check (
    result_status is null
    or (result_status in ('completed_as_planned','completed_adapted','cancelled') and origin = 'planned')
    or (result_status = 'completed_spontaneous' and origin = 'spontaneous')
  ),
  constraint sessions_cancelled_has_no_actual check (
    result_status <> 'cancelled'
    or (actual_started_at is null and actual_duration_minutes is null and actual_distance_meters is null and actual_activity_type_id is null)
  )
);
create trigger sessions_set_updated_at before update on public.sessions
for each row execute function public.set_updated_at();
create index sessions_user_planned_date_idx on public.sessions(user_id, planned_date);
create index sessions_user_planned_week_idx on public.sessions(user_id, planned_week_start);
create index sessions_user_result_recorded_idx on public.sessions(user_id, result_recorded_at desc);
create index sessions_user_created_idx on public.sessions(user_id, created_at desc);
create index sessions_pending_result_idx on public.sessions(user_id, planned_date) where result_status is null;
create index sessions_activity_type_idx on public.sessions(activity_type_id);

create table public.session_planning_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type public.planning_event_type not null,
  previous_precision public.planning_precision,
  previous_date date,
  previous_time time,
  previous_week_start date,
  new_precision public.planning_precision,
  new_date date,
  new_time time,
  new_week_start date,
  occurred_at timestamptz not null default now()
);
create index session_planning_events_session_idx on public.session_planning_events(session_id, occurred_at);
create index session_planning_events_user_idx on public.session_planning_events(user_id, occurred_at desc);

create table public.reason_catalog (
  id smallint generated always as identity primary key,
  key text unique not null,
  label_fr text not null,
  active boolean not null default true,
  sort_order smallint not null
);

insert into public.reason_catalog(key,label_fr,sort_order) values
  ('schedule_time','Le moment prévu ne convenait plus',10),
  ('unexpected_change','Un imprévu a changé mes plans',20),
  ('fatigue_energy','Je manquais d’énergie',30),
  ('motivation','Je n’avais pas envie / du mal à me motiver',40),
  ('not_feeling_up_to_it','Je ne me sentais pas en condition',50),
  ('weather_conditions','Les conditions météo ont joué',60),
  ('equipment_place_transport','Matériel, lieu ou transport',70),
  ('different_opportunity_with_someone','Une autre occasion avec quelqu’un s’est présentée',80),
  ('personal_choice','J’ai fait un autre choix',90),
  ('other','Autre',100);

create table public.session_result_reasons (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  reason_id smallint not null references public.reason_catalog(id) on delete restrict,
  priority public.reason_priority not null,
  free_text text,
  created_at timestamptz not null default now()
);
create unique index session_result_reasons_primary_unique on public.session_result_reasons(session_id) where priority='primary';
create unique index session_result_reasons_no_duplicate on public.session_result_reasons(session_id, reason_id, priority);

create table public.planning_event_reasons (
  id uuid primary key default gen_random_uuid(),
  planning_event_id uuid not null references public.session_planning_events(id) on delete cascade,
  reason_id smallint not null references public.reason_catalog(id) on delete restrict,
  priority public.reason_priority not null,
  free_text text,
  created_at timestamptz not null default now()
);
create unique index planning_event_reasons_primary_unique on public.planning_event_reasons(planning_event_id) where priority='primary';
create unique index planning_event_reasons_no_duplicate on public.planning_event_reasons(planning_event_id, reason_id, priority);

create table public.session_adaptations (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  changed_duration boolean not null default false,
  changed_distance boolean not null default false,
  changed_activity boolean not null default false,
  changed_timing boolean not null default false,
  changed_perceived_intensity boolean not null default false,
  changed_other boolean not null default false,
  other_text text,
  constraint session_adaptations_any_change check (
    changed_duration or changed_distance or changed_activity or changed_timing or changed_perceived_intensity or changed_other
  )
);

create table public.session_feelings (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  feeling_score smallint not null check (feeling_score between -5 and 5),
  recorded_at timestamptz not null default now()
);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  completed_at timestamptz not null default now(),
  factual_snapshot jsonb not null,
  helped_or_complicated_text text,
  wants_change public.weekly_change_answer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, week_start)
);
create trigger weekly_reviews_set_updated_at before update on public.weekly_reviews
for each row execute function public.set_updated_at();
create index weekly_reviews_user_week_idx on public.weekly_reviews(user_id, week_start desc);

create table public.weekly_adjustments (
  id uuid primary key default gen_random_uuid(),
  weekly_review_id uuid not null references public.weekly_reviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  adjustment_type public.adjustment_type not null,
  previous_value jsonb,
  new_value jsonb,
  free_text text,
  applied_at timestamptz not null default now()
);
create index weekly_adjustments_user_idx on public.weekly_adjustments(user_id, applied_at desc);
create index weekly_adjustments_review_idx on public.weekly_adjustments(weekly_review_id);

create table public.trends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trend_type public.trend_type not null,
  window_start date not null,
  window_end date not null,
  generated_at timestamptz not null default now(),
  status public.trend_status not null default 'new',
  title text not null,
  statement text not null,
  numerator integer,
  denominator integer,
  evidence_summary jsonb not null default '{}'::jsonb,
  suppressed_until timestamptz,
  linked_adjustment_id uuid references public.weekly_adjustments(id) on delete set null,
  algorithm_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trends_window check (window_start <= window_end),
  constraint trends_counts check ((numerator is null or numerator >= 0) and (denominator is null or denominator >= 0))
);
create trigger trends_set_updated_at before update on public.trends
for each row execute function public.set_updated_at();
create index trends_user_status_idx on public.trends(user_id, status, generated_at desc);
create index trends_user_type_idx on public.trends(user_id, trend_type, window_end desc);

create table public.trend_evidence (
  id uuid primary key default gen_random_uuid(),
  trend_id uuid not null references public.trends(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  planning_event_id uuid references public.session_planning_events(id) on delete set null,
  reason_id smallint references public.reason_catalog(id) on delete set null,
  evidence_type text not null,
  created_at timestamptz not null default now(),
  constraint trend_evidence_has_source check (session_id is not null or planning_event_id is not null)
);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  addressee_user_id uuid not null references auth.users(id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  ended_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint friendships_not_self check (requester_user_id <> addressee_user_id)
);
create trigger friendships_set_updated_at before update on public.friendships
for each row execute function public.set_updated_at();
create unique index friendships_pair_unique on public.friendships(
  least(requester_user_id, addressee_user_id), greatest(requester_user_id, addressee_user_id)
);

create table public.close_friend_flags (
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  friend_user_id uuid not null references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key(owner_user_id, friend_user_id),
  constraint close_friend_not_self check (owner_user_id <> friend_user_id)
);
create trigger close_friend_flags_set_updated_at before update on public.close_friend_flags
for each row execute function public.set_updated_at();

create table public.user_blocks (
  blocker_user_id uuid not null references auth.users(id) on delete cascade,
  blocked_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(blocker_user_id, blocked_user_id),
  constraint user_blocks_not_self check (blocker_user_id <> blocked_user_id)
);

create table private.invite_tokens (
  id uuid primary key default gen_random_uuid(),
  creator_user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamptz not null,
  max_uses integer not null default 1 check (max_uses >= 1),
  used_count integer not null default 0 check (used_count >= 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint invite_tokens_uses check (used_count <= max_uses)
);

create table public.sharing_presets (
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  audience public.sharing_audience not null,
  permission_key public.sharing_permission_key not null,
  allowed boolean not null,
  updated_at timestamptz not null default now(),
  primary key(owner_user_id, audience, permission_key)
);
create trigger sharing_presets_set_updated_at before update on public.sharing_presets
for each row execute function public.set_updated_at();

create table public.sharing_person_overrides (
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  viewer_user_id uuid not null references auth.users(id) on delete cascade,
  permission_key public.sharing_permission_key not null,
  allowed boolean not null,
  updated_at timestamptz not null default now(),
  primary key(owner_user_id, viewer_user_id, permission_key),
  constraint sharing_person_not_self check (owner_user_id <> viewer_user_id)
);
create trigger sharing_person_overrides_set_updated_at before update on public.sharing_person_overrides
for each row execute function public.set_updated_at();

create table public.session_sharing_overrides (
  session_id uuid not null references public.sessions(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  viewer_user_id uuid not null references auth.users(id) on delete cascade,
  permission_key public.sharing_permission_key not null,
  allowed boolean not null,
  updated_at timestamptz not null default now(),
  primary key(session_id, viewer_user_id, permission_key),
  constraint session_sharing_not_self check (owner_user_id <> viewer_user_id)
);
create trigger session_sharing_overrides_set_updated_at before update on public.session_sharing_overrides
for each row execute function public.set_updated_at();

create table public.encouragements (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  quick_reaction_key text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint encouragements_not_self check (sender_user_id <> recipient_user_id)
);

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.support_request_recipients (
  support_request_id uuid not null references public.support_requests(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  response_reaction_key text,
  responded_at timestamptz,
  primary key(support_request_id, recipient_user_id)
);

create table public.notification_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  category public.notification_category not null,
  enabled boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time,
  updated_at timestamptz not null default now(),
  primary key(user_id, category)
);
create trigger notification_preferences_set_updated_at before update on public.notification_preferences
for each row execute function public.set_updated_at();

create table public.notification_person_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  source_user_id uuid not null references auth.users(id) on delete cascade,
  category public.notification_category not null,
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  primary key(user_id, source_user_id, category)
);
create trigger notification_person_preferences_set_updated_at before update on public.notification_person_preferences
for each row execute function public.set_updated_at();

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  user_agent_summary text,
  created_at timestamptz not null default now(),
  last_validated_at timestamptz,
  revoked_at timestamptz
);

create table private.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category public.notification_category not null,
  session_id uuid references public.sessions(id) on delete cascade,
  weekly_review_week_start date,
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sent','cancelled','failed')),
  idempotency_key text unique not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  cancelled_at timestamptz,
  last_error_code text
);
create index notification_jobs_pending_due_idx on private.notification_jobs(due_at) where status='pending';
create index notification_jobs_user_idx on private.notification_jobs(user_id);
create index notification_jobs_session_idx on private.notification_jobs(session_id);
create unique index notification_jobs_one_session_reminder on private.notification_jobs(session_id)
  where category='session_reminder' and session_id is not null and status='pending';

create table private.study_participants (
  id uuid primary key default gen_random_uuid(),
  participant_code text unique not null,
  user_id uuid unique references auth.users(id) on delete set null,
  study_version text not null,
  app_version_at_entry text not null,
  enrolled_at timestamptz not null,
  consent_verified_at timestamptz,
  research_data_allowed boolean not null default true,
  withdrawn_at timestamptz,
  study_completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table private.study_actions (
  id uuid primary key default gen_random_uuid(),
  study_participant_id uuid not null references private.study_participants(id) on delete cascade,
  action_type private.study_action_type not null,
  due_at timestamptz,
  status private.study_action_status not null,
  external_url text,
  completed_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger study_actions_set_updated_at before update on private.study_actions
for each row execute function public.set_updated_at();

create table private.study_event_log (
  id uuid primary key default gen_random_uuid(),
  study_participant_id uuid not null references private.study_participants(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  entity_type text,
  entity_id uuid,
  occurred_at timestamptz not null,
  metadata jsonb not null default '{}'::jsonb,
  app_version text not null,
  created_at timestamptz not null default now()
);
create index study_event_log_participant_idx on private.study_event_log(study_participant_id, occurred_at);
create index study_event_log_event_idx on private.study_event_log(event_type);

create table public.app_releases (
  version text primary key,
  git_sha text not null,
  environment text not null check (environment in ('local','staging','production')),
  deployed_at timestamptz not null,
  notes text
);

-- Upgrade private admin tables from bootstrap shape to the final reference model.
drop table if exists private.admin_roles cascade;
drop table if exists private.admin_audit_log cascade;

create table private.admin_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role private.admin_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  primary key(user_id, role)
);

create table private.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action_type text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create table private.technical_events (
  id uuid primary key default gen_random_uuid(),
  severity text not null check (severity in ('info','warning','error','critical')),
  source text not null,
  error_code text not null,
  user_id uuid references auth.users(id) on delete set null,
  app_version text,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  resolved_at timestamptz
);

commit;
