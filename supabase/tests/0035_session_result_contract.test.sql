begin;
select plan(13);

insert into auth.users(id,email)
values ('12121212-1111-4111-8111-111111111111','result-contract@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values (
  '12121212-1111-4111-8111-111111111111',
  'Result Contract',
  'result_contract',
  'Europe/Paris'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='12121212-1111-4111-8111-111111111111';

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
    '12121212-0000-4000-8000-000000000001'
  )$$,
  'planned session exists for result contract tests'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'completed_as_planned',
    now(),
    30,
    null,
    null,
    null,
    (select id from public.reason_catalog where key='schedule_time'),
    '{}',
    null,
    false,false,false,false,false,false,null
  )$$,
  '23514',
  'reasons_not_allowed_for_as_planned',
  'as-planned result cannot carry discrepancy reasons'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'cancelled',
    null,null,null,null,null,
    null,
    array[
      (select id from public.reason_catalog where key='schedule_time'),
      (select id from public.reason_catalog where key='schedule_time')
    ],
    null,
    false,false,false,false,false,false,null
  )$$,
  '23514',
  'duplicate_secondary_reason',
  'secondary reasons must be unique'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'cancelled',
    null,null,null,null,null,
    (select id from public.reason_catalog where key='schedule_time'),
    array[(select id from public.reason_catalog where key='schedule_time')],
    null,
    false,false,false,false,false,false,null
  )$$,
  '23514',
  'reason_cannot_be_primary_and_secondary',
  'same reason cannot be primary and secondary'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'cancelled',
    null,null,null,null,null,
    null,'{}','free text without a primary reason',
    false,false,false,false,false,false,null
  )$$,
  '23514',
  'reason_free_text_requires_primary',
  'free reason text requires a primary reason'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'completed_as_planned',
    now(),30,null,null,null,
    null,'{}',null,
    true,false,false,false,false,false,null
  )$$,
  '23514',
  'adaptation_not_allowed_for_result',
  'adaptation flags are forbidden outside adapted result'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'completed_adapted',
    now(),30,null,null,null,
    null,'{}',null,
    true,false,false,false,false,false,'text without other flag'
  )$$,
  '23514',
  'adaptation_other_text_requires_other',
  'adaptation free text requires changed_other'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'completed_adapted',
    null,30,null,null,2,
    null,'{}',null,
    true,false,false,false,false,false,null
  )$$,
  '23514',
  'feeling_requires_actual_activity',
  'feeling requires an actual activity timestamp'
);

reset role;

insert into public.activity_types(
  id,canonical_key,label,is_system,owner_user_id,supports_duration,supports_distance,hidden_at
) values (
  '12121212-0000-4000-8000-000000000099',
  null,
  'Hidden activity',
  false,
  '12121212-1111-4111-8111-111111111111',
  true,
  false,
  now()
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='12121212-1111-4111-8111-111111111111';

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'completed_adapted',
    now(),30,null,
    '12121212-0000-4000-8000-000000000099',
    null,
    null,'{}',null,
    false,false,true,false,false,false,null
  )$$,
  '23503',
  'actual_activity_type_not_available',
  'hidden activity cannot become a new actual activity'
);

select lives_ok(
  $$select public.record_session_result(
    (select id from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    (select updated_at from public.sessions where client_request_id='12121212-0000-4000-8000-000000000001'),
    'completed_adapted',
    now(),25,null,null,1,
    (select id from public.reason_catalog where key='schedule_time'),
    array[(select id from public.reason_catalog where key='weather_conditions')],
    null,
    true,false,false,false,false,false,null
  )$$,
  'valid adapted result succeeds'
);

select is(
  (select result_status::text from public.sessions
   where client_request_id='12121212-0000-4000-8000-000000000001'),
  'completed_adapted',
  'valid result is persisted'
);

select is(
  (select count(*)::int from public.session_result_reasons rr
   join public.sessions s on s.id=rr.session_id
   where s.client_request_id='12121212-0000-4000-8000-000000000001'),
  2,
  'valid primary and secondary reasons are persisted'
);

select is(
  (select feeling_score from public.session_feelings sf
   join public.sessions s on s.id=sf.session_id
   where s.client_request_id='12121212-0000-4000-8000-000000000001'),
  1,
  'valid post-activity feeling is persisted'
);

select ok(
  exists(
    select 1
    from pg_constraint c
    where c.conname='session_adaptations_other_text_requires_other'
  ),
  'adaptation text invariant also exists at table level'
);

select * from finish();
rollback;
