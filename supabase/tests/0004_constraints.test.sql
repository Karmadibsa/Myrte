begin;
select plan(8);

select throws_ok(
  $$insert into public.profiles(user_id,display_name,social_handle) values(gen_random_uuid(),'Test','x')$$,
  '23503',
  null,
  'profile requires an auth user before social_handle validation can be exercised'
);

select ok(
  exists(select 1 from pg_constraint where conname='sessions_origin_shape'),
  'session origin shape constraint exists'
);
select ok(
  exists(select 1 from pg_constraint where conname='sessions_planning_shape'),
  'session planning shape constraint exists'
);
select ok(
  exists(select 1 from pg_constraint where conname='sessions_result_origin'),
  'session result/origin constraint exists'
);
select ok(
  exists(select 1 from pg_constraint where conname='sessions_cancelled_has_no_actual'),
  'cancelled session cannot carry actual metrics'
);
select ok(
  exists(select 1 from pg_constraint where conname='session_adaptations_any_change'),
  'adaptation requires at least one changed dimension'
);
select ok(
  exists(select 1 from pg_constraint where conname='trend_evidence_has_source'),
  'trend evidence requires a source'
);
select ok(
  exists(select 1 from pg_indexes where indexname='session_result_reasons_primary_unique'),
  'only one primary result reason per session'
);

select * from finish();
rollback;
