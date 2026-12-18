begin;
select plan(35);

-- Utilisateurs : u1 vient de s'inscrire (semaine d'inscription), u2 sert aux refus.
do $$
declare
  v_u1 uuid := '11111111-1111-4111-8111-111111111110';
  v_u2 uuid := '22222222-2222-4222-8222-222222222110';
begin
  insert into auth.users(id, email) values
    (v_u1, 'lot_b_u1@example.com'), (v_u2, 'lot_b_u2@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_u1, 'Lot B Un', 'lot_b_un_110'), (v_u2, 'Lot B Deux', 'lot_b_deux_110')
  on conflict (user_id) do nothing;
end;
$$;

-- 1. Valeurs d'enum
select ok(
  'completed_plus' = any(enum_range(null::public.session_result_status)::text[]),
  'enum has completed_plus'
);
select ok(
  'rest_decision' = any(enum_range(null::public.session_result_status)::text[]),
  'enum has rest_decision'
);
select has_column('public', 'sessions', 'rescheduled_at', 'sessions has rescheduled_at');
select has_table('public', 'weekly_contracts', 'weekly_contracts exists');

-- 2. Séances de la semaine courante (4 planifiées, durées prévues de 30 min)
do $$
declare
  v_act uuid;
  v_mon date := date_trunc('week', current_date)::date;
begin
  select id into v_act from public.activity_types where canonical_key = 'running';
  insert into public.sessions(
    id, user_id, activity_type_id, origin, planning_precision, planned_date,
    planned_duration_minutes, current_planning_state
  ) values
    ('33333333-3333-4333-8333-333333331101', '11111111-1111-4111-8111-111111111110', v_act, 'planned', 'date', v_mon,     30, 'scheduled'),
    ('33333333-3333-4333-8333-333333331102', '11111111-1111-4111-8111-111111111110', v_act, 'planned', 'date', v_mon + 1, 30, 'scheduled'),
    ('33333333-3333-4333-8333-333333331103', '11111111-1111-4111-8111-111111111110', v_act, 'planned', 'date', v_mon + 2, 30, 'scheduled'),
    ('33333333-3333-4333-8333-333333331104', '11111111-1111-4111-8111-111111111110', v_act, 'planned', 'date', v_mon + 3, 30, 'scheduled');
end;
$$;

select is(
  (select count(*) from public.weekly_contracts where user_id = '11111111-1111-4111-8111-111111111110'),
  0::bigint,
  'creating sessions in the signup week freezes nothing yet'
);

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111110';

select is(
  (public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'initial_contract',
  '4',
  'first read freezes the initial contract (prorata of the signup week)'
);

-- 3. Résultats
select is(
  (public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331101', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331101'),
    'completed_as_planned', null, 30, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid()
  )).result_status::text,
  'completed_as_planned',
  'as planned still works'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331102', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331102'),
    'completed_plus', null, null, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid())$$,
  '23514', 'plus_requires_actual_values', 'plus without actual values is rejected'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331102', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331102'),
    'completed_plus', null, 30, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid())$$,
  '23514', 'plus_requires_more_than_planned', 'plus with actual equal to planned is rejected'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331102', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331102'),
    'completed_plus', null, 40, null, null, null, 1::smallint, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid())$$,
  '23514', 'reasons_not_allowed_for_as_planned', 'plus does not accept reasons'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331102', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331102'),
    'completed_plus', null, 40, null, null, null, null, '{}', null,
    true, false, false, false, false, false, null, gen_random_uuid())$$,
  '23514', 'adaptation_not_allowed_for_result', 'plus does not accept adaptation flags'
);

select is(
  (public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331102', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331102'),
    'completed_plus', null, 40, null, null, 3::smallint, null, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid()
  )).result_status::text,
  'completed_plus',
  'plus with more than planned is recorded (with a feeling)'
);

select is(
  (public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331103', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331103'),
    'completed_adapted', null, 20, null, null, null, null, '{}', null,
    true, false, false, false, false, false, null, gen_random_uuid()
  )).result_status::text,
  'completed_adapted',
  'adapted still works'
);

select throws_ok(
  $$select public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331104', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331104'),
    'rest_decision', null, null, null, null, 2::smallint, null, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid())$$,
  '23514', 'feeling_not_allowed_for_cancelled', 'rest decision does not accept a feeling'
);

select is(
  (public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331104', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331104'),
    'rest_decision', now(), 25, 3000, null, null, 1::smallint, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid()
  )).result_status::text,
  'rest_decision',
  'rest decision is recorded with a day condition'
);

reset role;
select is(
  (select actual_duration_minutes from public.sessions where id = '33333333-3333-4333-8333-333333331104'),
  null,
  'rest decision stores no actual values'
);

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111110';

-- 4. Indicateurs : 1 fait, 1 fait +, 1 adaptée (20 min), 1 repos choisi, contrat 4
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'completed_plus', '1', 'kpi counts plus');
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'rest_decision', '1', 'kpi counts rest decision');
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'active_contract', '3', 'active contract excludes chosen rest');
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'a_actif', '1.0000', 'A_actif = 3/3, capped at 1');
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'a_initial', '0.7500', 'A_initial = 3/4');
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'d_adapt', '0.3333', 'D_adapt = 1/3');
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'m_adapt_minutes', '20', 'M_adapt minutes');

-- 5. Le contrat initial reste figé quand la semaine change ; « Décalé » est horodaté
reset role;
do $$
declare
  v_act uuid;
  v_mon date := date_trunc('week', current_date)::date;
begin
  select id into v_act from public.activity_types where canonical_key = 'running';
  insert into public.sessions(
    id, user_id, activity_type_id, origin, planning_precision, planned_date,
    planned_duration_minutes, current_planning_state
  ) values (
    '33333333-3333-4333-8333-333333331105', '11111111-1111-4111-8111-111111111110', v_act,
    'planned', 'date', v_mon + 4, 30, 'scheduled'
  );
end;
$$;

select is(
  (select initial_count::int from public.weekly_contracts where user_id = '11111111-1111-4111-8111-111111111110' and week_start = date_trunc('week', current_date)::date),
  4,
  'initial contract is frozen'
);
select is(
  (select revised_count::int from public.weekly_contracts where user_id = '11111111-1111-4111-8111-111111111110' and week_start = date_trunc('week', current_date)::date),
  5,
  'revised contract follows the new session'
);

select is(
  (select rescheduled_at is null from public.sessions where id = '33333333-3333-4333-8333-333333331105'),
  true,
  'rescheduled_at is empty before any move'
);
update public.sessions
   set planned_date = planned_date + 1
 where id = '33333333-3333-4333-8333-333333331105';
select is(
  (select rescheduled_at is not null from public.sessions where id = '33333333-3333-4333-8333-333333331105'),
  true,
  'moving the slot stamps rescheduled_at'
);
select is(
  (select rescheduled_at is null from public.sessions where id = '33333333-3333-4333-8333-333333331102'),
  true,
  'a session that did not move keeps rescheduled_at empty'
);

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111110';

select is(
  (public.record_session_result_idempotent(
    '33333333-3333-4333-8333-333333331105', (select updated_at from public.sessions where id = '33333333-3333-4333-8333-333333331105'),
    'completed_as_planned', null, 30, null, null, null, null, '{}', null,
    false, false, false, false, false, false, null, gen_random_uuid()
  )).result_status::text,
  'completed_as_planned',
  'moved session is then completed'
);
select is((public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'r_replan', '1.0000', 'R = rescheduled then done');

-- 6. Pause / semaine allégée : le contrat actif baisse, aucune séance n'est annulée
select is(
  (public.set_my_week_pause(date_trunc('week', current_date)::date, true, 0)).revised_count::int,
  0,
  'pausing the week sets the revised contract to 0'
);
select is(
  (public.get_my_week_kpis(date_trunc('week', current_date)::date))->>'a_actif',
  null,
  'A_actif is not computed for a paused week'
);
select throws_ok(
  $$select public.set_my_week_pause((date_trunc('week', current_date) - interval '7 days')::date, true, 0)$$,
  '23514', 'past_week_locked', 'a past week cannot be paused'
);

-- 7. Isolation : RLS et accès anonyme
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222110';
select is(
  (select count(*) from public.weekly_contracts),
  0::bigint,
  'another user cannot read contracts'
);

reset role;
set local role anon;
set local request.jwt.claim.role = 'anon';
set local request.jwt.claim.sub = '';
select throws_ok(
  $$select public.get_my_week_kpis(date_trunc('week', current_date)::date)$$,
  '42501', null, 'anon cannot read week kpis'
);

select * from finish();
rollback;
