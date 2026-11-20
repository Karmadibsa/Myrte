begin;
select plan(4);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select * from public.get_my_session_detail(
    (select id from public.sessions
     where user_id=auth.uid()
     order by created_at limit 1)
  )$$,
  'session detail remains readable by owner'
);

select ok(
  (
    select planned_activity_label is not null
    from public.get_my_session_detail(
      (select id from public.sessions
       where user_id=auth.uid()
       order by created_at limit 1)
    )
  ),
  'planned activity label is always projected'
);

select ok(
  (
    select activity_label=coalesce(actual_activity_label,planned_activity_label)
    from public.get_my_session_detail(
      (select id from public.sessions
       where user_id=auth.uid()
       order by created_at limit 1)
    )
  ),
  'primary display label prefers actual activity when available'
);

select throws_ok(
  $$select * from public.get_my_session_detail(
    (select id from public.sessions
     where user_id='00000000-0000-4000-8000-000000000002'
     order by created_at limit 1)
  )$$,
  'P0002',
  'session_not_found',
  'activity labels do not weaken owner isolation'
);

select * from finish();
rollback;
