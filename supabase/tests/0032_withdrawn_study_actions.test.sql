begin;
select plan(6);

insert into auth.users(id,email)
values
  ('ffffffff-1111-4111-8111-111111111111','withdrawn-study@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values (
  'ffffffff-1111-4111-8111-111111111111',
  'Withdrawn Study',
  'withdrawn_study',
  'Europe/Paris'
);

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  withdrawn_at,research_data_allowed
) values (
  'ffffffff-0000-4000-8000-000000000001',
  'PWITH01',
  'ffffffff-1111-4111-8111-111111111111',
  'test',
  'test',
  now()-interval '14 days',
  now()-interval '1 day',
  false
);

insert into private.study_actions(
  id,study_participant_id,action_type,status,external_url,completed_at
) values
  (
    'ffffffff-0000-4000-8000-000000000011',
    'ffffffff-0000-4000-8000-000000000001',
    'initial_form',
    'completed',
    'https://example.test/completed',
    now()-interval '10 days'
  ),
  (
    'ffffffff-0000-4000-8000-000000000012',
    'ffffffff-0000-4000-8000-000000000001',
    'interview_mid',
    'available',
    'https://example.test/available',
    null
  ),
  (
    'ffffffff-0000-4000-8000-000000000013',
    'ffffffff-0000-4000-8000-000000000001',
    'interview_final',
    'upcoming',
    'https://example.test/upcoming',
    null
  );

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='ffffffff-1111-4111-8111-111111111111';

select is(
  (select count(*)::int from public.get_my_study_actions()),
  1,
  'withdrawn participant only sees historical completed/skipped actions'
);

select is(
  (select status from public.get_my_study_actions()),
  'completed',
  'remaining study action is historical'
);

select is(
  (select external_url from public.get_my_study_actions()),
  null,
  'historical action no longer exposes an actionable external URL'
);

select ok(
  not exists(
    select 1 from public.get_my_study_actions()
    where status='available'
  ),
  'withdrawn participant sees no available action'
);

select ok(
  not exists(
    select 1 from public.get_my_study_actions()
    where status='upcoming'
  ),
  'withdrawn participant sees no upcoming action'
);

select is(
  (select withdrawn_at is not null from public.get_my_study_context()),
  true,
  'participant context still records withdrawal state'
);

select * from finish();
rollback;
