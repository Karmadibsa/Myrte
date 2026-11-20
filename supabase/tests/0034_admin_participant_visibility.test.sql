begin;
select plan(5);

insert into auth.users(id,email)
values ('cdcdcdcd-1111-4111-8111-111111111111','visibility@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values (
  'cdcdcdcd-1111-4111-8111-111111111111',
  'Visibility',
  'visibility_test',
  'Europe/Paris'
);

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  research_data_allowed
) values (
  'cdcdcdcd-0000-4000-8000-000000000001',
  'PVIS01',
  'cdcdcdcd-1111-4111-8111-111111111111',
  'test',
  'test',
  now(),
  false
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (select behavioral_data_visible
   from public.admin_participant_summary('PVIS01')),
  false,
  'summary explicitly reports hidden behavioral data'
);

select is(
  (select onboarding_completed_at
   from public.admin_participant_summary('PVIS01')),
  null,
  'hidden onboarding remains null'
);

select is(
  (select current_week_review_completed
   from public.admin_participant_summary('PVIS01')),
  null,
  'hidden weekly review state remains null'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where action_type='research_participant_summary_viewed'
      and target_id='PVIS01'
      and metadata->>'behavioral_data_visible'='false'
  ),
  'visibility-aware access remains audited'
);

select has_function(
  'public',
  'admin_participant_summary',
  array['text'],
  'participant summary RPC keeps stable input contract'
);

select * from finish();
rollback;
