begin;
select plan(20);

select ok(
  not has_table_privilege('authenticated','public.notification_preferences','INSERT'),
  'global notification preference insert requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.notification_preferences','UPDATE'),
  'global notification preference update requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.notification_preferences','DELETE'),
  'global notification preference delete is not a direct client mutation'
);
select ok(
  not has_table_privilege('authenticated','public.notification_person_preferences','INSERT'),
  'person notification preference insert requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.notification_person_preferences','UPDATE'),
  'person notification preference update requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.notification_person_preferences','DELETE'),
  'person notification preference delete requires RPC'
);

select has_function(
  'public','set_notification_preference',
  array['notification_category','boolean','time without time zone','time without time zone'],
  'global notification preference RPC exists'
);
select has_function(
  'public','set_notification_quiet_hours',
  array['time without time zone','time without time zone'],
  'quiet-hours RPC exists'
);
select has_function(
  'public','set_person_notification_preference',
  array['uuid','notification_category','boolean'],
  'person notification preference RPC exists'
);

insert into auth.users(id,email) values
('77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa','notify-a@myrte.test'),
('88888888-bbbb-4bbb-8bbb-bbbbbbbbbbbb','notify-b@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone,review_day_of_week,review_time_local
) values
('77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Notify A','notify_a','Europe/Paris',7,'18:00'),
('88888888-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Notify B','notify_b','Europe/Paris',7,'18:00');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.set_person_notification_preference(
    '88888888-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'encouragement_received',
    false
  )$$,
  '23514',
  'accepted_friendship_required',
  'person notification preference cannot be prepared before friendship'
);

reset role;
insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '77777777-0000-4000-8000-000000000001',
  '77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '88888888-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'accepted',
  now()
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_person_notification_preference(
    '88888888-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'encouragement_received',
    false
  )$$,
  'accepted friend can receive a person-level notification preference'
);

reset role;

select is(
  (select enabled
   from public.notification_person_preferences
   where user_id='77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and source_user_id='88888888-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and category='encouragement_received'),
  false,
  'person-level notification preference is persisted'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_notification_preference(
    'session_reminder',true,'22:00','08:00'
  )$$,
  'session reminder preference accepts a coherent quiet window'
);

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'datetime',
    current_date+1,
    '18:00',
    null,
    30,
    null,
    null,
    '77777777-0000-4000-8000-000000000002'::uuid
  )$$,
  'future session can create a reminder job'
);

reset role;
select is(
  (select count(*)::int
   from private.notification_jobs j
   join public.sessions s on s.id=j.session_id
   where s.client_request_id='77777777-0000-4000-8000-000000000002'::uuid
     and j.category='session_reminder'
     and j.status='pending'),
  1,
  'one pending session reminder exists before disabling the category'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_notification_preference(
    'session_reminder',false,'22:00','08:00'
  )$$,
  'disabling a category succeeds'
);

reset role;
select is(
  (select count(*)::int
   from private.notification_jobs j
   join public.sessions s on s.id=j.session_id
   where s.client_request_id='77777777-0000-4000-8000-000000000002'::uuid
     and j.category='session_reminder'
     and j.status='pending'),
  0,
  'disabling the category immediately removes pending delivery work'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='77777777-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_notification_quiet_hours('23:00','07:00')$$,
  'quiet hours are saved atomically for all categories'
);

select is(
  (select count(*)::int
   from public.get_my_notification_preferences()
   where quiet_hours_start='23:00'
     and quiet_hours_end='07:00'),
  5,
  'all notification categories share the chosen quiet window'
);

select throws_ok(
  $$select public.set_notification_quiet_hours('22:00','22:00')$$,
  '23514',
  'quiet_hours_must_differ',
  'ambiguous equal quiet-hour bounds are rejected'
);

select * from finish();
rollback;
