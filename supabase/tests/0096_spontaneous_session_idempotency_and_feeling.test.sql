begin;
select plan(9);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    ((current_date-1)+time '12:00')::timestamptz,
    '96969696-9696-4696-8696-969696969601'::uuid,
    35,
    5000,
    2::smallint
  )$$,
  'idempotent spontaneous session with feeling succeeds'
);

select is(
  (
    select sf.feeling_score::int
    from public.session_feelings sf
    join public.sessions s on s.id=sf.session_id
    where s.user_id=auth.uid()
      and s.client_request_id='96969696-9696-4696-8696-969696969601'::uuid
  ),
  2,
  'Feeling Scale is stored for a spontaneous real activity'
);

select lives_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    ((current_date-1)+time '12:00')::timestamptz,
    '96969696-9696-4696-8696-969696969601'::uuid,
    35,
    5000,
    2::smallint
  )$$,
  'identical spontaneous replay succeeds'
);

select is(
  (
    select count(*)::int
    from public.sessions
    where user_id=auth.uid()
      and client_request_id='96969696-9696-4696-8696-969696969601'::uuid
  ),
  1,
  'identical replay creates no duplicate spontaneous session'
);

select throws_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    ((current_date-1)+time '12:00')::timestamptz,
    '96969696-9696-4696-8696-969696969601'::uuid,
    36,
    5000,
    2::smallint
  )$$,
  '23514',
  'client_request_id_reused_with_different_payload',
  'same idempotency key rejects a different spontaneous payload'
);

select throws_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    now(),
    '96969696-9696-4696-8696-969696969602'::uuid,
    20,
    null::integer,
    6::smallint
  )$$,
  '23514',
  'feeling_out_of_range',
  'spontaneous feeling remains bounded to the Feeling Scale'
);

select throws_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    now()+interval '1 hour',
    '96969696-9696-4696-8696-969696969603'::uuid,
    20,
    null::integer,
    null::smallint
  )$$,
  '23514',
  'actual_started_at_in_future',
  'spontaneous activity cannot start materially in the future'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.create_spontaneous_session(uuid,timestamptz,integer,integer)',
    'EXECUTE'
  ),
  'legacy non-idempotent spontaneous RPC is no longer executable by authenticated'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.create_spontaneous_session_idempotent(uuid,timestamptz,uuid,integer,integer,smallint)',
    'EXECUTE'
  ),
  'authenticated can execute the idempotent spontaneous RPC'
);

select * from finish();
rollback;
