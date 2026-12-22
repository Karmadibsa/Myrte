begin;
select plan(62);

-- Une personne fictive par règle de l'Annexe E.2 du Livrable 2.
create function pg_temp.add_case(p_n int, p_code text, p_mid jsonb, p_final jsonb, p_pause jsonb,
  p_enrolled timestamptz default now() - interval '40 days', p_withdrawn timestamptz default null)
returns void language plpgsql as $$
declare
  v_user uuid := ('11111111-1111-4111-8111-' || lpad((151000 + p_n)::text, 12, '0'))::uuid;
  v_sp uuid := ('aaaaaaaa-0000-4000-8000-' || lpad((151000 + p_n)::text, 12, '0'))::uuid;
begin
  insert into auth.users(id, email) values (v_user, 'h1_' || p_n || '_0151@example.com');
  insert into public.profiles(user_id, display_name, social_handle)
  values (v_user, 'H1 0151', 'h1_0151_' || p_n) on conflict (user_id) do nothing;
  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at, withdrawn_at)
  values (v_sp, p_code, v_user, 't', 't', p_enrolled, p_withdrawn);
  insert into private.study_questionnaire_responses(study_participant_id, milestone, kind,
    study_day, answers, targets, app_version)
  select v_sp, q.milestone, q.kind, q.study_day, q.answers, '{}', 't'
  from (values
    ('J14', 'mid', 14, p_mid), ('J28', 'final', 28, p_final),
    ('E-' || to_char(private.study_j1(p_enrolled) + 7, 'YYYY-MM-DD'), 'pause', 22, p_pause)
  ) q(milestone, kind, study_day, answers)
  where q.answers is not null;
end;
$$;

-- Séance le jour J1 + p_day.
create function pg_temp.add_session(p_n int, p_status text, p_condition text, p_day int default 3)
returns void language sql as $$
  insert into public.sessions(user_id, activity_type_id, origin, planning_precision, planned_date,
    current_planning_state, result_status, result_recorded_at, day_conditions)
  select sp.user_id, (select id from public.activity_types where canonical_key = 'running'),
    'planned', 'date', private.study_j1(sp.enrolled_at) + p_day, 'scheduled',
    p_status::public.session_result_status, now(),
    case when p_condition = '' then '{}'::text[] else array[p_condition] end
  from private.study_participants sp
  where sp.id = ('aaaaaaaa-0000-4000-8000-' || lpad((151000 + p_n)::text, 12, '0'))::uuid
$$;

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220151';
begin
  insert into auth.users(id, email) values (v_res, 'h1_res_0151@example.com');
  insert into public.profiles(user_id, display_name, social_handle)
  values (v_res, 'Res 0151', 'res_0151') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
end;
$$;

select pg_temp.add_case(1, 'T151R2', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":4,"d1":7,"d2":"adjusted","d3":false}', null);
select pg_temp.add_session(1, 'rest_decision', 'fatigue');
select pg_temp.add_case(2, 'T151R4', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":2,"d1":7,"d2":"kept","d3":true}', null);
select pg_temp.add_session(2, 'completed_adapted', '');
select pg_temp.add_case(3, 'T151R4B', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":5,"d1":4,"d2":"adjusted","d3":true}', null);
select pg_temp.add_session(3, 'completed_adapted', '');
select pg_temp.add_case(4, 'T151R5', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":3,"d1":7,"d2":"adjusted","d3":false}', null);
select pg_temp.add_session(4, 'completed_adapted', '');
select pg_temp.add_case(5, 'T151R5B', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":"unused","d1":7,"d2":"kept","d3":false}', null);
select pg_temp.add_session(5, 'completed_adapted', '');
select pg_temp.add_case(6, 'T151R5C', '{"c1":2,"c2a":3}', '{"c1":4,"c2a":5,"d1":8,"d2":"adjusted","d3":true}', null);
select pg_temp.add_session(6, 'completed_adapted', '');
select pg_temp.add_case(7, 'T151R6', null, null, '{"e1":["too_long"]}');
select pg_temp.add_session(7, 'cancelled', '');
select pg_temp.add_case(8, 'T151R6B', '{"c1":4,"c2a":3}', null, null);
select pg_temp.add_session(8, 'cancelled', '');
select pg_temp.add_case(9, 'T151R6C', '{"c1":2,"c2a":3}', null, '{"e1":["not_suitable"],"e1_text":"Trop de champs"}');
select pg_temp.add_session(9, 'cancelled', '');
select pg_temp.add_case(10, 'T151R6D', '{"c1":5,"c2a":5}', null, null);
select pg_temp.add_session(10, 'cancelled', '');
select pg_temp.add_case(11, 'T151R8', '{"c1":2,"c2a":3}', null, null);
select pg_temp.add_session(11, 'cancelled', '');
select pg_temp.add_case(12, 'T151R8B', null, null, null);
select pg_temp.add_session(12, 'cancelled', '');
select pg_temp.add_session(12, 'completed_as_planned', '', 20);
select pg_temp.add_case(13, 'T151R8C', null, null, null);
select pg_temp.add_session(13, 'cancelled', '');
select pg_temp.add_case(14, 'T151R9', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":2,"d1":4,"d2":"kept","d3":false}', null);
select pg_temp.add_session(14, 'completed_as_planned', 'weather');
select pg_temp.add_case(15, 'T151R9B', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":2,"d1":4,"d2":"cancelled","d3":false}', null);
select pg_temp.add_session(15, 'cancelled', '');
select pg_temp.add_session(15, 'completed_adapted', '');
select pg_temp.add_case(16, 'T151R9C', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":2,"d1":4,"d2":"cancelled","d3":true}', null);
select pg_temp.add_session(16, 'cancelled', '');
select pg_temp.add_case(17, 'T151R10', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":5,"d1":8,"d2":"none","d3":true}', null);
select pg_temp.add_session(17, 'completed_adapted', '');
select pg_temp.add_case(18, 'T151R11', '{"c1":2,"c2a":3}', '{"c1":2,"c2a":5,"d1":8,"d2":"none","d3":true}', null);
select pg_temp.add_session(18, 'completed_as_planned', '');
-- Repos sans imprévu, et modifications de semaine-type après une séance annulée (jour J1 + 3).
select pg_temp.add_case(31, 'T151N', '{"c1":2}', '{"c1":2,"c2a":5,"d1":8,"d2":"none","d3":false}', null);
select pg_temp.add_session(31, 'rest_decision', '');
select pg_temp.add_case(n, 'T151M' || n, '{"c1":2}', '{"c1":2,"c2a":5,"d1":8,"d2":"cancelled","d3":true}', null)
from generate_series(32, 35) n;
select pg_temp.add_session(n, 'cancelled', '') from generate_series(32, 35) n;
insert into public.routine_events(user_id, slot_id, change_type, changed_fields, is_initial, changed_at)
select sp.user_id, gen_random_uuid(), 'updated', e.fields, e.initial,
  (private.study_j1(sp.enrolled_at) + e.day) + time '12:00'
from (values
  (32, array['timing'], false, 13), (33, array['timing'], false, 14),
  (34, array['timing'], true, 5), (35, array['company'], false, 5)
) e(n, fields, initial, day)
join private.study_participants sp on sp.participant_code = 'T151M' || e.n;

-- Séances maintenues : première date, première heure, puis vrais déplacements.
select pg_temp.add_case(n, 'T151E' || n, '{"c1":2}', '{"c1":2,"c2a":5,"d1":8,"d2":"none","d3":false}', null)
from generate_series(36, 39) n;
select pg_temp.add_session(n, 'completed_as_planned', '') from generate_series(36, 39) n;
insert into public.session_planning_events(session_id, user_id, event_type,
  previous_precision, previous_date, previous_time, previous_week_start,
  new_precision, new_date, new_time, new_week_start)
select s.id, s.user_id, e.kind::public.planning_event_type,
  e.p1::public.planning_precision, case when e.p1 <> 'week' then s.planned_date + e.shift end,
  e.t1, case when e.p1 = 'week' then date_trunc('week', s.planned_date)::date end,
  e.p2::public.planning_precision, case when e.p2 <> 'week' then s.planned_date end,
  e.t2, case when e.p2 = 'week' then date_trunc('week', s.planned_date)::date end
from (values
  (36, 'scheduled_from_unscheduled', 'week', 'date', null::time, null::time, 0),
  (37, 'rescheduled', 'date', 'datetime', null, '18:00', 0),
  (38, 'rescheduled', 'datetime', 'datetime', '07:00', '18:00', 0),
  (39, 'rescheduled', 'date', 'date', null, null, -1)
) e(n, kind, p1, p2, t1, t2, shift)
join private.study_participants sp on sp.participant_code = 'T151E' || e.n
join public.sessions s on s.user_id = sp.user_id;

-- 42 : séance sans jour qui change de semaine. 43 : séance de S4 reportée en S5.
-- 44 : semaine-type modifiée en rejoignant une sortie après une séance annulée.
select pg_temp.add_case(n, 'T151E' || n, '{"c1":2}', '{"c1":2,"c2a":5,"d1":8,"d2":"adjusted","d3":true}', null)
from generate_series(42, 44) n;
insert into public.sessions(user_id, activity_type_id, origin, planning_precision, planned_week_start,
  current_planning_state)
select sp.user_id, (select id from public.activity_types where canonical_key = 'running'),
  'planned', 'week', private.study_j1(sp.enrolled_at) + 7, 'to_place'
from private.study_participants sp where sp.participant_code = 'T151E42';
insert into public.session_planning_events(session_id, user_id, event_type,
  previous_precision, previous_week_start, new_precision, new_week_start)
select s.id, s.user_id, 'rescheduled', 'week', s.planned_week_start - 7, 'week', s.planned_week_start
from public.sessions s join private.study_participants sp on sp.user_id = s.user_id
where sp.participant_code = 'T151E42';
select pg_temp.add_session(43, null, '', 29);
insert into public.session_planning_events(session_id, user_id, event_type,
  previous_precision, previous_date, new_precision, new_date)
select s.id, s.user_id, 'rescheduled', 'date', s.planned_date - 6, 'date', s.planned_date
from public.sessions s join private.study_participants sp on sp.user_id = s.user_id
where sp.participant_code = 'T151E43';
select pg_temp.add_session(44, 'cancelled', '');
insert into public.routine_events(user_id, slot_id, change_type, is_initial, changed_at, source)
select sp.user_id, gen_random_uuid(), 'added', false,
  (private.study_j1(sp.enrolled_at) + 5) + time '12:00', 'outing'
from private.study_participants sp where sp.participant_code = 'T151E44';

-- Compte de test, et participant qui devient chercheur.
select pg_temp.add_case(n, 'T151X' || n, '{"c1":2}', '{"c1":2,"c2a":5,"d1":8,"d2":"adjusted","d3":true}', null)
from generate_series(40, 41) n;
select pg_temp.add_session(n, 'completed_adapted', '') from generate_series(40, 41) n;
insert into private.admin_roles(user_id, role)
select user_id, 'researcher_admin' from private.study_participants where participant_code = 'T151X41';

-- Retirée de l'étude, et personne dont le bilan J28 est encore ouvert.
select pg_temp.add_case(19, 'T151W', '{"c1":5}', null, null, now() - interval '40 days', now());
select pg_temp.add_case(20, 'T151P', '{"c1":2}', null, null, date_trunc('week', now()) - interval '28 days' + interval '12 hours');

create function pg_temp.h1(p_code text, p_field text) returns text language sql as $$
  select p->>p_field from jsonb_array_elements(public.admin_h1_classification()->'participants') p
  where p->>'participant_code' = p_code
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-000000151001';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-000000151001","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_h1_classification()$$, '42501', 'admin_forbidden', 'a member cannot read the H1 classification');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220151';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220151","role":"authenticated","aal":"aal2"}';

select is(pg_temp.h1('T151R2', 'category') || '/' || pg_temp.h1('T151R2', 'reason'), 'favorable/favorable',
  'a chosen rest after an unforeseen event is an adjustment');
select is(pg_temp.h1('T151R4', 'category') || '/' || pg_temp.h1('T151R4', 'reason'), 'mixed/conflicting',
  'a negative feedback prevents a favorable case even when D3 is yes');
select is(pg_temp.h1('T151R4B', 'category') || '/' || pg_temp.h1('T151R4B', 'reason'), 'mixed/conflicting',
  'an overall note under 5 is a negative feedback');
select is(pg_temp.h1('T151R5', 'category') || '/' || pg_temp.h1('T151R5', 'reason'), 'favorable/favorable',
  'D2 adjusted alone is a positive feedback');
select is(pg_temp.h1('T151R5B', 'category') || '/' || pg_temp.h1('T151R5B', 'reason'), 'mixed/partial',
  'a neutral feedback without any positive one is mixed');
select is(pg_temp.h1('T151R5C', 'category') || '/' || pg_temp.h1('T151R5C', 'reason'), 'mixed/partial',
  'a heavy entry load prevents a favorable case');
select is(pg_temp.h1('T151R6', 'category') || '/' || pg_temp.h1('T151R6', 'reason'), 'unfavorable/load_stop',
  'E1 too long makes an early stop unfavorable');
select is(pg_temp.h1('T151R6B', 'category') || '/' || pg_temp.h1('T151R6B', 'reason'), 'unfavorable/load_stop',
  'C1 of 4 or more at the last point makes a stop unfavorable');
select is(pg_temp.h1('T151R6C', 'category') || '/' || pg_temp.h1('T151R6C', 'reason'), 'mixed/final_missing',
  'E1 not suitable is flagged, never interpreted');
select is(pg_temp.h1('T151R6D', 'category') || '/' || pg_temp.h1('T151R6D', 'reason'), 'mixed/final_missing',
  'a load stop with a positive feedback is mixed');
select is(pg_temp.h1('T151R8', 'category') || '/' || pg_temp.h1('T151R8', 'reason'), 'mixed/final_missing',
  'a missing J28 after J14 is mixed even without an adjustment');
select is(pg_temp.h1('T151R8B', 'category') || '/' || pg_temp.h1('T151R8B', 'reason'), 'mixed/final_missing',
  'sessions after J14 count as activity after J14');
select is(pg_temp.h1('T151R8C', 'category') || '/' || pg_temp.h1('T151R8C', 'reason'), 'not_evaluable/stopped_early',
  'a stop before J14 for another reason is not evaluable');
select is(pg_temp.h1('T151R9', 'category') || '/' || pg_temp.h1('T151R9', 'reason'), 'mixed/partial',
  'a kept session is not an unmanaged event');
select is(pg_temp.h1('T151R9B', 'category') || '/' || pg_temp.h1('T151R9B', 'reason'), 'unfavorable/unmanaged',
  'one unmanaged event with only negative feedback is unfavorable');
select is(pg_temp.h1('T151R9C', 'category') || '/' || pg_temp.h1('T151R9C', 'reason'), 'mixed/conflicting',
  'a positive feedback prevents an unfavorable case');
select is(pg_temp.h1('T151R10', 'category') || '/' || pg_temp.h1('T151R10', 'reason'), 'mixed/divergence',
  'an adjustment that D2 denies is a divergence');
select is(pg_temp.h1('T151R11', 'category') || '/' || pg_temp.h1('T151R11', 'reason'), 'not_evaluable/no_unforeseen',
  'four weeks without any unforeseen event are not evaluable');
select is(pg_temp.h1('T151N', 'reason'), 'no_unforeseen', 'a chosen rest alone is not an unforeseen event');
select is(pg_temp.h1('T151M32', 'category'), 'favorable', 'a routine change by the end of the next week is an adjustment');
select is(pg_temp.h1('T151M33', 'category'), 'mixed', 'a routine change after the next week comes too late');
select is(pg_temp.h1('T151M34', 'category'), 'mixed', 'creating the routine is not an adjustment');
select is(pg_temp.h1('T151M35', 'category'), 'mixed', 'changing only the company is not an adjustment');
select is(pg_temp.h1('T151R6C', 'needs_reading'), 'true', 'the free comment is left for the researcher to read');
select is(pg_temp.h1('T151W', 'category'), null, 'withdrawn people leave the classification');
select ok((public.admin_h1_classification()->>'withdrawn')::int >= 1, 'withdrawn people are counted apart');
select is(pg_temp.h1('T151P', 'category'), 'pending', 'nothing is missing while the J28 questionnaire is open');

select is(pg_temp.h1('T151E36', 'reason'), 'no_unforeseen', 'giving a first day to a floating session is not an unforeseen event');
select is(pg_temp.h1('T151E37', 'reason'), 'no_unforeseen', 'giving a first hour on the same day is not an unforeseen event');
select is(pg_temp.h1('T151E38', 'reason'), 'divergence', 'changing the hour is still a move');
select is(pg_temp.h1('T151E39', 'reason'), 'divergence', 'changing the day is still a move');
select is(pg_temp.h1('T151E42', 'category'), 'favorable', 'moving a floating session to another week is a move');
select is(pg_temp.h1('T151E43', 'category'), 'favorable', 'a move from the fourth week to the fifth belongs to the fourth');
select is(pg_temp.h1('T151E44', 'category'), 'mixed', 'joining an outing is not an adjustment of the routine');

create function pg_temp.reports(p_code text) returns bigint language sql as $$
  select rescheduled_events_count from public.admin_h1_weekly_metrics(date_trunc('week', now())::date)
  where participant_code = p_code
$$;
select is(pg_temp.reports('T151E36'), 0::bigint, 'a first placement is not a move in the weekly table');
select is(pg_temp.reports('T151E42'), 1::bigint, 'a change of week without a day is one move in the weekly table');
select is(pg_temp.reports('T151E38'), 1::bigint, 'a real move is one in the weekly table');

select is(pg_temp.h1('T151X41', 'category'), null, 'a participant who is a researcher is excluded');
select is(pg_temp.h1('T151X40', 'category'), 'favorable', 'an ordinary account counts');
select is(public.admin_set_statistics_exclusion('T151X40', 'test')->>'kind', 'test', 'a test account can be marked');
select is(pg_temp.h1('T151X40', 'category'), null, 'a marked test account leaves the statistics');
select public.admin_set_statistics_exclusion('T151X40', null);
select is(pg_temp.h1('T151X40', 'category'), 'favorable', 'marking can be undone');
select is(public.admin_set_statistics_exclusion('T151X41', null)->>'kind', 'creator', 'a researcher can never be put back');
select throws_ok($$select public.admin_set_statistics_exclusion('T151X40', 'other')$$, '22023', 'invalid_exclusion_kind', 'only two reasons are allowed');

reset role;
select is((select count(*)::int from private.admin_audit_log
  where action_type = 'research_statistics_exclusion_changed' and target_id = 'T151X40'), 2, 'each change is logged');
select is(private.h1_verdict(3, 1, 1), 'supported', 'more than half favorable supports H1');
select is(private.h1_verdict(2, 2, 1), 'not_supported', 'as many unfavorable as favorable does not support H1');
select is(private.h1_verdict(2, 1, 2), 'undecided', 'no majority and fewer unfavorable cases is undecided');
select is(private.h1_verdict(0, 0, 5), 'undecided', 'only mixed cases is undecided, never refuted');
select is(private.h1_verdict(3, 0, 3), 'undecided', 'exactly half favorable is not a majority');
select is(private.h1_verdict(4, 0, 0), 'insufficient', 'fewer than 5 evaluable cases gives no verdict');

-- « Décalé » : horodatage à la modification, sortie de semaine et plafond par personne.
insert into auth.users(id, email) values ('33333333-3333-4333-8333-000000000144', 'move_0144@example.com');
insert into public.profiles(user_id, display_name, social_handle)
values ('33333333-3333-4333-8333-000000000144', 'Move 0144', 'move_0144') on conflict (user_id) do nothing;
insert into public.sessions(id, user_id, activity_type_id, origin, planning_precision, planned_date,
  planned_week_start, current_planning_state)
select ('cccccccc-0000-4000-8000-00000000014' || n)::uuid, '33333333-3333-4333-8333-000000000144',
  (select id from public.activity_types where canonical_key = 'running'), 'planned',
  p::public.planning_precision, d, w, 'scheduled'
from (values (1, 'week', null::date, date '2027-03-01'), (2, 'date', date '2027-03-03', null),
             (3, 'date', date '2027-03-03', null), (4, 'week', null, date '2027-03-01')) v(n, p, d, w);
update public.sessions set planning_precision = 'date', planned_date = '2027-03-04', planned_week_start = null
where id = 'cccccccc-0000-4000-8000-000000000141';
update public.sessions set planning_precision = 'datetime', planned_time = '18:00'
where id = 'cccccccc-0000-4000-8000-000000000142';
update public.sessions set planned_date = '2027-03-05' where id = 'cccccccc-0000-4000-8000-000000000143';
update public.sessions set planning_precision = 'date', planned_date = '2027-03-10', planned_week_start = null
where id = 'cccccccc-0000-4000-8000-000000000144';
create function pg_temp.stamped(n int) returns boolean language sql as $$
  select rescheduled_at is not null from public.sessions
  where id = ('cccccccc-0000-4000-8000-00000000014' || n)::uuid
$$;
select ok(not pg_temp.stamped(1), 'a first day in the planned week is not a move');
select ok(not pg_temp.stamped(2), 'a first hour on the same day is not a move');
select ok(pg_temp.stamped(3), 'another day is a move');
select ok(pg_temp.stamped(4), 'a day outside the planned week is a move');

insert into public.session_planning_events(session_id, user_id, event_type, previous_precision,
  previous_date, previous_week_start, new_precision, new_date)
values ('cccccccc-0000-4000-8000-000000000143', '33333333-3333-4333-8333-000000000144', 'rescheduled',
    'date', '2027-03-03', null, 'date', '2027-03-05'),
  ('cccccccc-0000-4000-8000-000000000144', '33333333-3333-4333-8333-000000000144', 'scheduled_from_unscheduled',
    'week', null, '2027-03-01', 'date', '2027-03-10');
select is(private.first_moved_from('cccccccc-0000-4000-8000-000000000144'), date '2027-03-01', 'a floating session is attached to its planned Monday');
select is(private.first_moved_from('cccccccc-0000-4000-8000-000000000141'), null, 'a session never moved has no earlier day');
select ok(not private.left_its_week('cccccccc-0000-4000-8000-000000000143'), 'a move inside the week stays in it');
select ok(private.left_its_week('cccccccc-0000-4000-8000-000000000144'), 'a move to the next week leaves it');
select ok((select private.is_real_move(e) from public.session_planning_events e
  where e.session_id = 'cccccccc-0000-4000-8000-000000000144'
    and e.event_type = 'scheduled_from_unscheduled'), 'leaving the planned week is a real move');

-- Deux personnes seules dans la cohorte : une semaine allégée à 1 et trois séances faites,
-- et une semaine de 2 séances sans rien.
update private.study_participants set research_data_allowed = false;
insert into public.weekly_contracts(user_id, week_start, initial_count, revised_count, revised_manual)
select sp.user_id, private.study_j1(sp.enrolled_at) + 14, 3, 1, true
from private.study_participants sp where sp.participant_code = 'T151R2'
on conflict (user_id, week_start) do update set initial_count = 3, revised_count = 1, revised_manual = true;
insert into public.weekly_contracts(user_id, week_start, initial_count, revised_count, revised_manual)
select sp.user_id, private.study_j1(sp.enrolled_at) + 14, 2, 2, true
from private.study_participants sp where sp.participant_code = 'T151R4'
on conflict (user_id, week_start) do update set initial_count = 2, revised_count = 2, revised_manual = true;
select pg_temp.add_session(1, 'completed_as_planned', '', 15 + n) from generate_series(0, 2) n;
update public.weekly_contracts c set initial_count = 3, revised_count = 1
from private.study_participants sp where sp.user_id = c.user_id and sp.participant_code = 'T151R2'
  and c.week_start = private.study_j1(sp.enrolled_at) + 14;
update private.study_participants set research_data_allowed = true where participant_code in ('T151R2', 'T151R4');
set local role authenticated;
select is((select (w->>'a_actif')::numeric from jsonb_array_elements(public.admin_contract_adherence()->'weeks') w
  where (w->>'week_index')::int = 3), 0.3333, 'one person over their contract never hides missed sessions elsewhere');

reset role;
select * from finish();
rollback;
