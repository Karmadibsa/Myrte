-- MYRTE synthetic local seed only. Never put real participant data here.
-- These auth.users rows are placeholder identities for FK/RLS/demo data and have no password.
-- Login-capable E2E users must be created through the local Auth Admin API or Studio.

insert into auth.users(instance_id,id,aud,role,email,encrypted_password,confirmation_token,recovery_token,email_change_token_new,email_change,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000001','authenticated','authenticated','ptest01@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000002','authenticated','authenticated','ptest02@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000003','authenticated','authenticated','ptest03@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000004','authenticated','authenticated','ptest04@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000005','authenticated','authenticated','ptest05@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000006','authenticated','authenticated','ptest06@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000007','authenticated','authenticated','ptest07@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000008','authenticated','authenticated','ptest08@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now())
on conflict (id) do nothing;

insert into public.profiles(user_id,display_name,social_handle,onboarding_completed_at,review_day_of_week,review_time_local) values
('00000000-0000-4000-8000-000000000001','Camille Test','ptest01',now()-interval '40 days',7,'18:00'),
('00000000-0000-4000-8000-000000000002','Hugo Test','ptest02',now()-interval '40 days',7,'18:30'),
('00000000-0000-4000-8000-000000000003','Léa Test','ptest03',now()-interval '15 days',7,'19:00'),
('00000000-0000-4000-8000-000000000004','Noé Test','ptest04',now()-interval '30 days',7,'18:00'),
('00000000-0000-4000-8000-000000000005','Inès Test','ptest05',now()-interval '30 days',7,'18:00'),
('00000000-0000-4000-8000-000000000006','Malo Test','ptest06',now()-interval '20 days',7,'19:00'),
('00000000-0000-4000-8000-000000000007','Zoé Test','ptest07',now()-interval '20 days',7,'19:00'),
('00000000-0000-4000-8000-000000000008','Sam Test','ptest08',now()-interval '8 days',7,'17:30')
on conflict (user_id) do nothing;

insert into public.practice_profiles(user_id,current_situation,why_text,goal_text,realistic_min_sessions_per_week,normal_sessions_per_week) values
('00000000-0000-4000-8000-000000000001','restarting','Retrouver une pratique qui tient dans mes semaines chargées.','Bouger régulièrement sans programme rigide.',1,3),
('00000000-0000-4000-8000-000000000002','irregular','Comprendre pourquoi je déplace souvent mes séances.','Trouver des créneaux plus réalistes.',1,2),
('00000000-0000-4000-8000-000000000003','starting','Commencer doucement.','Construire une habitude flexible.',1,2),
('00000000-0000-4000-8000-000000000004','stable',null,'Continuer sans pression.',2,3),
('00000000-0000-4000-8000-000000000005','restarting',null,'Reprendre la marche et le vélo.',1,3),
('00000000-0000-4000-8000-000000000006','irregular',null,'Faire au moins une séance réaliste par semaine.',1,2),
('00000000-0000-4000-8000-000000000007','starting',null,'Tester plusieurs activités.',1,2),
('00000000-0000-4000-8000-000000000008','restarting',null,'Reprendre progressivement.',1,2)
on conflict (user_id) do nothing;

-- Preferences: give everyone a small realistic subset, not the full catalogue.
insert into public.user_activity_preferences(user_id,activity_type_id,sort_order)
select p.user_id,a.id,v.sort_order
from (values
 ('00000000-0000-4000-8000-000000000001'::uuid,'cycling',1),
 ('00000000-0000-4000-8000-000000000001'::uuid,'walking_hiking',2),
 ('00000000-0000-4000-8000-000000000002'::uuid,'running',1),
 ('00000000-0000-4000-8000-000000000003'::uuid,'walking_hiking',1),
 ('00000000-0000-4000-8000-000000000004'::uuid,'cycling',1),
 ('00000000-0000-4000-8000-000000000005'::uuid,'walking_hiking',1),
 ('00000000-0000-4000-8000-000000000006'::uuid,'strength',1),
 ('00000000-0000-4000-8000-000000000007'::uuid,'fitness_group',1),
 ('00000000-0000-4000-8000-000000000008'::uuid,'mobility_yoga',1)
) as v(user_id,canonical_key,sort_order)
join public.profiles p on p.user_id=v.user_id
join public.activity_types a on a.canonical_key=v.canonical_key
on conflict do nothing;

-- PTEST01: three adapted/cancelled sessions across distinct weeks with the same primary fatigue reason.
insert into public.sessions(id,user_id,activity_type_id,origin,planning_precision,planned_date,planned_time,current_planning_state,result_status,result_recorded_at,actual_duration_minutes,actual_activity_type_id)
select v.id,'00000000-0000-4000-8000-000000000001',a.id,'planned','datetime',current_date-v.days_ago,'18:30','scheduled',v.result_status,now()-(v.days_ago||' days')::interval,
       case when v.result_status='completed_adapted' then 25 else null end,
       case when v.result_status='completed_adapted' then a.id else null end
from (values
 ('10000000-0000-4000-8000-000000000001'::uuid,35,'completed_adapted'::public.session_result_status),
 ('10000000-0000-4000-8000-000000000002'::uuid,28,'cancelled'::public.session_result_status),
 ('10000000-0000-4000-8000-000000000003'::uuid,21,'completed_adapted'::public.session_result_status)
) v(id,days_ago,result_status)
join public.activity_types a on a.canonical_key='cycling';

insert into public.session_planning_events(session_id,user_id,event_type,new_precision,new_date,new_time,occurred_at)
select s.id,s.user_id,'created','datetime',s.planned_date,s.planned_time,s.created_at from public.sessions s
where s.id in ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003');

insert into public.session_result_reasons(session_id,reason_id,priority)
select s.id,r.id,'primary'
from public.sessions s cross join public.reason_catalog r
where s.id in ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003')
  and r.key='fatigue_energy';

insert into public.session_adaptations(session_id,changed_duration)
values ('10000000-0000-4000-8000-000000000001',true),('10000000-0000-4000-8000-000000000003',true);

-- PTEST02: four sessions initially planned on the same weekday; three were moved/adapted/cancelled.
insert into public.sessions(id,user_id,activity_type_id,origin,planning_precision,planned_date,planned_time,current_planning_state,result_status,result_recorded_at,actual_duration_minutes,actual_activity_type_id)
select v.id,'00000000-0000-4000-8000-000000000002',a.id,'planned','datetime',v.plan_date,'19:00','scheduled',v.result_status,v.plan_date::timestamptz+interval '20 hours',
       case when v.result_status <> 'cancelled' then 30 else null end,
       case when v.result_status <> 'cancelled' then a.id else null end
from (
  select '20000000-0000-4000-8000-000000000001'::uuid id, current_date-35 plan_date, 'completed_adapted'::public.session_result_status result_status union all
  select '20000000-0000-4000-8000-000000000002'::uuid, current_date-28, 'cancelled'::public.session_result_status union all
  select '20000000-0000-4000-8000-000000000003'::uuid, current_date-21, 'completed_adapted'::public.session_result_status union all
  select '20000000-0000-4000-8000-000000000004'::uuid, current_date-14, 'completed_as_planned'::public.session_result_status
) v
join public.activity_types a on a.canonical_key='running';

insert into public.session_planning_events(id,session_id,user_id,event_type,new_precision,new_date,new_time,occurred_at)
select gen_random_uuid(),s.id,s.user_id,'created','datetime',s.planned_date,s.planned_time,s.created_at from public.sessions s
where s.id::text like '20000000-%';
insert into public.session_planning_events(session_id,user_id,event_type,previous_precision,previous_date,previous_time,new_precision,new_date,new_time,occurred_at)
select s.id,s.user_id,'rescheduled','datetime',s.planned_date,s.planned_time,'datetime',s.planned_date,s.planned_time + interval '1 hour',s.created_at+interval '1 hour'
from public.sessions s where s.id in ('20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000003');

insert into public.session_adaptations(session_id,changed_timing)
values ('20000000-0000-4000-8000-000000000001',true),('20000000-0000-4000-8000-000000000003',true);

-- PTEST03: spontaneous activity legitimised as its own origin/status.
insert into public.sessions(id,user_id,activity_type_id,actual_activity_type_id,origin,current_planning_state,result_status,actual_started_at,actual_duration_minutes,result_recorded_at)
select '30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003',a.id,a.id,'spontaneous','none','completed_spontaneous',now()-interval '2 days',45,now()-interval '2 days'
from public.activity_types a where a.canonical_key='walking_hiking';

-- PTEST04 <-> PTEST05: accepted friendship, mutual close friends, PTEST04 shares activity.
insert into public.friendships(id,requester_user_id,addressee_user_id,status,responded_at)
values('40000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005','accepted',now()-interval '10 days');
insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
values('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005',true),
('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000004',true);
insert into public.sharing_presets(owner_user_id,audience,permission_key,allowed) values
('00000000-0000-4000-8000-000000000004','friend','completed_activity',true),
('00000000-0000-4000-8000-000000000004','friend','activity_type',true),
('00000000-0000-4000-8000-000000000004','close_friend','goal_text',true)
on conflict do nothing;

insert into public.sessions(id,user_id,activity_type_id,actual_activity_type_id,origin,current_planning_state,result_status,actual_started_at,actual_duration_minutes,result_recorded_at)
select '40000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004',a.id,a.id,'spontaneous','none','completed_spontaneous',now()-interval '1 day',60,now()-interval '1 day'
from public.activity_types a where a.canonical_key='cycling';

-- PTEST06 blocks PTEST07: social resolver must deny regardless of any future preset.
insert into public.user_blocks(blocker_user_id,blocked_user_id)
values('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000007')
on conflict do nothing;

-- Study layer uses participant codes, separate from product identity.
insert into private.study_participants(participant_code,user_id,study_version,app_version_at_entry,enrolled_at,consent_verified_at)
select 'PTEST0'||n,
       ('00000000-0000-4000-8000-00000000000'||n)::uuid,
       'protocol-v1','0.1.0',now()-((9-n)||' days')::interval,now()-((9-n)||' days')::interval
from generate_series(1,8) n
on conflict (participant_code) do nothing;

-- Les comptes de test E2E ont déjà répondu au questionnaire J0 : sinon la porte de
-- l'étude les enverrait sur le questionnaire au lieu de l'écran testé. PTEST03 (suivi
-- d'étude) garde son parcours d'arrivée.
insert into private.study_questionnaire_responses(study_participant_id,milestone,kind,study_day,answers,targets,app_version)
select sp.id,'J0','initial',0,'{}'::jsonb,'{}'::jsonb,'0.1.0'
from private.study_participants sp
where sp.participant_code in ('PTEST01','PTEST02','PTEST04','PTEST05','PTEST06','PTEST07','PTEST08')
on conflict (study_participant_id,milestone) do nothing;

-- PTEST05 opted into support requests; PTEST04 may therefore ask PTEST05 for encouragement.
insert into public.notification_preferences(user_id,category,enabled)
values('00000000-0000-4000-8000-000000000005','support_request_received',true)
on conflict (user_id,category) do update set enabled=excluded.enabled;

-- Synthetic admin identities, not study participants and not login-capable by password.
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,confirmation_token,recovery_token,email_change_token_new,email_change,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
('00000000-0000-0000-0000-000000000000','90000000-0000-4000-8000-000000000001','authenticated','authenticated','research-admin@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
('00000000-0000-0000-0000-000000000000','90000000-0000-4000-8000-000000000002','authenticated','authenticated','technical-admin@myrte.local','','','','','','{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now())
on conflict (id) do nothing;
insert into private.admin_roles(user_id,role,active) values
('90000000-0000-4000-8000-000000000001','researcher_admin',true),
('90000000-0000-4000-8000-000000000002','technical_admin',true)
on conflict (user_id,role) do update set active=true,revoked_at=null;
insert into public.app_releases(version,git_sha,environment,deployed_at,notes)
values('0.1.0','synthetic-local-seed','local',now(),'Synthetic local seed release')
on conflict(version) do nothing;
