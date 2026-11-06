begin;
select plan(12);

select has_function(
  'private','validate_profile_identity_settings',
  array[]::text[],
  'profile identity settings trigger function exists'
);

insert into auth.users(id,email)
values ('12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa','onboarding-guard@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.complete_onboarding(
    'Guard Test','Guard_Handle','starting'::public.current_situation,'','',1::smallint,2::smallint,
    '{}'::uuid[],'Not/A_Timezone'
  )$$,
  '23514',
  'invalid_timezone',
  'onboarding rejects an unknown timezone'
);

select throws_ok(
  $$select public.complete_onboarding(
    'Guard Test','Guard_Handle','starting'::public.current_situation,repeat('x',2001),'',1::smallint,2::smallint,
    '{}'::uuid[],'Europe/Paris'
  )$$,
  '22001',
  'profile_text_too_long',
  'onboarding rejects oversized private text'
);

select throws_ok(
  $$select public.complete_onboarding(
    'Guard Test','Guard_Handle','starting'::public.current_situation,'','',1::smallint,2::smallint,
    array[
      (select id from public.activity_types where is_system order by id limit 1),
      (select id from public.activity_types where is_system order by id limit 1)
    ],
    'Europe/Paris'
  )$$,
  '23514',
  'duplicate_activity_type',
  'onboarding rejects duplicate activity identifiers'
);

select lives_ok(
  $$select public.complete_onboarding(
    'Guard Test','Guard_Handle','starting'::public.current_situation,'Pourquoi','Objectif',1::smallint,2::smallint,
    array[(select id from public.activity_types where is_system order by id limit 1)],
    'Europe/Paris'
  )$$,
  'valid onboarding remains accepted'
);

reset role;

select is(
  (select social_handle from public.profiles
   where user_id='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'guard_handle',
  'social handle is normalized to lowercase'
);

select is(
  (select timezone from public.profiles
   where user_id='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'Europe/Paris',
  'valid timezone is persisted'
);

select throws_ok(
  $$update public.practice_profiles
    set why_text=repeat('x',2001)
    where user_id='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  '23514',
  null,
  'table constraint rejects oversized why text'
);

select throws_ok(
  $$update public.profiles
    set review_day_of_week=2,review_time_local=null
    where user_id='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  '23514',
  null,
  'review day and time cannot become inconsistent'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.update_profile_settings(
    'Guard Test','Mixed_Case','stable'::public.current_situation,'Pourquoi','Objectif',
    1::smallint,3::smallint,null::smallint,null::time,'Europe/Paris'
  )$$,
  'profile settings update remains available'
);

reset role;

select is(
  (select social_handle from public.profiles
   where user_id='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'mixed_case',
  'profile settings use the same handle normalization'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='12121212-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.update_profile_settings(
    'Guard Test','mixed_case','stable'::public.current_situation,'','',1::smallint,3::smallint,null::smallint,null::time,'Mars/Olympus'
  )$$,
  '23514',
  'invalid_timezone',
  'profile settings reject an unknown timezone'
);

select * from finish();
rollback;
