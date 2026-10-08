begin;
select plan(3);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    now(),
    '00000000-0000-4000-8000-000000005701'::uuid,
    20,
    null
  )$$,
  'current spontaneous activity remains valid'
);

select throws_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    now()+interval '1 hour',
    '00000000-0000-4000-8000-000000005702'::uuid,
    20,
    null
  )$$,
  '23514',
  'actual_started_at_in_future',
  'spontaneous activity cannot start materially in the future'
);

-- Inspect storage as the test runner: authenticated access to base sessions
-- may be intentionally revoked, while RPC calls above remain authenticated.
reset role;

select ok(
  not exists(
    select 1
    from public.sessions
    where user_id='00000000-0000-4000-8000-000000000001'::uuid
      and origin='spontaneous'
      and actual_started_at>now()+interval '5 minutes'
  ),
  'no future spontaneous session is stored'
);

select * from finish();
rollback;
