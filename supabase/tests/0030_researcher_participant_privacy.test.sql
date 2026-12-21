begin;
select plan(7);

insert into auth.users(id,email)
values
  ('dddddddd-1111-4111-8111-111111111111','summary-active@myrte.test'),
  ('dddddddd-2222-4222-8222-222222222222','summary-optout@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone,onboarding_completed_at
) values
  (
    'dddddddd-1111-4111-8111-111111111111',
    'Summary Active',
    'summary_active',
    'Europe/Paris',
    now()
  ),
  (
    'dddddddd-2222-4222-8222-222222222222',
    'Summary Optout',
    'summary_optout',
    'Europe/Paris',
    now()
  );

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  research_data_allowed
) values
  (
    'dddddddd-0000-4000-8000-000000000001',
    'PSUM01',
    'dddddddd-1111-4111-8111-111111111111',
    'test',
    'test',
    now()-interval '8 days',
    true
  ),
  (
    'dddddddd-0000-4000-8000-000000000002',
    'PSUM02',
    'dddddddd-2222-4222-8222-222222222222',
    'test',
    'test',
    now()-interval '8 days',
    false
  );

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (select participant_code from public.admin_participant_summary('PSUM02')),
  'PSUM02',
  'researcher retains pseudonymous operational study metadata'
);

select is(
  (select study_version from public.admin_participant_summary('PSUM02')),
  'test',
  'study version remains visible for operational follow-up'
);

select is(
  (select onboarding_completed_at from public.admin_participant_summary('PSUM02')),
  null,
  'onboarding signal is hidden after research permission is disabled'
);

select ok(
  (select not to_jsonb(s) ? 'last_structured_activity_at' from public.admin_participant_summary('PSUM01') s),
  'last activity date is never returned, even for an active participant'
);

select is(
  (select current_week_review_completed from public.admin_participant_summary('PSUM02')),
  null,
  'weekly review signal is hidden after research permission is disabled'
);

select ok(
  (select onboarding_completed_at is not null
   from public.admin_participant_summary('PSUM01')),
  'active research participant still exposes allowed behavioral summary'
);

set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select * from public.admin_participant_summary('PSUM01')$$,
  '42501',
  'admin_forbidden',
  'technical admin cannot read research participant summary'
);

select * from finish();
rollback;
