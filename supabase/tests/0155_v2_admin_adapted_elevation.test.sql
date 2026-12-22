begin;
select plan(8);

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220155';
  v_user uuid := '11111111-1111-4111-8111-000000155001';
  v_trail uuid := (select id from public.activity_types where canonical_key = 'trail_running' and is_system);
  v_monday date;
  v_id uuid;
  s record;
begin
  insert into auth.users(id, email)
  values (v_res, 'dplus_res_0155@example.com'), (v_user, 'dplus_0155@example.com');
  insert into public.profiles(user_id, display_name, social_handle)
  values (v_res, 'Res 0155', 'res_0155'), (v_user, 'D 0155', 'dplus_0155')
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role) values (v_res, 'researcher_admin') on conflict do nothing;
  insert into private.study_participants(participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at)
  values ('T155', v_user, 't', 't', now() - interval '40 days');
  select private.study_j1(enrolled_at) into v_monday
  from private.study_participants where participant_code = 'T155';

  -- Séances du mercredi, réponse le mercredi à midi. noted : heures entre la réponse et la note.
  for s in select * from (values
    (1, 'completed_adapted', 100, 2, true),        -- notée après la réponse
    (2, 'completed_adapted', 200, -2, false),      -- notée le jour même, avant la réponse
    (3, 'completed_adapted', 400, -48, false),     -- prévue par la personne deux jours avant
    (4, 'completed_adapted', 800, -2, true),       -- venue de la semaine-type
    (5, 'completed_as_planned', 1600, 2, false)    -- pas une séance adaptée
  ) v(n, status, gain, noted, routine) loop
    v_id := ('cccccccc-0000-4000-8000-00000015500' || s.n)::uuid;
    insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision,
      planned_date, current_planning_state, result_status, result_recorded_at)
    values (v_id, v_user, v_trail, 'planned', 'date', v_monday + 2, 'scheduled',
      s.status::public.session_result_status,
      ((v_monday + 2) + time '12:00') at time zone 'Europe/Paris');
    insert into public.session_details(session_id, user_id, elevation_gain_meters, from_routine, updated_at)
    values (v_id, v_user, s.gain, s.routine,
      (((v_monday + 2) + time '12:00') at time zone 'Europe/Paris') + make_interval(hours => s.noted));
  end loop;
end;
$$;

create function pg_temp.gain(n int) returns int language sql as $$
  select private.adapted_elevation_gain(('cccccccc-0000-4000-8000-00000015500' || n)::uuid)
$$;
select is(pg_temp.gain(1), 100, 'elevation noted after the answer is done');
select is(pg_temp.gain(2), 200, 'elevation noted by the person the same day is done');
select is(pg_temp.gain(3), null, 'elevation planned two days before is not done');
select is(pg_temp.gain(4), null, 'elevation from the routine is not done');
select is(pg_temp.gain(5), null, 'a session done as planned is not adapted volume');

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220155';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220155","role":"authenticated","aal":"aal2"}';
select is((select p->>'adapted_gain_meters' from jsonb_array_elements(public.admin_adaptation_metrics()->'participants') p
  where p->>'participant_code' = 'T155'), '300', 'M_adapt sums the elevation really done');
select is((select p->>'adapted' from jsonb_array_elements(public.admin_adaptation_metrics()->'participants') p
  where p->>'participant_code' = 'T155'), '4', 'the other counts do not change');
select ok((public.admin_adaptation_metrics()->'total'->>'adapted_gain_meters')::int >= 300, 'the total covers the cohort');

reset role;
select * from finish();
rollback;
