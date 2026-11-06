begin;
select plan(15);

select ok(
  exists(
    select 1 from information_schema.columns
    where table_schema='private'
      and table_name='notification_jobs'
      and column_name='retry_count'
  ),
  'notification jobs track bounded retries'
);

select ok(
  exists(
    select 1 from information_schema.columns
    where table_schema='private'
      and table_name='notification_jobs'
      and column_name='last_attempt_at'
  ),
  'notification jobs track last attempt time'
);

select has_function(
  'public','retry_notification_job',
  array['uuid','uuid','text'],
  'retry RPC exists'
);

select has_function(
  'public','cancel_notification_job',
  array['uuid','uuid','text'],
  'cancel RPC exists'
);

select function_privs_are(
  'public','retry_notification_job',
  array['uuid','uuid','text'],
  'authenticated',
  array[]::text[],
  'authenticated clients cannot retry worker jobs'
);

select function_privs_are(
  'public','retry_notification_job',
  array['uuid','uuid','text'],
  'service_role',
  array['EXECUTE'],
  'service role can retry worker jobs'
);

insert into auth.users(id,email)
values ('99999999-aaaa-4aaa-8aaa-aaaaaaaaaaaa','retry@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values (
  '99999999-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Retry Test',
  'retry_test',
  'Europe/Paris'
);

insert into public.notification_preferences(user_id,category,enabled)
values (
  '99999999-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'friendship_action',
  true
);

insert into private.notification_jobs(
  id,user_id,category,weekly_review_week_start,due_at,status,idempotency_key,claimed_at,claim_token
) values (
  '99999999-0000-4000-8000-000000000001',
  '99999999-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'weekly_review_reminder',
  '2026-10-05'::date,
  now(),
  'processing',
  'retry-test-1',
  now(),
  '99999999-0000-4000-8000-000000000011'
);

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.retry_notification_job(
    '99999999-0000-4000-8000-000000000001',
    '99999999-0000-4000-8000-000000000011',
    'push_503'
  ),
  'pending',
  'first transient failure is requeued'
);

reset role;

select is(
  (select retry_count from private.notification_jobs
   where id='99999999-0000-4000-8000-000000000001'),
  1,
  'retry count increments'
);

select is(
  (select status from private.notification_jobs
   where id='99999999-0000-4000-8000-000000000001'),
  'pending',
  'job returns to pending after first transient failure'
);

select ok(
  (select due_at>now() from private.notification_jobs
   where id='99999999-0000-4000-8000-000000000001'),
  'retry is delayed instead of being immediately reclaimed'
);

update private.notification_jobs
set status='processing',
    claim_token='99999999-0000-4000-8000-000000000012',
    claimed_at=now(),
    due_at=now()
where id='99999999-0000-4000-8000-000000000001';

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.retry_notification_job(
    '99999999-0000-4000-8000-000000000001',
    '99999999-0000-4000-8000-000000000012',
    'push_503'
  ),
  'pending',
  'second transient failure is still requeued'
);

reset role;

update private.notification_jobs
set status='processing',
    claim_token='99999999-0000-4000-8000-000000000013',
    claimed_at=now(),
    due_at=now()
where id='99999999-0000-4000-8000-000000000001';

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.retry_notification_job(
    '99999999-0000-4000-8000-000000000001',
    '99999999-0000-4000-8000-000000000013',
    'push_503'
  ),
  'failed',
  'third transient failure reaches the retry ceiling'
);

reset role;

select is(
  (select status from private.notification_jobs
   where id='99999999-0000-4000-8000-000000000001'),
  'failed',
  'retry exhaustion is terminal'
);

insert into private.notification_jobs(
  id,user_id,category,weekly_review_week_start,due_at,status,idempotency_key,claimed_at,claim_token
) values (
  '99999999-0000-4000-8000-000000000002',
  '99999999-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'weekly_review_reminder',
  '2026-10-12'::date,
  now(),
  'processing',
  'retry-test-2',
  now(),
  '99999999-0000-4000-8000-000000000021'
);

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.cancel_notification_job(
    '99999999-0000-4000-8000-000000000002',
    '99999999-0000-4000-8000-000000000021',
    'no_active_subscription'
  ),
  true,
  'worker can cancel an undeliverable claimed job'
);

reset role;

select is(
  (select status from private.notification_jobs
   where id='99999999-0000-4000-8000-000000000002'),
  'cancelled',
  'cancel RPC records terminal cancellation without failure'
);

select * from finish();
rollback;
