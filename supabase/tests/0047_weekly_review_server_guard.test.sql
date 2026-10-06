begin;
select plan(7);

select has_function(
  'private','validate_weekly_review_week',
  array[]::text[],
  'weekly review week guard exists'
);

select function_privs_are(
  'public','submit_weekly_review',
  array['date','text','weekly_change_answer'],
  'authenticated',
  array[]::text[],
  'legacy three-argument weekly review RPC is not client-executable'
);

select function_privs_are(
  'public','submit_weekly_review',
  array['date','text','weekly_change_answer','timestamp with time zone','uuid'],
  'authenticated',
  array['EXECUTE'],
  'guarded weekly review RPC remains client-executable'
);

insert into auth.users(id,email)
values ('13131313-aaaa-4aaa-8aaa-aaaaaaaaaaaa','weekly-guard@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone
) values (
  '13131313-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Weekly Guard',
  'weekly_guard',
  'Europe/Paris'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='13131313-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.submit_weekly_review(
    (
      (current_date-(extract(isodow from current_date)::int-1))::date
      + 7
    ),
    '',
    'unsure',
    null,
    '13131313-0000-4000-8000-000000000001'::uuid
  )$$,
  '23514',
  'weekly_review_in_future',
  'future weekly review is rejected server-side'
);

select lives_ok(
  $$select public.submit_weekly_review(
    (current_date-(extract(isodow from current_date)::int-1))::date,
    '',
    'unsure',
    null,
    '13131313-0000-4000-8000-000000000002'::uuid
  )$$,
  'current weekly review remains accepted'
);

reset role;

select throws_ok(
  $$insert into public.weekly_reviews(
    user_id,week_start,completed_at,factual_snapshot,wants_change
  ) values (
    '13131313-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (current_date-(extract(isodow from current_date)::int-1))::date+1,
    now(),
    '{}'::jsonb,
    'no'
  )$$,
  '23514',
  'week_start_must_be_monday',
  'direct invalid weekday is rejected by table trigger'
);

select throws_ok(
  $$insert into public.weekly_reviews(
    user_id,week_start,completed_at,factual_snapshot,wants_change
  ) values (
    '13131313-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (
      (current_date-(extract(isodow from current_date)::int-1))::date
      + 14
    ),
    now(),
    '{}'::jsonb,
    'no'
  )$$,
  '23514',
  'weekly_review_in_future',
  'direct future Monday is rejected by table trigger'
);

select * from finish();
rollback;
