begin;
select plan(3);

select ok(
  pg_get_functiondef(
    'public.evaluate_trends(date)'::regprocedure
  ) like '%pg_advisory_xact_lock%',
  'trend evaluator serializes recalculation per user'
);

select function_privs_are(
  'public','evaluate_trends',
  array['date'],
  'authenticated',
  array[]::text[],
  'authenticated still cannot call dated evaluator directly'
);

select function_privs_are(
  'public','evaluate_trends',
  array[]::text[],
  'authenticated',
  array['EXECUTE'],
  'authenticated keeps access to server-date wrapper'
);

select * from finish();
rollback;
