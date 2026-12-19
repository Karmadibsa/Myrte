begin;
select plan(25);

-- 1. J1 = premier lundi du suivi (Livrable 2 §4.3)
select is(private.study_j1(timestamp '2027-01-07 12:00' at time zone 'Europe/Paris'), date '2027-01-11',
  'enrolled on a Thursday: J1 is the next Monday');
select is(private.study_j1(timestamp '2027-01-11 08:00' at time zone 'Europe/Paris'), date '2027-01-11',
  'enrolled on a Monday: J1 is that very day');
select is(private.study_j1(timestamp '2027-01-10 23:30' at time zone 'Europe/Paris'), date '2027-01-11',
  'enrolled on a Sunday: J1 is the next day');
select is(private.study_j1(timestamp '2027-01-11 00:30' at time zone 'Europe/Paris'), date '2027-01-11',
  'the Paris calendar day decides, not the UTC one');

-- 2. Jalons depuis J1 (inscription le jeudi 7 janvier 2027, J1 = lundi 11)
insert into auth.users(id,email) values
  ('11111111-1111-4111-8111-111111110121','v2_j1_a@example.com'),
  ('22222222-2222-4222-8222-222222220121','v2_j1_b@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
  ('11111111-1111-4111-8111-111111110121','J1 A','j1_a_121'),
  ('22222222-2222-4222-8222-222222220121','J1 B','j1_b_121');
insert into private.study_participants(
  participant_code,user_id,study_version,app_version_at_entry,enrolled_at,consent_verified_at,last_seen_on
) values (
  'P121','11111111-1111-4111-8111-111111110121','v','1',
  timestamp '2027-01-07 12:00' at time zone 'Europe/Paris',
  timestamp '2027-01-07 12:00' at time zone 'Europe/Paris',date '2027-01-07'
);

create function pg_temp.due(p_today date) returns text language sql security definer as $$
  select private.study_due_questionnaire(sp,p_today)->>'milestone'
  from private.study_participants sp where sp.participant_code='P121'
$$;

select is(pg_temp.due(date '2027-01-07'), 'J0', 'J0 is available at enrolment');
select is(pg_temp.due(date '2027-01-21'), 'J0',
  'two weeks after enrolment is not J14 yet (it used to be)');
select is(pg_temp.due(date '2027-01-23'), 'J0', 'J0 stays open until J13');
select is(pg_temp.due(date '2027-01-24'), 'J14', 'J14 opens on the 14th day counted from J1');
select is(pg_temp.due(date '2027-01-28'), 'J14', 'J14 lasts five days (J14 to J18)');
select is(pg_temp.due(date '2027-01-29'), null, 'nothing is due after the window');
select is(pg_temp.due(date '2027-02-07'), 'J28', 'J28 opens on the 28th day counted from J1');
select is(pg_temp.due(date '2027-02-11'), 'J28', 'J28 lasts five days (J28 to J32)');

-- 3. Volet E / E1 et D2
select lives_ok(
  $$select private.assert_questionnaire_answers('pause','{"e1":["too_long","time"]}'::jsonb,'{}'::jsonb)$$,
  'E1 accepts « saisie trop longue ou contraignante »');
select throws_ok(
  $$select private.assert_questionnaire_answers('pause','{"e1":["nope"]}'::jsonb,'{}'::jsonb)$$,
  '22023','invalid_answer:e1','E1 still refuses unknown options');

create function pg_temp.final_answers(p_causes jsonb) returns jsonb language sql as $$
  select '{"a1":4,"a2":2,"a3":3,"a4":4,"a5":5,"a6":3,"a7":2,"b1":6,"c1":2,"c2a":5,"c2b":"unused","c4":1,
    "c3":{"circle":4,"support":"unused","outings":"unused","challenges":3,"community":"unused"},
    "d1":8,"d2":"adjusted","d2_story":"Pluie","d3":true,"d3_changes":["backup"],
    "d5_keep_feature":"backup","d5_improve_area":"entry",
    "d4a":{"circle":"favorable","support":"unused","outings":"unused","challenges":"neutral","community":"unused"},
    "d4b":{"circle":"favorable","support":"unused","outings":"unused","challenges":"neutral","community":"unused"},
    "d4_pressure":["challenges"]}'::jsonb||jsonb_build_object('d2_causes',p_causes)
$$;
select lives_ok(
  $$select private.assert_questionnaire_answers('final',
    pg_temp.final_answers('["weather","late_work","fatigue","low_motivation","mild_discomfort"]'),'{}'::jsonb)$$,
  'D2 accepts the five conditions of the closed list');
select throws_ok(
  $$select private.assert_questionnaire_answers('final',pg_temp.final_answers('["other"]'),'{}'::jsonb)$$,
  '22023','invalid_answer:final_choices','D2 no longer has a free « other » cause');

-- 4. Conditions du jour portées par la séance
do $$
declare
  v_act uuid;
begin
  select id into v_act from public.activity_types where canonical_key = 'running';
  insert into public.sessions(
    id, user_id, activity_type_id, origin, planning_precision, planned_date,
    planned_duration_minutes, current_planning_state
  ) values
    ('33333333-3333-4333-8333-333333330121','11111111-1111-4111-8111-111111110121',v_act,'planned','date',current_date,30,'scheduled'),
    ('33333333-3333-4333-8333-333333330122','11111111-1111-4111-8111-111111110121',v_act,'planned','date',current_date,30,'scheduled'),
    ('33333333-3333-4333-8333-333333330123','11111111-1111-4111-8111-111111110121',v_act,'planned','date',current_date,30,'scheduled');
end;
$$;

select throws_ok(
  $$update public.sessions set day_conditions=array['rain'] where id='33333333-3333-4333-8333-333333330121'$$,
  '23514', null, 'the table itself refuses a condition outside the closed list');

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110121';

select is(
  (select day_conditions from public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333330121',
    (select updated_at from public.sessions where id='33333333-3333-4333-8333-333333330121'),
    'completed_as_planned', null, null, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null,
    'aaaaaaaa-0121-4000-8000-000000000001', array['fatigue','weather','fatigue'])),
  array['weather','fatigue'],
  'a result records several conditions, deduplicated, in the canonical order');

select is(
  (select day_conditions from public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333330121',
    (select updated_at from public.sessions where id='33333333-3333-4333-8333-333333330121'),
    'completed_as_planned', null, null, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null,
    'aaaaaaaa-0121-4000-8000-000000000001', array['weather','fatigue'])),
  array['weather','fatigue'],
  'replaying the same request is idempotent');

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333330121',
    (select updated_at from public.sessions where id='33333333-3333-4333-8333-333333330121'),
    'completed_as_planned', null, null, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null,
    'aaaaaaaa-0121-4000-8000-000000000001', array['weather'])$$,
  '23514','client_request_id_reused_with_different_payload',
  'the same request with other conditions is refused');

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333330122',
    (select updated_at from public.sessions where id='33333333-3333-4333-8333-333333330122'),
    'completed_as_planned', null, null, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null,
    'aaaaaaaa-0121-4000-8000-000000000002', array['rain'])$$,
  '22023','invalid_day_condition','an unknown condition is refused');

select is(
  (select day_conditions from public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333330122',
    (select updated_at from public.sessions where id='33333333-3333-4333-8333-333333330122'),
    'cancelled', null, null, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null,
    'aaaaaaaa-0121-4000-8000-000000000003')),
  '{}'::text[], 'conditions stay optional');

select is(
  (public.set_session_day_conditions('33333333-3333-4333-8333-333333330123',
    array['late_work','mild_discomfort']))->'day_conditions',
  '["late_work","mild_discomfort"]'::jsonb,
  'conditions can be set before the result (Plan B card)');

select is(
  (public.activate_session_plan_b('33333333-3333-4333-8333-333333330123',
    array['low_motivation'], false, false))->'day_conditions',
  '["low_motivation"]'::jsonb,
  'activating Plan B takes the closed list too');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220121';
select throws_ok(
  $$select public.set_session_day_conditions('33333333-3333-4333-8333-333333330123',array['weather'])$$,
  'P0002','session_not_found','another member cannot touch the session');

select * from finish();
rollback;
