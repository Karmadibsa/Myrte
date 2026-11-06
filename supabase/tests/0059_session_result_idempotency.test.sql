begin;
select plan(9);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date',
    current_date,
    null,
    null,
    30,
    null,
    null,
    '77777777-7777-4777-8777-777777777771'::uuid
  )$$,
  'planned session exists for result idempotency test'
);

create temporary table _result_idempotency_state(expected_updated_at timestamptz);
insert into _result_idempotency_state
select updated_at
from public.sessions
where user_id=auth.uid()
  and client_request_id='77777777-7777-4777-8777-777777777771'::uuid;

select lives_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='77777777-7777-4777-8777-777777777771'::uuid
    ),
    p_expected_updated_at := (select expected_updated_at from _result_idempotency_state),
    p_result_status := 'completed_as_planned'::public.session_result_status,
    p_actual_duration_minutes := 30,
    p_feeling_score := 2::smallint,
    p_client_request_id := '77777777-7777-4777-8777-777777777772'::uuid
  )$$,
  'initial result write succeeds'
);

select lives_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='77777777-7777-4777-8777-777777777771'::uuid
    ),
    p_expected_updated_at := (select expected_updated_at from _result_idempotency_state),
    p_result_status := 'completed_as_planned'::public.session_result_status,
    p_actual_duration_minutes := 30,
    p_feeling_score := 2::smallint,
    p_client_request_id := '77777777-7777-4777-8777-777777777772'::uuid
  )$$,
  'identical result replay succeeds'
);

select is(
  (select result_client_request_id
   from public.sessions
   where user_id=auth.uid()
     and client_request_id='77777777-7777-4777-8777-777777777771'::uuid),
  '77777777-7777-4777-8777-777777777772'::uuid,
  'result request id is persisted on session'
);

select is(
  (select count(*)::int
   from public.session_feelings sf
   join public.sessions s on s.id=sf.session_id
   where s.user_id=auth.uid()
     and s.client_request_id='77777777-7777-4777-8777-777777777771'::uuid),
  1,
  'identical replay does not duplicate result children'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='77777777-7777-4777-8777-777777777771'::uuid
    ),
    p_expected_updated_at := (select expected_updated_at from _result_idempotency_state),
    p_result_status := 'completed_as_planned'::public.session_result_status,
    p_actual_duration_minutes := 45,
    p_feeling_score := 2::smallint,
    p_client_request_id := '77777777-7777-4777-8777-777777777772'::uuid
  )$$,
  '23514',
  'client_request_id_reused_with_different_payload',
  'same result request id cannot identify different payload'
);

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date',
    current_date,
    null,
    null,
    20,
    null,
    null,
    '77777777-7777-4777-8777-777777777773'::uuid
  )$$,
  'second session exists for legacy-wrapper replay test'
);

create temporary table _legacy_result_state(expected_updated_at timestamptz);
insert into _legacy_result_state
select updated_at
from public.sessions
where user_id=auth.uid()
  and client_request_id='77777777-7777-4777-8777-777777777773'::uuid;

select lives_ok(
  $$select public.record_session_result(
    (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='77777777-7777-4777-8777-777777777773'::uuid
    ),
    (select expected_updated_at from _legacy_result_state),
    'completed_as_planned'::public.session_result_status,
    null::timestamptz,
    20
  )$$,
  'legacy result contract remains callable'
);

select lives_ok(
  $$select public.record_session_result(
    (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='77777777-7777-4777-8777-777777777773'::uuid
    ),
    (select expected_updated_at from _legacy_result_state),
    'completed_as_planned'::public.session_result_status,
    null::timestamptz,
    20
  )$$,
  'legacy contract replay is also idempotent'
);

select * from finish();
rollback;
