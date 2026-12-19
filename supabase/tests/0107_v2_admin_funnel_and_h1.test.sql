begin;
select plan(10);

select has_function('public', 'admin_study_funnel', array[]::text[], 'admin_study_funnel exists');
select has_function('public', 'admin_h1_classification', array[]::text[], 'admin_h1_classification exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220107';
  v_fav uuid := '11111111-1111-4111-8111-111111110107';
  v_unf uuid := '11111111-1111-4111-8111-111111110207';
  v_ne  uuid := '11111111-1111-4111-8111-111111110307';
  v_act uuid;
  v_s uuid;
  v_p uuid;
begin
  insert into auth.users(id, email) values
    (v_res, 'h1_res_0107@example.com'), (v_fav, 'h1_fav_0107@example.com'),
    (v_unf, 'h1_unf_0107@example.com'), (v_ne, 'h1_ne_0107@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0107', 'res_0107'), (v_fav, 'Fav 0107', 'fav_0107'),
    (v_unf, 'Unf 0107', 'unf_0107'), (v_ne, 'Ne 0107', 'ne_0107')
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;

  insert into public.activity_types(label, is_system, canonical_key) values ('Course 0107', true, 'run_0107')
  returning id into v_act;

  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at) values
    ('aaaaaaaa-0000-4000-8000-000000000107', 'T107A', v_fav, 't', 't', now() - interval '40 days'),
    ('aaaaaaaa-0000-4000-8000-000000000207', 'T107B', v_unf, 't', 't', now() - interval '40 days'),
    ('aaaaaaaa-0000-4000-8000-000000000307', 'T107C', v_ne, 't', 't', now() - interval '40 days');

  -- Favorable : séance adaptée tracée + C2a=4, C1=2, d2=adjusted
  insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision,
    planned_date, current_planning_state, result_status, result_recorded_at)
  values (gen_random_uuid(), v_fav, v_act, 'planned', 'date',
    (now() - interval '30 days')::date, 'scheduled', 'completed_adapted', now() - interval '30 days');
  -- Défavorable : séance annulée (imprévu) sans ajustement tracé, C2a=2
  insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision,
    planned_date, current_planning_state, result_status, result_recorded_at)
  values (gen_random_uuid(), v_unf, v_act, 'planned', 'date',
    (now() - interval '30 days')::date, 'scheduled', 'cancelled', now() - interval '30 days');

  insert into private.study_questionnaire_responses(study_participant_id, milestone, kind,
    study_day, answers, targets, app_version, submitted_at) values
    ('aaaaaaaa-0000-4000-8000-000000000107', 'J0', 'initial', 0, '{}', '{}', 't', now() - interval '40 days'),
    ('aaaaaaaa-0000-4000-8000-000000000107', 'J14', 'mid', 14, '{}', '{}', 't', now() - interval '26 days'),
    ('aaaaaaaa-0000-4000-8000-000000000107', 'J28', 'final', 28, '{"c1":2,"c2a":4,"d1":7,"d2":"adjusted","d3":true}', '{}', 't', now() - interval '12 days'),
    ('aaaaaaaa-0000-4000-8000-000000000207', 'J0', 'initial', 0, '{}', '{}', 't', now() - interval '40 days'),
    ('aaaaaaaa-0000-4000-8000-000000000207', 'J14', 'mid', 14, '{}', '{}', 't', now() - interval '26 days'),
    ('aaaaaaaa-0000-4000-8000-000000000207', 'J28', 'final', 28, '{"c1":3,"c2a":2,"d1":4,"d2":"cancelled","d3":false}', '{}', 't', now() - interval '12 days');
  -- T107C : aucun questionnaire de suivi, arrêt avant J14
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110107';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110107","role":"authenticated","aal":"aal2"}';

select throws_ok($$select public.admin_study_funnel()$$, '42501', 'admin_forbidden', 'member cannot read the funnel');
select throws_ok($$select public.admin_h1_classification()$$, '42501', 'admin_forbidden', 'member cannot read H1 classification');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220107';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220107","role":"authenticated","aal":"aal2"}';

select ok((public.admin_study_funnel()->>'enrolled')::int >= 3, 'funnel counts enrolled participants');
select ok((select (s->>'count')::int >= 2 from jsonb_array_elements(public.admin_study_funnel()->'steps') s where s->>'key' = 'j28'),
  'funnel counts the two J28 responses');
select is(
  (select p->>'category' from jsonb_array_elements(public.admin_h1_classification()->'participants') p where p->>'participant_code' = 'T107A'),
  'favorable', 'adapted + C2a>=4 + C1<=3 is favorable');
select is(
  (select p->>'category' from jsonb_array_elements(public.admin_h1_classification()->'participants') p where p->>'participant_code' = 'T107B'),
  'unfavorable', 'unforeseen without traced adjustment and C2a<=2 is unfavorable');
select is(
  (select p->>'category' from jsonb_array_elements(public.admin_h1_classification()->'participants') p where p->>'participant_code' = 'T107C'),
  'not_evaluable', 'stop before J14 is not evaluable');
select is(public.admin_h1_classification()->>'verdict', 'insufficient', 'fewer than 5 evaluable cases is insufficient');

select * from finish();
rollback;
