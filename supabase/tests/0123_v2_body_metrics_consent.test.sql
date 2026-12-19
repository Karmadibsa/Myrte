begin;
select plan(25);

insert into auth.users(id,email) values
  ('11111111-1111-4111-8111-111111110123','v2_body_a@example.com'),
  ('22222222-2222-4222-8222-222222220123','v2_body_b@example.com');

select ok(
  (select relrowsecurity and relforcerowsecurity from pg_class where oid='public.body_metric_entries'::regclass)
  and (select relrowsecurity and relforcerowsecurity from pg_class where oid='public.body_metrics_consents'::regclass),
  'RLS is enabled and forced on both body metric tables'
);
select ok(
  not has_table_privilege('authenticated','public.body_metric_entries','select')
  and not has_table_privilege('authenticated','public.body_metric_entries','insert')
  and not has_table_privilege('authenticated','public.body_metrics_consents','select')
  and not has_table_privilege('anon','public.body_metric_entries','select'),
  'browser roles have no direct access to body metric tables'
);
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in (
     'get_my_body_metrics','grant_my_body_metrics_consent','withdraw_my_body_metrics_consent',
     'record_my_body_metric','delete_my_body_metric')
   and has_function_privilege('anon',p.oid,'execute')),
  0,
  'anon can execute none of the body metric functions'
);
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname in ('public','private')
     and p.prosrc ilike '%body_metric%'
     and p.proname not in (
       'get_my_body_metrics','grant_my_body_metrics_consent','withdraw_my_body_metrics_consent',
       'record_my_body_metric','delete_my_body_metric','body_metrics_state')),
  0,
  'no admin, export or sharing function reads body metrics'
);

set local role authenticated;
set local request.jwt.claims='{"sub":"11111111-1111-4111-8111-111111110123","role":"authenticated"}';

select throws_ok(
  $$select public.record_my_body_metric('weight_kg',72.4)$$,
  '42501','consent_required','recording needs a consent first'
);
select is(
  public.get_my_body_metrics()->'consent','null'::jsonb,
  'a new person has no consent'
);
select throws_ok(
  $$select public.grant_my_body_metrics_consent('everything')$$,
  '22023','invalid_scope','unknown scope is refused'
);
select is(
  public.grant_my_body_metrics_consent('weight')->'consent'->>'scope','weight',
  'consent to weight alone is recorded'
);
select is(
  public.record_my_body_metric('weight_kg',72.44)->'entries'->0->>'value','72.4',
  'weight is recorded and rounded to one decimal'
);
select throws_ok(
  $$select public.record_my_body_metric('waist_cm',80)$$,
  '42501','consent_required','waist is refused under a weight-only consent'
);
select throws_ok(
  $$select public.record_my_body_metric('weight_kg',10)$$,
  '22023','invalid_value','an implausible weight is refused'
);
select throws_ok(
  $$select public.record_my_body_metric('weight_kg',70,current_date+5)$$,
  '22023','invalid_date','a future date is refused'
);
select throws_ok(
  $$select public.record_my_body_metric('height_cm',170)$$,
  '22023','invalid_metric','only weight and waist exist'
);
select is(
  jsonb_array_length(public.record_my_body_metric('weight_kg',71.9)->'entries'),1,
  'two records on the same day keep a single point'
);
select is(
  public.grant_my_body_metrics_consent('weight_and_waist')->'consent'->>'scope','weight_and_waist',
  'widening the consent opens a new one'
);
select is(
  jsonb_array_length(public.record_my_body_metric('waist_cm',81.5)->'entries'),2,
  'waist is accepted under the wider consent'
);
select is(
  jsonb_array_length(public.grant_my_body_metrics_consent('weight')->'entries'),1,
  'narrowing the consent deletes the waist values it no longer covers'
);

reset role;
select is(
  (select count(*)::int from public.body_metrics_consents where user_id='11111111-1111-4111-8111-111111110123'),
  3,
  'consent history keeps one closed row per change plus the active one'
);
select is(
  (select count(*)::int from public.body_metrics_consents
   where user_id='11111111-1111-4111-8111-111111110123' and withdrawn_at is null),
  1,
  'only one consent is active at a time'
);

set local role authenticated;
set local request.jwt.claims='{"sub":"22222222-2222-4222-8222-222222220123","role":"authenticated"}';

select is(
  jsonb_array_length(public.get_my_body_metrics()->'entries'),0,
  'another account sees none of these values'
);
select is(
  jsonb_array_length(public.delete_my_body_metric('weight_kg',(now() at time zone 'Europe/Paris')::date)->'entries'),0,
  'another account cannot delete them either'
);

set local request.jwt.claims='{"sub":"11111111-1111-4111-8111-111111110123","role":"authenticated"}';
select is(
  jsonb_array_length(public.get_my_body_metrics()->'entries'),1,
  'the owner still has the weight value after the other account tried to delete it'
);
select is(
  jsonb_array_length(public.withdraw_my_body_metrics_consent()->'entries'),0,
  'withdrawing the consent deletes every value'
);
select throws_ok(
  $$select public.record_my_body_metric('weight_kg',72)$$,
  '42501','consent_required','recording is refused after withdrawal'
);

set local role anon;
set local request.jwt.claims='{}';
select throws_ok(
  $$select public.get_my_body_metrics()$$,
  '42501',null,'anon cannot read body metrics'
);

select * from finish();
rollback;
