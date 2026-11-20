begin;
select plan(10);

select ok(
  exists(select 1 from information_schema.columns
         where table_schema='private' and table_name='notification_jobs' and column_name='session_scheduled_for'),
  'notification jobs keep the planned session instant snapshot'
);
select ok(
  exists(
    select 1 from pg_trigger t
    join pg_class c on c.oid=t.tgrelid
    join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='private' and c.relname='notification_jobs'
      and t.tgname='notification_jobs_prepare_session_reminder' and not t.tgisinternal
  ),
  'session reminder preparation trigger exists'
);

insert into auth.users(id,email) values
('ffffffff-ffff-4fff-8fff-ffffffffffff','session-reminder@myrte.test');
insert into public.profiles(user_id,display_name,social_handle,timezone) values
('ffffffff-ffff-4fff-8fff-ffffffffffff','Session Reminder','sessionreminder','Europe/Paris');
insert into public.notification_preferences(user_id,category,enabled) values
('ffffffff-ffff-4fff-8fff-ffffffffffff','session_reminder',true);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='ffffffff-ffff-4fff-8fff-ffffffffffff';

select lives_ok($$
  select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'datetime',current_date+1,'18:00',null,30,null,null,
    'ffffffff-0000-4000-8000-000000000001'::uuid
  )
$$,'datetime session creates a reminder through the guarded insertion path');

reset role;
select is(
  (select count(*)::int from private.notification_jobs j
   join public.sessions s on s.id=j.session_id
   where s.client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid
     and j.category='session_reminder' and j.status='pending'),
  1,
  'exactly one pending reminder exists'
);
select ok(
  exists(
    select 1
    from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid
      and j.session_scheduled_for is not null
      and j.due_at=j.session_scheduled_for-interval '30 minutes'
  ),
  'reminder due_at is derived from its planned instant snapshot'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='ffffffff-ffff-4fff-8fff-ffffffffffff';

select lives_ok($$
  select public.update_planned_session(
    (select id from public.sessions where client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid),
    (select updated_at from public.sessions where client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid),
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'datetime',current_date+2,'19:00',null,30,null,null,null,'{}'::smallint[],null
  )
$$,'moving the session replaces the pending reminder');

reset role;
select is(
  (select count(*)::int from private.notification_jobs j
   join public.sessions s on s.id=j.session_id
   where s.client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid
     and j.category='session_reminder' and j.status='pending'),
  1,
  'move leaves one current pending reminder'
);
select ok(
  exists(
    select 1 from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid
      and j.category='session_reminder' and j.status='cancelled'
  ),
  'previous reminder is retained only as cancelled history'
);

update private.notification_jobs j
set due_at=now()-interval '1 minute'
from public.sessions s
where s.id=j.session_id
  and s.client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid
  and j.status='pending';

update public.sessions
set planned_time='20:00'
where client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid;

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  (select count(*)::int from public.claim_due_notification_jobs(10)
   where user_id='ffffffff-ffff-4fff-8fff-ffffffffffff'),
  0,
  'claim refuses a reminder whose session schedule changed'
);
reset role;
select ok(
  exists(
    select 1 from private.notification_jobs j
    join public.sessions s on s.id=j.session_id
    where s.client_request_id='ffffffff-0000-4000-8000-000000000001'::uuid
      and j.last_error_code='session_schedule_changed'
      and j.status='cancelled'
  ),
  'stale session reminder is cancelled before delivery'
);

select * from finish();
rollback;
