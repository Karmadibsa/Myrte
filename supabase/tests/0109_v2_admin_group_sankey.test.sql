begin;
select plan(5);

select has_function('public', 'admin_group_sankey', array[]::text[], 'admin_group_sankey exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220109';
  v_a uuid := '11111111-1111-4111-8111-111111110109';
  v_act uuid;
  v_s1 uuid := gen_random_uuid();
  v_s2 uuid := gen_random_uuid();
begin
  insert into auth.users(id, email) values
    (v_res, 'sk_res_0109@example.com'), (v_a, 'sk_a_0109@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0109', 'res_0109'), (v_a, 'A 0109', 'a_0109') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into public.activity_types(label, is_system, canonical_key) values ('Course 0109', true, 'run_0109')
  returning id into v_act;
  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at)
  values ('aaaaaaaa-0000-4000-8000-000000000109', 'T109A', v_a, 't', 't', now() - interval '20 days');

  insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision, planned_date,
    current_planning_state, result_status, result_recorded_at) values
    (v_s1, v_a, v_act, 'planned', 'date', (now() - interval '10 days')::date, 'scheduled', 'completed_as_planned', now()),
    (v_s2, v_a, v_act, 'planned', 'date', (now() - interval '9 days')::date, 'scheduled', 'cancelled', now());
  insert into public.session_result_reasons(session_id, reason_id, priority)
  select v_s2, id, 'primary' from public.reason_catalog where key = 'weather_conditions';
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110109';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110109","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_group_sankey()$$, '42501', 'admin_forbidden', 'member cannot read the group sankey');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220109';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220109","role":"authenticated","aal":"aal2"}';
select ok((public.admin_group_sankey()->>'sessions')::int >= 2, 'sessions are counted');
select ok(exists(select 1 from jsonb_array_elements(public.admin_group_sankey()->'context_to_outcome') l
  where l->>'context' = 'weather' and l->>'outcome' = 'cancelled'), 'weather cancellation flow exists');
select ok(exists(select 1 from jsonb_array_elements(public.admin_group_sankey()->'context_to_outcome') l
  where l->>'context' = 'normal' and l->>'outcome' = 'maintained'), 'normal maintained flow exists');
select * from finish();
rollback;
