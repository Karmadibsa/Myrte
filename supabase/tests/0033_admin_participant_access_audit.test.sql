begin;
select plan(8);

insert into auth.users(id,email)
values
  ('abababab-1111-4111-8111-111111111111','audit-participant@myrte.test'),
  ('abababab-2222-4222-8222-222222222222','audit-optout@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values
  (
    'abababab-1111-4111-8111-111111111111',
    'Audit Participant',
    'audit_participant',
    'Europe/Paris'
  ),
  (
    'abababab-2222-4222-8222-222222222222',
    'Audit Optout',
    'audit_optout',
    'Europe/Paris'
  );

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  research_data_allowed
) values
  (
    'abababab-0000-4000-8000-000000000001',
    'PAUD01',
    'abababab-1111-4111-8111-111111111111',
    'test',
    'test',
    now(),
    true
  ),
  (
    'abababab-0000-4000-8000-000000000002',
    'PAUD02',
    'abababab-2222-4222-8222-222222222222',
    'test',
    'test',
    now(),
    false
  );

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_participant_summary('PAUD01')$$,
  'researcher can view active participant summary'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_participant_summary_viewed'
      and target_id='PAUD01'
      and metadata->>'behavioral_data_visible'='true'
  ),
  'active participant detail access is audited'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_participant_summary('PAUD02')$$,
  'researcher can view opt-out operational metadata'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_participant_summary_viewed'
      and target_id='PAUD02'
      and metadata->>'behavioral_data_visible'='false'
  ),
  'opt-out participant detail access is audited as metadata-only'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (select last_structured_activity_at
   from public.admin_participant_summary('PAUD02')),
  null,
  'opt-out participant still exposes no activity summary'
);

select is(
  (select count(*)::int
   from public.admin_participant_summary('UNKNOWN')),
  0,
  'unknown participant returns no row'
);

reset role;

select is(
  (
    select count(*)::int
    from private.admin_audit_log
    where action_type='research_participant_summary_viewed'
      and target_id='UNKNOWN'
  ),
  0,
  'unknown participant lookup does not create a misleading access log'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select * from public.admin_participant_summary('PAUD01')$$,
  '42501',
  'admin_forbidden',
  'technical admin remains forbidden from participant detail'
);

select * from finish();
rollback;
