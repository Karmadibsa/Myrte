begin;
select plan(5);

select has_function(
  'public','get_my_session_detail',
  array['uuid'],
  'owner session detail RPC exists'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select * from public.get_my_session_detail(
    (select id from public.sessions
     where user_id=auth.uid()
     order by created_at limit 1)
  )$$,
  'owner can read own session detail'
);

select is(
  (select count(*)::int
   from public.get_my_session_detail(
     (select id from public.sessions
      where user_id=auth.uid()
      order by created_at limit 1)
   )),
  1,
  'detail projection returns exactly one row'
);

select ok(
  (select activity_label is not null
   from public.get_my_session_detail(
     (select id from public.sessions
      where user_id=auth.uid()
      order by created_at limit 1)
   )),
  'detail projection resolves activity label'
);

select throws_ok(
  $$select * from public.get_my_session_detail(
    (select id from public.sessions
     where user_id='00000000-0000-4000-8000-000000000002'
     order by created_at limit 1)
  )$$,
  'P0002',
  'session_not_found',
  'another user cannot read session detail'
);

select * from finish();
rollback;
