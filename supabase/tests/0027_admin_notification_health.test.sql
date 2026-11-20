begin;
select plan(7);

select has_function(
  'public','admin_notification_health',
  array[]::text[],
  'technical notification health RPC exists'
);

select function_privs_are(
  'public','admin_notification_health',
  array[]::text[],
  'authenticated',
  array['EXECUTE'],
  'authenticated role can invoke guarded technical RPC'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select * from public.admin_notification_health()$$,
  '42501',
  'admin_forbidden',
  'research admin cannot read notification operations'
);

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$select * from public.admin_notification_health()$$,
  '42501',
  'admin_forbidden',
  'technical admin still requires AAL2'
);

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_notification_health()$$,
  'AAL2 technical admin can read aggregated notification health'
);

select is(
  (select count(*)::int from public.admin_notification_health()),
  1,
  'technical health returns one aggregate row'
);

select ok(
  (select oldest_pending_age_seconds>=0 from public.admin_notification_health()),
  'oldest pending age is non-negative'
);

select * from finish();
rollback;
