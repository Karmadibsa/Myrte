begin;
select plan(8);

select has_function('public', 'admin_contract_adherence', array[]::text[], 'admin_contract_adherence exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220120';
  v_a uuid := '11111111-1111-4111-8111-111111110120';
  v_act uuid;
  v_monday date := date_trunc('week', now() - interval '14 days')::date;
begin
  insert into auth.users(id, email) values
    (v_res, 'ad_res_0120@example.com'), (v_a, 'ad_a_0120@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0120', 'res_0120'), (v_a, 'A 0120', 'a_0120') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into public.activity_types(label, is_system, canonical_key) values ('Course 0120', true, 'run_0120')
  returning id into v_act;
  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at)
  values ('aaaaaaaa-0000-4000-8000-000000000120', 'T120A', v_a, 't', 't', v_monday + interval '1 day');

  -- Semaine S1 : contrat initial 4, révisé 3 ; 2 faites, 1 « repos choisi ».
  insert into public.weekly_contracts(user_id, week_start, initial_count, revised_count)
  values (v_a, v_monday, 4, 3);
  insert into public.sessions(user_id, activity_type_id, origin, planning_precision, planned_date,
    current_planning_state, result_status, result_recorded_at) values
    (v_a, v_act, 'planned', 'date', v_monday + 1, 'scheduled', 'completed_as_planned', now()),
    (v_a, v_act, 'planned', 'date', v_monday + 2, 'scheduled', 'completed_plus', now()),
    (v_a, v_act, 'planned', 'date', v_monday + 3, 'scheduled', 'rest_decision', now());
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110120';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110120","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_contract_adherence()$$, '42501', 'admin_forbidden', 'member cannot read adherence');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220120';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220120","role":"authenticated","aal":"aal2"}';
select is((select (w->>'a_initial')::numeric from jsonb_array_elements(public.admin_contract_adherence()->'weeks') w where (w->>'week_index')::int = 1), 0.5::numeric, 'A_initial = 2 faites / contrat initial 4');
select is((select (w->>'a_actif')::numeric from jsonb_array_elements(public.admin_contract_adherence()->'weeks') w where (w->>'week_index')::int = 1), 1::numeric, 'A_actif = 2 faites / (3 - 1 repos) = 100 %');
select is((select (w->>'estimated_weeks')::int from jsonb_array_elements(public.admin_contract_adherence()->'weeks') w where (w->>'week_index')::int = 1), 0, 'a frozen contract is not flagged as estimated');
select is((public.admin_contract_adherence()->>'context_breakdown_available')::boolean, false, 'solo / duo / group breakdown is flagged unavailable');
select ok((public.admin_group_sankey()->>'rest_available')::boolean, 'rest outcome is available');
select ok(exists(select 1 from jsonb_array_elements(public.admin_group_sankey()->'context_to_outcome') l where l->>'outcome' = 'rest'), 'rest sessions have their own Sankey outcome');
select * from finish();
rollback;
