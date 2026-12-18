begin;
select plan(16);

insert into auth.users(id,email) values
  ('11111111-1111-4111-8111-111111110103','v2_goals_a@example.com'),
  ('22222222-2222-4222-8222-222222220103','v2_goals_b@example.com');

select ok(
  (select relrowsecurity and relforcerowsecurity from pg_class where oid='public.user_goals'::regclass),
  'RLS is enabled and forced on user_goals'
);
select ok(
  not has_table_privilege('authenticated','public.user_goals','select')
  and not has_table_privilege('authenticated','public.user_goal_entries','select'),
  'browser role has no direct read on goal tables'
);

set local role authenticated;
set local request.jwt.claims='{"sub":"11111111-1111-4111-8111-111111110103","role":"authenticated"}';

select is(
  public.create_my_goal('sport_cap','Courir 10 km','km',6,10)->>'current_value',
  '6.00',
  'a sport cap keeps its current value'
);
select is(
  jsonb_array_length(public.get_my_goals()->0->'entries'),
  1,
  'the first value opens the progress curve'
);
select is(
  public.record_my_goal_progress((public.get_my_goals()->0->>'id')::uuid,7)->>'start_value',
  '6.00',
  'recording progress never rewrites the starting point'
);
select is(
  jsonb_array_length(public.get_my_goals()->0->'entries'),
  1,
  'two records on the same day keep a single point'
);
select throws_ok(
  $$select public.create_my_goal('wellbeing','Monter 3 étages',null,11,10)$$,
  '22023','invalid_goal_value','a wellbeing marker stays between 1 and 10'
);
select throws_ok(
  $$select public.create_my_goal('weight','Perdre 5 kg')$$,
  '23514',null,'body weight is not a goal category'
);
select throws_ok(
  $$select public.create_my_goal('sport_cap','Course du 14 juin','km',null,10,'fixed_date')$$,
  '23514',null,'a fixed date needs a date'
);
select lives_ok(
  $$select public.create_my_goal('regularity','Tenir mon rythme '||n) from generate_series(1,5) n$$,
  'up to six active goals are accepted'
);
select throws_ok(
  $$select public.create_my_goal('regularity','Un de trop')$$,
  '22023','goal_limit_reached','a seventh active goal is refused'
);
select lives_ok(
  $$select public.set_my_goal_status((public.get_my_goals()->1->>'id')::uuid,'archived')$$,
  'a goal can be archived'
);

-- Another person must not see or change these goals.
select set_config('myrte.test_goal',public.get_my_goals()->0->>'id',true);
set local request.jwt.claims='{"sub":"22222222-2222-4222-8222-222222220103","role":"authenticated"}';
select is(public.get_my_goals(),'[]'::jsonb,'another account sees no goal');
select throws_ok(
  $$select public.record_my_goal_progress(current_setting('myrte.test_goal')::uuid,9)$$,
  'P0002','goal_not_found','another account cannot record progress'
);
select throws_ok(
  $$select public.delete_my_goal(current_setting('myrte.test_goal')::uuid)$$,
  'P0002','goal_not_found','another account cannot delete the goal'
);

set local role anon;
set local request.jwt.claims='{}';
select throws_ok(
  $$select public.get_my_goals()$$,
  '42501',null,'anon cannot call get_my_goals'
);

select * from finish();
rollback;
