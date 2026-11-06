begin;
select plan(7);

set local role authenticated;
set local request.jwt.claims='{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_cohort_overview()$$,
  'researcher can open cohort overview'
);

select lives_ok(
  $$select * from public.admin_participant_list()$$,
  'researcher can open participant list'
);

select lives_ok(
  $$select * from public.admin_study_status()$$,
  'researcher can open study status'
);

reset role;

select ok(
  exists(
    select 1 from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_cohort_overview_viewed'
  ),
  'cohort overview access is audited'
);

select ok(
  exists(
    select 1 from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_participant_list_viewed'
  ),
  'participant list access is audited'
);

select ok(
  exists(
    select 1 from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_study_status_viewed'
  ),
  'study status access is audited'
);

set local role authenticated;
set local request.jwt.claims='{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select * from public.admin_participant_list()$$,
  '42501',
  'admin_forbidden',
  'technical admin cannot read researcher participant list'
);

select * from finish();
rollback;
