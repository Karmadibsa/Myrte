begin;
select plan(7);

insert into auth.users(id,email)
values ('16161616-aaaa-4aaa-8aaa-aaaaaaaaaaaa','tz-research@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone,onboarding_completed_at
) values (
  '16161616-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Timezone Research',
  'tz_research',
  'Pacific/Kiritimati',
  now()
);

insert into public.practice_profiles(
  user_id,current_situation,realistic_min_sessions_per_week,normal_sessions_per_week
) values (
  '16161616-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'stable',
  1,
  2
);

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  research_data_allowed
) values (
  '16161616-0000-4000-8000-000000000001',
  'PTZ01',
  '16161616-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'test',
  'test',
  '2026-10-01 00:00:00+00',
  true
);

insert into public.sessions(
  id,user_id,activity_type_id,origin,current_planning_state,result_status,
  actual_started_at,actual_duration_minutes,result_recorded_at,created_at
) values (
  '16161616-0000-4000-8000-000000000002',
  '16161616-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  (select id from public.activity_types where is_system order by id limit 1),
  'spontaneous',
  'none',
  'completed_spontaneous',
  '2026-10-04 11:30:00+00',
  30,
  '2026-10-04 12:00:00+00',
  '2026-10-04 11:30:00+00'
);

insert into public.weekly_reviews(
  user_id,week_start,completed_at,factual_snapshot,wants_change
) values (
  '16161616-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  (
    (now() at time zone 'Pacific/Kiritimati')::date
    -(extract(isodow from (now() at time zone 'Pacific/Kiritimati')::date)::int-1)
  ),
  now(),
  '{}'::jsonb,
  'no'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_h1_weekly_metrics('2026-10-05'::date)$$,
  'researcher can read timezone-aware H1 metrics'
);

select is(
  (
    select spontaneous_count::int
    from public.admin_h1_weekly_metrics('2026-10-05'::date)
    where participant_code='PTZ01'
  ),
  1,
  'spontaneous session is classified by participant local date'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_h1_weekly_metrics_viewed'
      and target_id='2026-10-05'
  ),
  'H1 participant-level metrics access is audited'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_h2_metrics()$$,
  'researcher can read H2 metrics'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_h2_metrics_viewed'
  ),
  'H2 participant-level metrics access is audited'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (
    select current_week_review_completed
    from public.admin_participant_summary('PTZ01')
  ),
  true,
  'participant summary uses participant timezone for current week'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_participant_summary_viewed'
      and target_id='PTZ01'
  ),
  'participant detail access remains audited'
);

select * from finish();
rollback;
