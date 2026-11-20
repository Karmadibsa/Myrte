begin;
select plan(8);

select lives_ok(
  $$insert into auth.users(id,email)
    values ('eeeeeeee-9999-4999-8999-999999999999','bounds@myrte.test')$$,
  'test user can be created'
);

select lives_ok(
  $$insert into public.sessions(
    user_id,activity_type_id,origin,planning_precision,planned_date,
    planned_duration_minutes,planned_distance_meters,current_planning_state
  ) values (
    'eeeeeeee-9999-4999-8999-999999999999',
    (select id from public.activity_types where canonical_key='cycling'),
    'planned','date',current_date,10080,10000000,'scheduled'
  )$$,
  'generous upper bounds remain accepted'
);

select throws_ok(
  $$insert into public.sessions(
    user_id,activity_type_id,origin,planning_precision,planned_date,
    planned_duration_minutes,current_planning_state
  ) values (
    'eeeeeeee-9999-4999-8999-999999999999',
    (select id from public.activity_types where canonical_key='cycling'),
    'planned','date',current_date,10081,'scheduled'
  )$$,
  '23514',
  null,
  'planned duration above seven days is rejected'
);

select throws_ok(
  $$insert into public.sessions(
    user_id,activity_type_id,origin,planning_precision,planned_date,
    planned_distance_meters,current_planning_state
  ) values (
    'eeeeeeee-9999-4999-8999-999999999999',
    (select id from public.activity_types where canonical_key='cycling'),
    'planned','date',current_date,10000001,'scheduled'
  )$$,
  '23514',
  null,
  'planned distance above ten thousand kilometres is rejected'
);

select throws_ok(
  $$update public.sessions
    set actual_duration_minutes=10081
    where user_id='eeeeeeee-9999-4999-8999-999999999999'$$,
  '23514',
  null,
  'actual duration above bound is rejected'
);

select throws_ok(
  $$update public.sessions
    set actual_distance_meters=10000001
    where user_id='eeeeeeee-9999-4999-8999-999999999999'$$,
  '23514',
  null,
  'actual distance above bound is rejected'
);

select throws_ok(
  $$update public.sessions
    set planned_duration_minutes=0
    where user_id='eeeeeeee-9999-4999-8999-999999999999'$$,
  '23514',
  null,
  'zero duration remains rejected'
);

select throws_ok(
  $$update public.sessions
    set planned_distance_meters=0
    where user_id='eeeeeeee-9999-4999-8999-999999999999'$$,
  '23514',
  null,
  'zero distance remains rejected'
);

select * from finish();
rollback;
