begin;
select plan(5);

select function_privs_are(
  'public','evaluate_trends',
  array['date'],
  'authenticated',
  array[]::text[],
  'authenticated cannot choose trend evaluation date'
);

select function_privs_are(
  'public','evaluate_trends',
  array[]::text[],
  'authenticated',
  array['EXECUTE'],
  'authenticated can run server-date trend evaluation'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select throws_ok(
  $$select * from public.evaluate_trends(current_date+30)$$,
  '42501',
  null,
  'client cannot force a future trend evaluation date'
);

select lives_ok(
  $$select * from public.evaluate_trends()$$,
  'server-date trend evaluation is available'
);

select ok(
  exists(
    select 1 from public.trends
    where user_id=auth.uid()
  ),
  'server-date wrapper still evaluates user trends'
);

select * from finish();
rollback;
