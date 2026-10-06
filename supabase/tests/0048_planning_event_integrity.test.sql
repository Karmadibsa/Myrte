begin;
select plan(8);

select has_function(
  'private','validate_planning_event_integrity',
  array[]::text[],
  'planning event integrity guard exists'
);

select has_index(
  'public','session_planning_events','session_planning_events_one_created_per_session',
  'one created planning event per session is indexed uniquely'
);

insert into auth.users(id,email) values
('14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa','planning-a@myrte.test'),
('15151515-bbbb-4bbb-8bbb-bbbbbbbbbbbb','planning-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone) values
('14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Planning A','planning_a','Europe/Paris'),
('15151515-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Planning B','planning_b','Europe/Paris');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where is_system order by id limit 1),
    'date',
    current_date,
    null,
    null,
    30,
    null,
    null,
    '14141414-0000-4000-8000-000000000001'::uuid
  )$$,
  'planned session creates a valid created event'
);

reset role;

select is(
  (select count(*)::int
   from public.session_planning_events e
   join public.sessions s on s.id=e.session_id
   where s.user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and e.event_type='created'),
  1,
  'created event exists exactly once'
);

select throws_ok(
  $$insert into public.session_planning_events(
    session_id,user_id,event_type,new_precision,new_date
  ) values (
    (select id from public.sessions
     where user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    '15151515-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'rescheduled',
    'date',
    current_date
  )$$,
  '23514',
  'planning_event_owner_mismatch',
  'planning event cannot claim another owner'
);

select throws_ok(
  $$insert into public.session_planning_events(
    session_id,user_id,event_type,new_precision,new_date
  ) values (
    (select id from public.sessions
     where user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    '14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'created',
    'date',
    current_date
  )$$,
  '23505',
  null,
  'a second created event is rejected'
);

select throws_ok(
  $$insert into public.session_planning_events(
    session_id,user_id,event_type,
    previous_precision,previous_date,
    new_precision,new_date
  ) values (
    (select id from public.sessions
     where user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    '14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'rescheduled',
    'date',current_date,
    'date',current_date
  )$$,
  '23514',
  'planning_event_has_no_change',
  'rescheduled event must represent a real change'
);

select throws_ok(
  $$insert into public.session_planning_events(
    session_id,user_id,event_type,
    previous_precision,previous_date,
    new_precision,new_date
  ) values (
    (select id from public.sessions
     where user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    '14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'moved_to_unscheduled',
    'date',current_date,
    'date',current_date+1
  )$$,
  '23514',
  'invalid_move_to_unscheduled_transition',
  'move-to-unscheduled must actually end in week precision'
);

select throws_ok(
  $$insert into public.session_planning_events(
    session_id,user_id,event_type,
    previous_precision,previous_date,
    new_precision,new_date,
    occurred_at
  ) values (
    (select id from public.sessions
     where user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    '14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'rescheduled',
    'date',current_date,
    'date',current_date+1,
    (select created_at-interval '1 second' from public.sessions
     where user_id='14141414-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1)
  )$$,
  '23514',
  'planning_event_before_session',
  'planning event cannot predate its session'
);

select * from finish();
rollback;
