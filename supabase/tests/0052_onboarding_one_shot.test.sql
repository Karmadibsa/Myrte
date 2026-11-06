begin;
select plan(5);

insert into auth.users(id,email)
values ('aaaaaaaa-5555-4555-8555-555555555555','onboarding-once@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-5555-4555-8555-555555555555';

select lives_ok(
  $$select public.complete_onboarding(
    'Onboarding Once',
    'onboarding_once',
    'starting'::public.current_situation,
    'Pourquoi',
    'Objectif initial',
    1::smallint,
    2::smallint,
    array[(select id from public.activity_types where canonical_key='walking_hiking')],
    'Europe/Paris'
  )$$,
  'first onboarding completion succeeds'
);

select ok(
  (select onboarding_completed_at is not null
   from public.profiles
   where user_id=auth.uid()),
  'first onboarding records completion timestamp'
);

select throws_ok(
  $$select public.complete_onboarding(
    'Changed Name',
    'changed_handle',
    'stable'::public.current_situation,
    'Nouveau pourquoi',
    'Objectif contourné',
    3::smallint,
    4::smallint,
    array[(select id from public.activity_types where canonical_key='running')],
    'Europe/Paris'
  )$$,
  '23514',
  'onboarding_already_completed',
  'completed onboarding cannot be replayed as a settings bypass'
);

select is(
  (select goal_text
   from public.practice_profiles
   where user_id=auth.uid()),
  'Objectif initial',
  'rejected replay does not change practice profile'
);

select is(
  (select count(*)::int
   from public.user_activity_preferences
   where user_id=auth.uid()),
  1,
  'rejected replay does not replace activity preferences'
);

select * from finish();
rollback;
