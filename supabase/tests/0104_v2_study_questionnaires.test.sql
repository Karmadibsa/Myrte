begin;
select plan(42);

insert into auth.users(id,email) values
  ('11111111-1111-4111-8111-111111110104','v2_study_a@example.com'),
  ('22222222-2222-4222-8222-222222220104','v2_study_b@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
  ('11111111-1111-4111-8111-111111110104','Study A','study_a_104'),
  ('22222222-2222-4222-8222-222222220104','Study B','study_b_104');
insert into public.practice_profiles(
  user_id,current_situation,realistic_min_sessions_per_week,normal_sessions_per_week
) values('11111111-1111-4111-8111-111111110104','irregular',1,3);

-- Builders keep the assertions readable.
create function pg_temp.base_answers() returns jsonb language sql as $$
  select '{"a1":4,"a2":2,"a3":3,"a4":4,"a5":5,"a6":3,"a7":2,"b1":6}'::jsonb
$$;
create function pg_temp.app_answers() returns jsonb language sql as $$
  select pg_temp.base_answers()||'{"c1":2,"c2a":5,"c2b":"unused","c4":1,
    "c3":{"circle":4,"support":"unused","outings":"unused","challenges":3,"community":"unused"}}'::jsonb
$$;
create function pg_temp.final_answers() returns jsonb language sql as $$
  select pg_temp.app_answers()||'{"d1":8,"d2":"adjusted","d2_causes":["weather"],"d2_story":"Pluie, marche plus courte",
    "d3":true,"d3_changes":["backup"],"d5_keep_feature":"backup","d5_improve_area":"entry",
    "d4a":{"circle":"favorable","support":"unused","outings":"unused","challenges":"neutral","community":"unused"},
    "d4b":{"circle":"favorable","support":"unused","outings":"unused","challenges":"neutral","community":"unused"},
    "d4_pressure":["challenges"]}'::jsonb
$$;
-- Moves the study clock to day N counted from J1 (first Monday of the follow-up,
-- Livrable 2 §4.3): the participant enrols on Monday 2027-01-11 (J1) and the
-- study date is overridden for the rest of the transaction, so that the day
-- numbers never depend on the weekday the suite happens to run on.
create function pg_temp.move_to_day(p_day integer) returns void
language plpgsql security definer as $$
begin
  execute format(
    'create or replace function private.study_today() returns date language sql stable as $f$ select %L::date $f$',
    date '2027-01-11'+(p_day-1)
  );
  update private.study_participants
  set enrolled_at=timestamp '2027-01-11 12:00' at time zone 'Europe/Paris',
      consent_verified_at=timestamp '2027-01-11 12:00' at time zone 'Europe/Paris',
      last_seen_on=date '2027-01-11'+(p_day-2)
  where user_id='11111111-1111-4111-8111-111111110104';
end;
$$;

select is(
  (select enrollment_open from private.study_settings),false,
  'enrolment is closed by default until the DPIA is signed off'
);
select ok(
  not has_table_privilege('authenticated','private.study_questionnaire_responses','select'),
  'browser role cannot read questionnaire answers directly'
);

set local role authenticated;
set local request.jwt.claims='{"sub":"11111111-1111-4111-8111-111111110104","role":"authenticated"}';
select is(public.get_my_study_overview()->>'enrollment','closed','a closed study says so');
select throws_ok(
  $$select public.join_study(true,true,'notice-v2','2.0.0')$$,
  '22023','study_enrollment_closed','nobody joins a closed study'
);

reset role;
update private.study_settings set enrollment_open=true,max_participants=200;
set local role authenticated;

select is(public.get_my_study_overview()->>'enrollment','open','an open study can be joined');
select throws_ok(
  $$select public.join_study(true,false,'notice-v2','2.0.0')$$,
  '22023','study_consent_required','both consents are required'
);
select throws_ok(
  $$select public.join_study(true,true,'notice-v1','2.0.0')$$,
  '40001','study_notice_outdated','consent must refer to the current notice'
);
select matches(
  public.join_study(true,true,'notice-v2','2.0.0')->>'participant_code','^P[0-9]{2,}$',
  'joining gives a pseudonymous code'
);
select is(
  public.join_study(true,true,'notice-v2','2.0.0')->>'already','true',
  'joining twice never creates a second participant'
);
select is(
  public.get_my_study_overview()->'due'->>'milestone','J0',
  'the initial questionnaire is due right after joining'
);
select is(
  public.get_my_study_overview()->'due'->>'can_defer','false',
  'the initial questionnaire cannot be postponed: it opens the app'
);
select throws_ok(
  $$select public.defer_my_questionnaire('J0')$$,
  '22023','questionnaire_not_deferrable','J0 refuses a postponement'
);
select is(
  public.get_my_study_overview()->'targets'->>'weekly_sessions','3',
  'B1 shows the rhythm the person chose'
);

select throws_ok(
  $$select public.submit_my_questionnaire('J0',pg_temp.base_answers(),'2.0.0')$$,
  '22023','invalid_answer:profile','the initial form needs its profile answers'
);
select throws_ok(
  $$select public.submit_my_questionnaire('J0',pg_temp.base_answers()||'{"a1":6}','2.0.0')$$,
  '22023','invalid_answer:a1','an out-of-scale answer is refused'
);
select throws_ok(
  $$select public.submit_my_questionnaire('J0',pg_temp.base_answers()||'{"age_band":"25_34",
    "gender":"undisclosed","situation":"irregular","rhythm":"1","obstacles":["work"],"weight":80}','2.0.0')$$,
  '22023','unknown_answer_key','an unexpected field is refused, not stored'
);
select throws_ok(
  $$select public.submit_my_questionnaire('J14',pg_temp.app_answers(),'2.0.0')$$,
  '22023','questionnaire_not_available','a form cannot be answered before its window'
);

-- Goals are injected into the questionnaire.
select lives_ok(
  $$select public.create_my_goal('sport_cap','Courir 10 km','km',6,10)$$,'a sport cap is added'
);
select throws_ok(
  $$select public.submit_my_questionnaire('J0',pg_temp.base_answers()||'{"age_band":"25_34",
    "gender":"undisclosed","situation":"irregular","rhythm":"1","obstacles":["work"]}','2.0.0')$$,
  '40001','study_targets_changed','every displayed goal needs a score'
);
select lives_ok(
  $$select public.submit_my_questionnaire('J0',pg_temp.base_answers()||'{"age_band":"25_34",
    "gender":"undisclosed","situation":"irregular","rhythm":"1","obstacles":["work"]}'
    ||jsonb_build_object(
      'goal_scores',jsonb_build_object(public.get_my_goals()->0->>'id',5),
      'goal_values',jsonb_build_object(public.get_my_goals()->0->>'id',7)),'2.0.0')$$,
  'a complete initial questionnaire is stored'
);
select is(public.get_my_goals()->0->>'current_value','7.00','B2 also updates the goal curve');
select is(
  jsonb_typeof(public.get_my_study_overview()->'due'),'null',
  'nothing is due once J0 is answered'
);
select lives_ok(
  $$select public.set_my_goal_status((public.get_my_goals()->0->>'id')::uuid,'achieved')$$,
  'the goal is achieved'
);

reset role;
select is(
  (select r.targets->'goals'->0->>'title' from private.study_questionnaire_responses r
   join private.study_participants sp on sp.id=r.study_participant_id
   where sp.user_id='11111111-1111-4111-8111-111111110104'),
  'Courir 10 km','the exact target shown at J0 is kept with the answers'
);

-- J14: window of five days, postponed once.
select pg_temp.move_to_day(14);
set local role authenticated;
select is(public.get_my_study_overview()->'due'->>'kind','mid','J14 opens on day 14');
select lives_ok($$select public.defer_my_questionnaire('J14')$$,'J14 can be postponed');
select is(
  public.get_my_study_overview()->'due'->>'deferred','true','a postponed form stays quiet today'
);
select throws_ok(
  $$select public.defer_my_questionnaire('J14')$$,
  '22023','questionnaire_not_deferrable','it can be postponed only once'
);
select lives_ok(
  $$select public.submit_my_questionnaire('J14',pg_temp.app_answers(),'2.0.0')$$,
  'a postponed form can still be answered'
);
reset role;
select pg_temp.move_to_day(19);
set local role authenticated;
select is(
  jsonb_typeof(public.get_my_study_overview()->'due'),'null','nothing is due outside the windows'
);

reset role;
select pg_temp.move_to_day(32);
set local role authenticated;
select throws_ok(
  $$select public.submit_my_questionnaire('J28',
    pg_temp.final_answers()||'{"d2_causes":["illness"]}','2.0.0')$$,
  '22023','invalid_answer:final_choices','an unknown tap answer is refused'
);
select lives_ok(
  $$select public.submit_my_questionnaire('J28',pg_temp.final_answers(),'2.0.0')$$,
  'J28 can be answered on its last day'
);

-- Fourteen days away: the pause form comes first.
reset role;
select pg_temp.move_to_day(56);
update private.study_participants set last_seen_on=private.study_today()-20
where user_id='11111111-1111-4111-8111-111111110104';
set local role authenticated;
select is(public.get_my_study_overview()->'due'->>'kind','pause','the pause form has priority');
select lives_ok(
  $$select public.submit_my_questionnaire(public.get_my_study_overview()->'due'->>'milestone',
    '{"e1":["holidays"]}','2.0.0')$$,
  'the pause form takes one answer'
);
select is(
  public.get_my_study_overview()->'due'->>'milestone','J56',
  'the regular milestone comes back after the pause form'
);

select lives_ok(
  $$select public.create_my_goal('wellbeing','Monter trois étages sans être essoufflé')$$,
  'a wellbeing marker is added'
);
select lives_ok(
  $$select public.submit_my_questionnaire('J56',pg_temp.app_answers()||jsonb_build_object(
    'goal_scores',jsonb_build_object((select g->>'id' from jsonb_array_elements(public.get_my_goals()) g
      where g->>'category'='wellbeing'),8)),'2.0.0')$$,
  'follow-up forms use the goals active that day'
);
select is(
  (select g->>'current_value' from jsonb_array_elements(public.get_my_goals()) g
   where g->>'category'='wellbeing'),'8.00','B3 feeds the wellbeing curve'
);

-- Withdrawal keeps the answers until the person chooses (migration 0111), then erasing is final.
-- Back on the real clock: the withdrawal date cannot precede the (simulated) enrolment.
reset role;
create or replace function private.study_today() returns date language sql stable
  as $$ select (now() at time zone 'Europe/Paris')::date $$;
update private.study_participants
set enrolled_at=now()-interval '2 days',consent_verified_at=now()-interval '2 days'
where user_id='11111111-1111-4111-8111-111111110104';
set local role authenticated;
select lives_ok($$select * from public.withdraw_from_study()$$,'the person can withdraw');
reset role;
select is(
  (select count(*)::int from private.study_questionnaire_responses r
   join private.study_participants sp on sp.id=r.study_participant_id
   where sp.user_id='11111111-1111-4111-8111-111111110104'),
  5,'withdrawing alone keeps the answers until the person chooses'
);
set local role authenticated;
select lives_ok($$select public.choose_study_withdrawal_data('delete')$$,'the person chooses to delete');
reset role;
select is(
  (select count(*)::int from private.study_questionnaire_responses r
   join private.study_participants sp on sp.id=r.study_participant_id
   where sp.user_id='11111111-1111-4111-8111-111111110104'),
  0,'choosing deletion erases every questionnaire answer'
);

select * from finish();
rollback;
