begin;
select plan(8);

insert into auth.users(id,email)
values ('dddddddd-7777-4777-8777-777777777771','reminder-reenable@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone
) values (
  'dddddddd-7777-4777-8777-777777777771',
  'Reminder Reenable',
  'reminder_reenable',
  'Europe/Paris'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.set_notification_preference(
    'session_reminder',true,'22:00','08:00'
  )$$,
  'session reminders can be enabled'
);

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'datetime',
    current_date+2,
    '18:00',
    null,
    30,
    null,
    null,
    'dddddddd-7777-4777-8777-777777777772'::uuid
  )$$,
  'future datetime session creates reminder'
);

reset role;

select ok(
  exists(
    select 1
    from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='dddddddd-7777-4777-8777-777777777772'::uuid
      and j.status='pending'
      and j.due_at=j.session_scheduled_for-interval '30 minutes'
  ),
  'initial reminder is scheduled 30 minutes before session'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.set_notification_preference(
    'session_reminder',false,'22:00','08:00'
  )$$,
  'session reminders can be disabled'
);

reset role;

select is(
  (
    select count(*)::int
    from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='dddddddd-7777-4777-8777-777777777772'::uuid
      and j.status='pending'
  ),
  0,
  'disabling removes pending reminder work'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.set_notification_preference(
    'session_reminder',true,'22:00','08:00'
  )$$,
  'session reminders can be re-enabled'
);

reset role;

select is(
  (
    select count(*)::int
    from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='dddddddd-7777-4777-8777-777777777772'::uuid
      and j.status='pending'
  ),
  1,
  're-enabling rebuilds exactly one pending reminder'
);

select ok(
  exists(
    select 1
    from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='dddddddd-7777-4777-8777-777777777772'::uuid
      and j.status='pending'
      and j.session_scheduled_for is not null
      and j.due_at=j.session_scheduled_for-interval '30 minutes'
      and j.due_at>now()
  ),
  're-enabled reminder is still scheduled for its normal future instant, not immediately'
);

select * from finish();
rollback;
