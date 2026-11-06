begin;
select plan(8);

insert into auth.users(id,email)
values ('aaaaaaaa-1111-4111-8111-111111111111','stale@myrte.test');

insert into private.notification_jobs(
  id,user_id,category,weekly_review_week_start,due_at,status,idempotency_key,claimed_at,claim_token,retry_count
) values (
  'aaaaaaaa-0000-4000-8000-000000000001',
  'aaaaaaaa-1111-4111-8111-111111111111',
  'weekly_review_reminder',
  '2026-10-05'::date,
  now()-interval '20 minutes',
  'processing',
  'stale-claim-test',
  now()-interval '20 minutes',
  'aaaaaaaa-0000-4000-8000-000000000011',
  0
);

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.release_stale_notification_jobs(10),
  1,
  'stale worker claim is released'
);

reset role;

select is(
  (select status from private.notification_jobs
   where id='aaaaaaaa-0000-4000-8000-000000000001'),
  'pending',
  'first stale claim returns to pending'
);

select is(
  (select retry_count from private.notification_jobs
   where id='aaaaaaaa-0000-4000-8000-000000000001'),
  1,
  'stale claim consumes retry budget'
);

select ok(
  (select due_at>now() from private.notification_jobs
   where id='aaaaaaaa-0000-4000-8000-000000000001'),
  'released stale claim receives backoff'
);

update private.notification_jobs
set status='processing',
    claimed_at=now()-interval '20 minutes',
    claim_token='aaaaaaaa-0000-4000-8000-000000000012',
    retry_count=2
where id='aaaaaaaa-0000-4000-8000-000000000001';

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.release_stale_notification_jobs(10),
  1,
  'stale claim at retry ceiling is processed'
);

select throws_ok(
  $$select public.release_stale_notification_jobs(0)$$,
  '23514',
  'invalid_stale_window',
  'zero stale window is rejected'
);

reset role;

select is(
  (select status from private.notification_jobs
   where id='aaaaaaaa-0000-4000-8000-000000000001'),
  'failed',
  'retry ceiling turns repeated stale claims terminal'
);

select is(
  (select last_error_code from private.notification_jobs
   where id='aaaaaaaa-0000-4000-8000-000000000001'),
  'stale_claim_retry_exhausted',
  'terminal stale claim records explicit reason'
);

select * from finish();
rollback;
