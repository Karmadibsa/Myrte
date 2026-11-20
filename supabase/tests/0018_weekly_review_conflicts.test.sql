begin;
select plan(14);

select ok(
  not has_table_privilege('authenticated','public.weekly_reviews','INSERT'),
  'weekly review inserts require the guarded RPC'
);
select ok(
  not has_table_privilege('authenticated','public.weekly_reviews','UPDATE'),
  'weekly review updates require the guarded RPC'
);
select ok(
  not has_table_privilege('authenticated','public.weekly_reviews','DELETE'),
  'weekly review deletes require the guarded RPC'
);
select has_function(
  'public','submit_weekly_review',
  array['date','text','weekly_change_answer','timestamp with time zone','uuid'],
  'concurrency-safe weekly review RPC exists'
);
select function_privs_are(
  'public','submit_weekly_review',
  array['date','text','weekly_change_answer','timestamp with time zone','uuid'],
  'authenticated',array['EXECUTE'],
  'authenticated can use concurrency-safe weekly review RPC'
);

insert into auth.users(id,email) values
('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','weekly-conflict@myrte.test');
insert into public.profiles(user_id,display_name,social_handle,timezone) values
('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','Weekly Conflict','weeklyconflict','Europe/Paris');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

select lives_ok($$
  select public.submit_weekly_review(
    '2026-10-05'::date,'Première version','unsure',null,
    'eeeeeeee-0000-4000-8000-000000000001'::uuid
  )
$$,'first weekly review can be created');

select is(
  (select count(*)::int from public.weekly_reviews
   where user_id=auth.uid() and week_start='2026-10-05'::date),
  1,
  'first submission creates exactly one weekly review'
);

select lives_ok($$
  select public.submit_weekly_review(
    '2026-10-05'::date,'Première version','unsure','2000-01-01T00:00:00Z'::timestamptz,
    'eeeeeeee-0000-4000-8000-000000000001'::uuid
  )
$$,'same client request replays idempotently even with a stale expected timestamp');

select is(
  (select count(*)::int from public.weekly_reviews
   where user_id=auth.uid() and week_start='2026-10-05'::date),
  1,
  'idempotent replay never duplicates the review'
);

select throws_ok($$
  select public.submit_weekly_review(
    '2026-10-05'::date,'Écrasement interdit','yes',null,
    'eeeeeeee-0000-4000-8000-000000000002'::uuid
  )
$$,'40001','weekly_review_conflict',
  'a new request cannot overwrite an existing review without expected_updated_at');

select lives_ok($$
  select public.submit_weekly_review(
    '2026-10-05'::date,'Version mise à jour','yes',
    (select updated_at from public.weekly_reviews where user_id=auth.uid() and week_start='2026-10-05'::date),
    'eeeeeeee-0000-4000-8000-000000000003'::uuid
  )
$$,'matching expected_updated_at allows an explicit update');

select is(
  (select helped_or_complicated_text from public.weekly_reviews
   where user_id=auth.uid() and week_start='2026-10-05'::date),
  'Version mise à jour',
  'explicit update stores the new weekly text'
);

select lives_ok($$
  select public.submit_weekly_review(
    '2026-10-05'::date,'Version mise à jour','yes','2000-01-01T00:00:00Z'::timestamptz,
    'eeeeeeee-0000-4000-8000-000000000003'::uuid
  )
$$,'latest request id can replay safely after a lost response');

select throws_ok($$
  select public.submit_weekly_review(
    '2026-10-05'::date,'Version obsolète','no','2000-01-01T00:00:00Z'::timestamptz,
    'eeeeeeee-0000-4000-8000-000000000004'::uuid
  )
$$,'40001','weekly_review_conflict',
  'stale expected_updated_at is rejected');

select * from finish();
rollback;
