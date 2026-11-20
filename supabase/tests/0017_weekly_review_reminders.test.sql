begin;
select plan(17);

select has_function(
  'public','schedule_weekly_review_reminders',
  array['integer','timestamp with time zone'],
  'weekly reminder scheduler exists'
);
select function_privs_are(
  'public','schedule_weekly_review_reminders',
  array['integer','timestamp with time zone'],
  'service_role',array['EXECUTE'],
  'service role can schedule weekly reminders'
);
select function_privs_are(
  'public','schedule_weekly_review_reminders',
  array['integer','timestamp with time zone'],
  'authenticated',array[]::text[],
  'authenticated cannot schedule reminders globally'
);
select has_function(
  'private','reconcile_weekly_review_reminders',
  array['uuid','timestamp with time zone','integer'],
  'per-user weekly reminder reconciler exists'
);
select function_privs_are(
  'private','reconcile_weekly_review_reminders',
  array['uuid','timestamp with time zone','integer'],
  'authenticated',array[]::text[],
  'authenticated cannot call private reminder reconciler'
);
select has_function(
  'public','notification_job_still_deliverable',
  array['uuid','uuid'],
  'final delivery guard exists'
);
select function_privs_are(
  'public','notification_job_still_deliverable',
  array['uuid','uuid'],
  'authenticated',array[]::text[],
  'authenticated cannot call delivery guard'
);
select isnt_empty(
  $$select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='schedule_weekly_review_reminders'
      and p.proconfig::text like '%search_path=public, private%'$$,
  'scheduler fixes search_path'
);

insert into auth.users(id,email) values
('dddddddd-dddd-4ddd-8ddd-dddddddddddd','weekly-reminder@myrte.test');
insert into public.profiles(
  user_id,display_name,social_handle,timezone,review_day_of_week,review_time_local
) values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd','Weekly Reminder','weeklyreminder',
  'Europe/Paris',7,'18:00'
);
insert into public.notification_preferences(
  user_id,category,enabled,quiet_hours_start,quiet_hours_end
) values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd','weekly_review_reminder',true,'22:00','08:00'
);

set local role service_role;
set local request.jwt.claim.role='service_role';

select lives_ok(
  $$select public.schedule_weekly_review_reminders(2,'2026-10-05 10:00:00+00'::timestamptz)$$,
  'scheduler can reconcile reminders'
);
reset role;
select is(
  (select count(*)::int from private.notification_jobs
   where user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and category='weekly_review_reminder' and status='pending'),
  3,
  'current week plus two future weeks are scheduled'
);
select is(
  (select min(due_at) from private.notification_jobs
   where user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and category='weekly_review_reminder' and status='pending'),
  '2026-10-11 16:00:00+00'::timestamptz,
  'chosen Sunday 18:00 Europe/Paris is stored as the correct UTC instant'
);
set local role service_role;
set local request.jwt.claim.role='service_role';
select lives_ok(
  $$select public.schedule_weekly_review_reminders(2,'2026-10-05 10:00:00+00'::timestamptz)$$,
  'scheduler replay is idempotent'
);
reset role;
select is(
  (select count(*)::int from private.notification_jobs
   where user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and category='weekly_review_reminder' and status='pending'),
  3,
  'scheduler replay does not duplicate weekly reminders'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-dddd-4ddd-8ddd-dddddddddddd';

select lives_ok(
  $$select public.submit_weekly_review('2026-10-05'::date,'','no',null,'17171717-0000-4000-8000-000000000001'::uuid)$$,
  'submitting the weekly review succeeds'
);
reset role;
select is(
  (select status from private.notification_jobs
   where user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and category='weekly_review_reminder'
     and weekly_review_week_start='2026-10-05'::date),
  'cancelled',
  'completed week reminder is cancelled'
);

update public.notification_preferences
set enabled=false
where user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  and category='weekly_review_reminder';

set local role service_role;
set local request.jwt.claim.role='service_role';

select lives_ok(
  $$select public.schedule_weekly_review_reminders(2,'2026-10-06 10:00:00+00'::timestamptz)$$,
  'scheduler accepts disabled reminder preference'
);
reset role;
select is(
  (select count(*)::int from private.notification_jobs
   where user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and category='weekly_review_reminder' and status='pending'),
  0,
  'disabling the category leaves no pending weekly reminder'
);

select * from finish();
rollback;
