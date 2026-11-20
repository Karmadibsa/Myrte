begin;
select plan(5);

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
    '55555555-5555-4555-8555-555555555551'::uuid
  )$$,
  'planned session exists for result timestamp test'
);

select lives_ok(
  $$select public.record_session_result(
    (select id from public.sessions
     where user_id=auth.uid()
       and client_request_id='55555555-5555-4555-8555-555555555551'::uuid),
    (select updated_at from public.sessions
     where user_id=auth.uid()
       and client_request_id='55555555-5555-4555-8555-555555555551'::uuid),
    'completed_as_planned'::public.session_result_status,
    null::timestamptz,
    30,
    null::integer,
    null::uuid,
    2::smallint
  )$$,
  'completed result can record feeling without inventing actual start timestamp'
);

select is(
  (select actual_started_at
   from public.sessions
   where user_id=auth.uid()
     and client_request_id='55555555-5555-4555-8555-555555555551'::uuid),
  null::timestamptz,
  'report time is not stored as activity start time'
);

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
    '55555555-5555-4555-8555-555555555552'::uuid
  )$$,
  'second planned session exists for future guard'
);

select throws_ok(
  $$select public.record_session_result(
    (select id from public.sessions
     where user_id=auth.uid()
       and client_request_id='55555555-5555-4555-8555-555555555552'::uuid),
    (select updated_at from public.sessions
     where user_id=auth.uid()
       and client_request_id='55555555-5555-4555-8555-555555555552'::uuid),
    'completed_as_planned'::public.session_result_status,
    now()+interval '1 hour',
    30
  )$$,
  '23514',
  'actual_started_at_in_future',
  'explicit actual start timestamp cannot be materially in the future'
);

select * from finish();
rollback;
