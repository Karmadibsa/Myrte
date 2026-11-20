begin;
select plan(5);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date',
    current_date+1,
    null,
    null,
    30,
    null,
    'Même requête',
    '66666666-6666-4666-8666-666666666661'::uuid
  )$$,
  'initial idempotent planned session succeeds'
);

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date',
    current_date+1,
    null,
    null,
    30,
    null,
    'Même requête',
    '66666666-6666-4666-8666-666666666661'::uuid
  )$$,
  'identical replay succeeds'
);

select is(
  (select count(*)::int
   from public.sessions
   where user_id=auth.uid()
     and client_request_id='66666666-6666-4666-8666-666666666661'::uuid),
  1,
  'identical replay creates no duplicate'
);

select throws_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date',
    current_date+2,
    null,
    null,
    30,
    null,
    'Payload différent',
    '66666666-6666-4666-8666-666666666661'::uuid
  )$$,
  '23514',
  'client_request_id_reused_with_different_payload',
  'same idempotency key cannot identify a different payload'
);

select is(
  (select planned_date
   from public.sessions
   where user_id=auth.uid()
     and client_request_id='66666666-6666-4666-8666-666666666661'::uuid),
  current_date+1,
  'conflicting replay does not mutate original session'
);

select * from finish();
rollback;
