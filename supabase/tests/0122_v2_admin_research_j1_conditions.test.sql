begin;
select plan(5);

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220122';
  v_a uuid := '11111111-1111-4111-8111-111111110122';
  v_act uuid;
  v_start date := date_trunc('week', now())::date;
begin
  insert into auth.users(id, email) values
    (v_res, 'j1_res_0122@example.com'), (v_a, 'j1_a_0122@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0122', 'res_0122'), (v_a, 'A 0122', 'a_0122') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into public.activity_types(label, is_system, canonical_key) values ('Course 0122', true, 'run_0122')
  returning id into v_act;
end;
$$;


-- Mesure de référence (la base de CI peut contenir d'autres séances).
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220122';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220122","role":"authenticated","aal":"aal2"}';
select set_config('t.base', (public.admin_group_sankey()->>'sessions'), false);
reset role;
do $$
declare
  v_act uuid := (select id from public.activity_types where canonical_key = 'run_0122');
  v_a uuid := '11111111-1111-4111-8111-111111110122';
  v_start date := date_trunc('week', now())::date;
begin
  -- Inscrite un mercredi (il y a deux semaines) : J1 est le lundi suivant.
  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at)
  values ('aaaaaaaa-0000-4000-8000-000000000122', 'T122A', v_a, 't', 't',
          (v_start - 14 + 2) + time '12:00');
  -- Séance le jour d'inscription (avant J1) : hors fenêtre.
  insert into public.sessions(user_id, activity_type_id, origin, planning_precision, planned_date,
    current_planning_state, result_status, result_recorded_at)
  values (v_a, v_act, 'planned', 'date', v_start - 14 + 2, 'scheduled', 'cancelled', now());
end;
$$;

select is(private.study_j1(timestamptz '2026-12-16 12:00+01'), date '2026-12-21', 'a Wednesday enrolment starts J1 the next Monday');
select is(private.study_j1(timestamptz '2026-12-21 08:00+01'), date '2026-12-21', 'a Monday enrolment is J1 itself');

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220122';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220122","role":"authenticated","aal":"aal2"}';
select is((public.admin_group_sankey()->>'sessions')::int, current_setting('t.base')::int, 'a session before J1 is outside the 28-day window');

reset role;
do $$
declare
  v_act uuid := (select id from public.activity_types where canonical_key = 'run_0122');
  v_start date := date_trunc('week', now())::date;
begin
  insert into public.sessions(user_id, activity_type_id, origin, planning_precision, planned_date,
    current_planning_state, result_status, result_recorded_at, day_conditions)
  values ('11111111-1111-4111-8111-111111110122', v_act, 'planned', 'date', v_start - 7, 'scheduled',
          'completed_as_planned', now(), array['weather']);
end;
$$;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220122';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220122","role":"authenticated","aal":"aal2"}';
select is((public.admin_group_sankey()->>'sessions')::int, current_setting('t.base')::int + 1, 'a session after J1 is counted');
select ok(exists(select 1 from jsonb_array_elements(public.admin_group_sankey()->'source_to_context') l
  where l->>'context' = 'weather'), 'the day condition weather drives the Sankey context');
select * from finish();
rollback;
