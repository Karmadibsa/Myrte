begin;
select plan(35);

-- Personnes 1 à 4 suivies, 5 = compte personnel du concepteur, 6 = amie hors étude.
create function pg_temp.u(n int) returns uuid language sql immutable as $$
  select ('11111111-1111-4111-8111-00000015300' || n)::uuid
$$;

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220153';
  v_run uuid := (select id from public.activity_types where canonical_key = 'running');
  v_commune public.communes.id%type := (select id from public.communes order by id limit 1);
  v_monday date;
  s record;
  v_id uuid;
begin
  insert into auth.users(id, email)
  select x, 'k_0153_' || n || '@example.com'
  from (select v_res as x, 0 as n union all select pg_temp.u(i), i from generate_series(1, 6) i) t;
  insert into public.profiles(user_id, display_name, social_handle)
  select x, 'K 0153', 'k_0153_' || n
  from (select v_res as x, 0 as n union all select pg_temp.u(i), i from generate_series(1, 6) i) t
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role) values (v_res, 'researcher_admin') on conflict do nothing;
  insert into private.study_participants(participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at, exclusion_kind)
  select 'T153' || i, pg_temp.u(i), 't', 't', now() - interval '40 days',
    case when i = 5 then 'creator' end
  from generate_series(1, 5) i;

  -- 1, 2 et 3 ont le concepteur pour ami. 1 a aussi une autre amie.
  insert into public.friendships(requester_user_id, addressee_user_id, status, responded_at)
  values (pg_temp.u(1), pg_temp.u(5), 'accepted', now()), (pg_temp.u(2), pg_temp.u(5), 'accepted', now()),
         (pg_temp.u(5), pg_temp.u(3), 'accepted', now()), (pg_temp.u(1), pg_temp.u(6), 'accepted', now());

  insert into public.outings(id, organizer_user_id, title, commune_id, weekday, start_time,
    activity_type_id, duration_minutes)
  values ('aaaaaaaa-0000-4000-8000-000000001531', pg_temp.u(5), 'S1 0153', v_commune, 3, '18:30', v_run, 45),
         ('aaaaaaaa-0000-4000-8000-000000001532', pg_temp.u(6), 'S2 0153', v_commune, 3, '18:30', v_run, 45);
  insert into public.outing_participants(outing_id, user_id) values
    ('aaaaaaaa-0000-4000-8000-000000001531', pg_temp.u(1)),
    ('aaaaaaaa-0000-4000-8000-000000001532', pg_temp.u(2));

  insert into private.study_questionnaire_responses(study_participant_id, milestone, kind,
    study_day, answers, targets, app_version)
  select sp.id, 'J28', 'final', 28,
    '{"d4a":{"circle":"favorable"},"d4b":{"circle":"neutral"},"d4_pressure":[]}', '{}', 't'
  from private.study_participants sp where sp.participant_code in ('T1531', 'T1532', 'T1533');

  -- Personne 4, première semaine : contrat de 5, un repos.
  select private.study_j1(enrolled_at) into v_monday
  from private.study_participants where participant_code = 'T1534';
  insert into public.weekly_contracts(user_id, week_start, initial_count, revised_count)
  values (pg_temp.u(4), v_monday, 5, 5) on conflict do nothing;
  for s in select * from (values
    ('completed_adapted', 40, 5000, false, 1, 'rescheduled', -1),
    ('completed_as_planned', 30, null, false, 1, 'scheduled_from_unscheduled', 0),
    ('cancelled', null, null, false, 1, 'rescheduled', -1),
    ('completed_adapted', 20, 2000, true, 9, null, 0),
    ('rest_decision', null, null, false, 1, null, 0)
  ) v(status, minutes, meters, plan_b, recorded_after, event, shift) loop
    insert into public.sessions(user_id, activity_type_id, origin, planning_precision, planned_date,
      current_planning_state, result_status, result_recorded_at, actual_duration_minutes,
      actual_distance_meters, used_plan_b)
    values (pg_temp.u(4), v_run, 'planned', 'date', v_monday + 2, 'scheduled',
      s.status::public.session_result_status, (v_monday + 2 + s.recorded_after)::timestamptz,
      s.minutes, s.meters, s.plan_b)
    returning id into v_id;
    if s.event is not null then
      insert into public.session_planning_events(session_id, user_id, event_type,
        previous_precision, previous_date, previous_week_start, new_precision, new_date)
      values (v_id, pg_temp.u(4), s.event::public.planning_event_type,
        case when s.shift = 0 then 'week' else 'date' end::public.planning_precision,
        case when s.shift <> 0 then v_monday + 2 + s.shift end,
        case when s.shift = 0 then v_monday end, 'date', v_monday + 2);
    end if;
  end loop;
end;
$$;

-- État de la base avant de renseigner « Avec qui ? » : les attentes portent sur les écarts.
create temp table company_base as select null::jsonb as r;
grant all on company_base to authenticated;
create function pg_temp.ctx(p jsonb, p_key text, p_field text) returns int language sql as $$
  select (c->>p_field)::int from jsonb_array_elements(p->'contexts') c where c->>'key' = p_key
$$;
create function pg_temp.mech(p_key text, p_field text) returns text language sql as $$
  select m->>p_field from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m
  where m->>'key' = p_key
$$;
create function pg_temp.adapt(p_field text) returns text language sql as $$
  select p->>p_field from jsonb_array_elements(public.admin_adaptation_metrics()->'participants') p
  where p->>'participant_code' = 'T1534'
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-000000153001';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-000000153001","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_adaptation_metrics()$$, '42501', 'admin_forbidden', 'a member cannot read adaptation metrics');
select throws_ok($$select public.admin_h2_mechanisms()$$, '42501', 'admin_forbidden', 'a member cannot read H2 mechanisms');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220153';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220153","role":"authenticated","aal":"aal2"}';

select is(pg_temp.mech('circle', 'effective')::int - pg_temp.mech('circle', 'effective_without_creator')::int, 2,
  'friends of the creator only leave the reading without the creator');
select is(pg_temp.mech('circle', 'exposed')::int - pg_temp.mech('circle', 'exposed_without_creator')::int, 2,
  'exposure is also given without the creator');
select is(pg_temp.mech('outings', 'effective')::int - pg_temp.mech('outings', 'effective_without_creator')::int, 1,
  'an outing organized by the creator is taken out');
select is(pg_temp.mech('community', 'effective'), pg_temp.mech('community', 'effective_without_creator'),
  'the community challenge is never taken out');
select is(pg_temp.mech('circle', 'reading'), 'encouraging', 'three helped users without pressure are encouraging');
select is(pg_temp.mech('circle', 'reading_without_creator'), 'too_few', 'one user left is too few to read');
select is(pg_temp.mech('outings', 'exposed'), null, 'outings exposure is still not measured');

update company_base set r = public.admin_company_adherence();
reset role;
update public.sessions set company = 'duo'
where user_id = pg_temp.u(4) and result_status = 'completed_adapted';
update public.sessions set company = 'group'
where user_id = pg_temp.u(4) and result_status = 'rest_decision';
set local role authenticated;
select is((select pg_temp.ctx(public.admin_company_adherence(), 'duo', 'planned') - pg_temp.ctx(r, 'duo', 'planned') from company_base), 2,
  'planned sessions are counted in their context');
select is((select pg_temp.ctx(public.admin_company_adherence(), 'duo', 'people') - pg_temp.ctx(r, 'duo', 'people') from company_base), 1,
  'each person counts once per context');
select is((select pg_temp.ctx(public.admin_company_adherence(), 'group', 'planned') - pg_temp.ctx(r, 'group', 'planned') from company_base), 0,
  'a chosen rest leaves the denominator');
select is((select pg_temp.ctx(r, 'unknown', 'planned') - pg_temp.ctx(public.admin_company_adherence(), 'unknown', 'planned') from company_base), 2,
  'sessions without an answer are counted apart, never as solo');
select is((select count(*)::int from jsonb_array_elements(public.admin_export_research()->'participants') p,
    jsonb_array_elements(p->'sessions') x
  where p->>'participant_code' = 'T1534' and x->>'company' = 'duo'), 2, 'the export carries the choice of each session');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-000000153001';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-000000153001","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_company_adherence()$$, '42501', 'admin_forbidden', 'a member cannot read the contexts');
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220153';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220153","role":"authenticated","aal":"aal2"}';

create function pg_temp.marked(p_code text, p_field text) returns text language sql as $$
  select p->'h2'->'from_creator'->>p_field
  from jsonb_array_elements(public.admin_export_research()->'participants') p
  where p->>'participant_code' = p_code
$$;
select is(pg_temp.marked('T1531', 'accepted_friendships_count'), '1', 'the export marks the friendship with the creator only');
select is(pg_temp.marked('T1531', 'outings_joined_count') || '/' || pg_temp.marked('T1532', 'outings_joined_count'),
  '1/0', 'the export marks outings organized by the creator');
select is((select count(*)::int from jsonb_array_elements(public.admin_export_research()->'participants') p
  where p->>'participant_code' = 'T1535'), 0, 'the creator is not in the export');
select ok(public.admin_export_research()::text not like '%000000153005%', 'the creator id is never in the export');

select is(pg_temp.adapt('active_contract'), '4', 'a chosen rest leaves the active contract');
select is(pg_temp.adapt('adapted'), '2', 'adapted sessions are counted');
select is(pg_temp.adapt('d_adapt'), '0.5000', 'D_adapt is adapted sessions over the active contract');
select is(pg_temp.adapt('adapted_minutes') || '/' || pg_temp.adapt('adapted_meters'), '60/7000', 'M_adapt sums adapted sessions only');
select is(pg_temp.adapt('moved'), '2', 'a first placement is not a move');
select is(pg_temp.adapt('r_replan'), '0.5000', 'R is moved sessions done in the week over moved sessions');
select is(pg_temp.adapt('plan_b') || '/' || pg_temp.adapt('plan_b_done'), '1/0', 'a result recorded after Sunday is not done in the week');
select ok((public.admin_adaptation_metrics()->'total'->>'adapted')::int >= 2, 'the total covers the cohort');

-- Séance de S4 reportée en S5, hors des 4 semaines de suivi.
reset role;
insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision, planned_date,
  current_planning_state)
select 'cccccccc-0000-4000-8000-000000001531', pg_temp.u(4),
  (select id from public.activity_types where canonical_key = 'running'), 'planned', 'date',
  private.study_j1(enrolled_at) + 29, 'scheduled'
from private.study_participants where participant_code = 'T1534';
insert into public.session_planning_events(session_id, user_id, event_type, previous_precision,
  previous_date, new_precision, new_date)
select 'cccccccc-0000-4000-8000-000000001531', pg_temp.u(4), 'rescheduled', 'date',
  private.study_j1(enrolled_at) + 23, 'date', private.study_j1(enrolled_at) + 29
from private.study_participants where participant_code = 'T1534';
set local role authenticated;
select is(pg_temp.adapt('moved'), '3', 'a move out of the fourth week stays in its original week');
select is(pg_temp.adapt('r_replan'), '0.3333', 'a move out of the week is never a success');
select is(pg_temp.adapt('adapted') || '/' || pg_temp.adapt('active_contract'), '2/4', 'the move changes neither D_adapt nor the contract');

reset role;
select is(private.h2_reading(2, 2, 0), 'too_few', 'fewer than 3 users gives no reading');
select is(private.h2_reading(4, 2, 0), 'not_encouraging', 'exactly half is not a majority');
select is(private.h2_reading(4, 3, 1), 'not_encouraging', 'one reported pressure is enough to stop it');
select is(private.h2_reading(4, 3, 0), 'encouraging', 'a majority without pressure is encouraging');
select ok(exists(select 1 from private.admin_audit_log where action_type = 'research_adaptation_metrics_viewed'), 'reading is logged');

select * from finish();
rollback;
