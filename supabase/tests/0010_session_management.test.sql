begin;
select plan(11);

insert into auth.users(id,email) values
('cccccccc-cccc-4ccc-8ccc-cccccccccccc','session-owner@myrte.test');
insert into public.profiles(user_id,display_name,social_handle,timezone) values
('cccccccc-cccc-4ccc-8ccc-cccccccccccc','Session Owner','sessionowner','Europe/Paris');

set local role authenticated;
set local request.jwt.claim.sub = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

select lives_ok($$
  select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'datetime', current_date + 1, '18:00', null, 45, null, 'Test idempotence',
    'cccccccc-0000-4000-8000-000000000001'::uuid
  )
$$,'planned session can be created through RPC');

select is(
  (select id from public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'datetime', current_date + 1, '18:00', null, 45, null, 'Test idempotence',
    'cccccccc-0000-4000-8000-000000000001'::uuid
  )),
  (select id from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
  'same client request returns the same session'
);

select is(
  (select count(*)::int from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
  1,
  'idempotent replay does not duplicate the session'
);

select lives_ok($$
  select public.update_planned_session(
    (select id from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
    (select updated_at from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'week', null, null,
    (current_date - (extract(isodow from current_date)::int - 1))::date,
    45, null, 'Test idempotence', null, '{}'::smallint[], null
  )
$$,'planned session can be moved back to To place');

select is(
  (select current_planning_state::text from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
  'to_place',
  'week precision sets To place state'
);

select ok(
  exists(
    select 1 from public.session_planning_events e
    join public.sessions s on s.id=e.session_id
    where s.client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid
      and e.event_type='moved_to_unscheduled'
  ),
  'move is preserved as a planning event on the same session'
);

select is(
  (select count(distinct e.session_id)::int from public.session_planning_events e
   join public.sessions s on s.id=e.session_id
   where s.client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
  1,
  'move never creates a second session id'
);

select throws_ok($$
  select public.update_planned_session(
    (select id from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000001'::uuid),
    '2000-01-01T00:00:00Z'::timestamptz,
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date', current_date + 2, null, null, 45, null, null, null, '{}'::smallint[], null
  )
$$,'40001','conflict_or_not_found','stale optimistic concurrency token is rejected');

select lives_ok($$
  select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date', current_date + 3, null, null, null, null, null,
    'cccccccc-0000-4000-8000-000000000002'::uuid
  )
$$,'second planned session can be created for delete test');

select lives_ok($$
  select public.delete_planned_session(
    (select id from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000002'::uuid),
    (select updated_at from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000002'::uuid)
  )
$$,'delete RPC accepts an untouched planned session');

select is(
  (select count(*)::int from public.sessions where client_request_id='cccccccc-0000-4000-8000-000000000002'::uuid),
  0,
  'delete RPC removes the planned session'
);

select * from finish();
rollback;
