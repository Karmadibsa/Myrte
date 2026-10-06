begin;
select plan(5);

select has_function(
  'public','get_my_session_history',
  array['integer'],
  'session history projection exists'
);

select function_privs_are(
  'public','get_my_session_history',
  array['integer'],
  'authenticated',
  array['EXECUTE'],
  'authenticated can read own session history projection'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select * from public.get_my_session_history(25)$$,
  'owner can read session history'
);

select ok(
  not exists(
    select 1
    from public.get_my_session_history(100) h
    join public.sessions s on s.id=h.session_id
    where s.user_id<>auth.uid()
  ),
  'session history never returns another user session'
);

select throws_ok(
  $$select * from public.get_my_session_history(101)$$,
  '23514',
  'invalid_limit',
  'session history rejects an excessive limit'
);

select * from finish();
rollback;
