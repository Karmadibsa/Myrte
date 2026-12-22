begin;
select plan(13);

do $$
declare
  v_axel uuid := '11111111-1111-4111-8111-111111110141';
  v_ami uuid := '22222222-2222-4222-8222-222222220141';
  v_res uuid := '33333333-3333-4333-8333-333333330141';
  v_act uuid;
  v_day date := date_trunc('week', current_date)::date - 7;
begin
  insert into auth.users(id, email) values
    (v_axel, 'repos_0141@example.com'), (v_ami, 'ami_0141@example.com'), (v_res, 'res_0141@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_axel, 'Repos 0141', 'repos_0141'), (v_ami, 'Ami 0141', 'ami_0141'), (v_res, 'Res 0141', 'res_0141')
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into public.friendships(requester_user_id, addressee_user_id, status, responded_at)
  values (v_axel, v_ami, 'accepted', now());
  -- Tout est partagé : même ainsi, un repos ne doit pas sortir.
  insert into public.sharing_presets(owner_user_id, audience, permission_key, allowed)
  select v_axel, a, k::public.sharing_permission_key, true
  from unnest(array['completed_activity','activity_type','result_status','moved_cancelled',
                    'reasons','duration_distance','feeling']) k,
       unnest(enum_range(null::public.sharing_audience)) a
  on conflict (owner_user_id, audience, permission_key) do update set allowed = true;

  select id into v_act from public.activity_types where canonical_key = 'running';
  insert into private.study_participants(participant_code, user_id, study_version, app_version_at_entry, enrolled_at)
  values ('T141A', v_axel, 't', 't', now() - interval '20 days');
  insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision, planned_date,
    planned_distance_meters, current_planning_state, result_status, actual_distance_meters,
    actual_activity_type_id, result_recorded_at)
  values
    ('44444444-4444-4444-8444-444444440141', v_axel, v_act, 'planned', 'date', v_day, 7000, 'scheduled',
     'completed_plus', 8000, v_act, now()),
    ('44444444-4444-4444-8444-444444440241', v_axel, v_act, 'planned', 'date', v_day + 2, 7000, 'scheduled',
     'rest_decision', null, null, now()),
    ('44444444-4444-4444-8444-444444440341', v_axel, v_act, 'planned', 'date', v_day + 4, 7000, 'scheduled',
     'cancelled', null, null, now());
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110141","role":"authenticated"}';

select is((public.get_my_session_flow_summary(28))->>'plus', '1', 'le Bilan compte « J''ai fait plus »');
select is((public.get_my_session_flow_summary(28))->>'rest', '1', 'le Bilan compte « Repos choisi »');
select is((public.get_my_session_flow_summary(28))->>'cancelled', '1', 'un repos n''est pas une annulation');
select is((public.get_my_session_flow_summary(28))->>'completed_total', '1', 'un repos n''est pas une séance faite');
select is(
  (select (f->>'as_planned')::int + (f->>'plus')::int + (f->>'plan_b')::int + (f->>'adapted')::int
        + (f->>'rescheduled')::int + (f->>'pending')::int + (f->>'rest')::int + (f->>'cancelled')::int
     from public.get_my_session_flow_summary(28) f),
  3, 'chaque séance prévue est comptée une seule fois'
);
select is(
  (public.get_my_week_kpis(date_trunc('week', current_date)::date - 7))->>'a_actif',
  '0.5000', 'A_actif : 1 séance faite sur 2, le repos sort du dénominateur'
);

set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220141","role":"authenticated"}';
select is(
  (select count(*)::int from public.get_social_recent_activity(50)
    where session_id = '44444444-4444-4444-8444-444444440141'),
  1, 'un ami voit une séance « J''ai fait plus » partagée'
);
select is(
  (select count(*)::int from public.get_social_recent_activity(50)
    where session_id = '44444444-4444-4444-8444-444444440241'),
  0, 'un ami ne voit jamais un repos choisi, même si tout est partagé'
);

set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333330141","role":"authenticated","aal":"aal2"}';
select is(
  (select row(completed_plus_count, rest_decision_count, cancelled_count)::text
     from public.admin_h1_weekly_metrics(date_trunc('week', current_date)::date - 7)
    where participant_code = 'T141A'),
  '(1,1,1)', 'la trame de l''administration sépare repos et annulation'
);

reset role;
delete from public.sessions where id = '44444444-4444-4444-8444-444444440341';
set local role authenticated;
select is(
  (select p->>'unforeseen' from jsonb_array_elements(public.admin_h1_classification()->'participants') p
    where p->>'participant_code' = 'T141A'),
  'false', 'H1 : un repos choisi, sans condition du jour, n''est pas un imprévu'
);
select is(
  (select p->>'adjustment_traced' from jsonb_array_elements(public.admin_h1_classification()->'participants') p
    where p->>'participant_code' = 'T141A'),
  'true', 'H1 : un repos choisi est un ajustement tracé (Livrable 2, Annexe E.2)'
);

reset role;
update public.sessions set day_conditions = array['fatigue']
 where id = '44444444-4444-4444-8444-444444440241';
set local role authenticated;
select is(
  (select p->>'unforeseen' from jsonb_array_elements(public.admin_h1_classification()->'participants') p
    where p->>'participant_code' = 'T141A'),
  'true', 'H1 : un repos avec une condition du jour est un imprévu'
);

reset role;
select ok(
  not has_function_privilege('anon', 'public.admin_h1_weekly_metrics(date)', 'execute'),
  'la trame reste fermée aux visiteurs'
);

select * from finish();
rollback;
