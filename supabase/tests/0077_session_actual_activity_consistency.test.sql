begin;
select plan(7);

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
    '99999999-7777-4777-8777-777777777771'::uuid
  )$$,
  'planned session exists for activity consistency test'
);

create temporary table _activity_result_state(expected_updated_at timestamptz);
insert into _activity_result_state
select updated_at
from public.sessions
where user_id=auth.uid()
  and client_request_id='99999999-7777-4777-8777-777777777771'::uuid;

select throws_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='99999999-7777-4777-8777-777777777771'::uuid
    ),
    p_expected_updated_at := (select expected_updated_at from _activity_result_state),
    p_result_status := 'completed_as_planned',
    p_actual_activity_type_id := (
      select id from public.activity_types where canonical_key='running'
    ),
    p_client_request_id := '99999999-7777-4777-8777-777777777772'::uuid
  )$$,
  '23514',
  'actual_activity_requires_activity_adaptation',
  'different actual activity cannot be recorded as completed as planned'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='99999999-7777-4777-8777-777777777771'::uuid
    ),
    p_expected_updated_at := (select expected_updated_at from _activity_result_state),
    p_result_status := 'completed_adapted',
    p_actual_activity_type_id := (
      select id from public.activity_types where canonical_key='running'
    ),
    p_changed_duration := true,
    p_client_request_id := '99999999-7777-4777-8777-777777777773'::uuid
  )$$,
  '23514',
  'actual_activity_requires_activity_adaptation',
  'different actual activity requires changed_activity flag'
);

select lives_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='99999999-7777-4777-8777-777777777771'::uuid
    ),
    p_expected_updated_at := (select expected_updated_at from _activity_result_state),
    p_result_status := 'completed_adapted',
    p_actual_activity_type_id := (
      select id from public.activity_types where canonical_key='running'
    ),
    p_changed_activity := true,
    p_client_request_id := '99999999-7777-4777-8777-777777777774'::uuid
  )$$,
  'adapted result accepts a different activity when activity adaptation is declared'
);

select is(
  (
    select actual_activity_type_id
    from public.sessions
    where user_id=auth.uid()
      and client_request_id='99999999-7777-4777-8777-777777777771'::uuid
  ),
  (select id from public.activity_types where canonical_key='running'),
  'actual activity is persisted'
);

select ok(
  (
    select changed_activity
    from public.session_adaptations sa
    join public.sessions s on s.id=sa.session_id
    where s.user_id=auth.uid()
      and s.client_request_id='99999999-7777-4777-8777-777777777771'::uuid
  ),
  'activity adaptation flag is persisted'
);

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='cycling'),
    'date',
    current_date,
    null,
    null,
    40,
    null,
    null,
    '99999999-7777-4777-8777-777777777775'::uuid
  )$$,
  'second session exists for unchanged activity test'
);

select lives_ok(
  $$select public.record_session_result_idempotent(
    p_session_id := (
      select id from public.sessions
      where user_id=auth.uid()
        and client_request_id='99999999-7777-4777-8777-777777777775'::uuid
    ),
    p_expected_updated_at := (
      select updated_at from public.sessions
      where user_id=auth.uid()
        and client_request_id='99999999-7777-4777-8777-777777777775'::uuid
    ),
    p_result_status := 'completed_as_planned',
    p_actual_activity_type_id := (
      select id from public.activity_types where canonical_key='cycling'
    ),
    p_client_request_id := '99999999-7777-4777-8777-777777777776'::uuid
  )$$,
  'explicitly repeating the planned activity does not force an adaptation'
);

select * from finish();
rollback;
