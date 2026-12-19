begin;
select plan(16);

select has_column('public', 'sessions', 'plan_b_description', 'sessions has plan_b_description column');
select has_column('public', 'sessions', 'used_plan_b', 'sessions has used_plan_b column');
select has_column('public', 'sessions', 'day_conditions', 'sessions has day_conditions column');
select has_column('public', 'sessions', 'counterfactual_saved', 'sessions has counterfactual_saved column');

do $$
declare
  v_u1 uuid := '11111111-1111-4111-8111-111111110100';
  v_u2 uuid := '22222222-2222-4222-8222-222222220100';
  v_act uuid;
  v_s1 uuid := '33333333-3333-4333-8333-333333330101';
  v_s2 uuid := '33333333-3333-4333-8333-333333330102';
  v_s3 uuid := '33333333-3333-4333-8333-333333330103';
  v_s4 uuid := '33333333-3333-4333-8333-333333330104';
begin
  insert into auth.users(id, email) values
    (v_u1, 'v2_flow_u1@example.com'),
    (v_u2, 'v2_flow_u2@example.com')
  on conflict (id) do nothing;

  insert into public.profiles(user_id, display_name, social_handle) values
    (v_u1, 'Alice Flow', 'alice_flow_100'),
    (v_u2, 'Bob Flow', 'bob_flow_100')
  on conflict (user_id) do nothing;

  select id into v_act from public.activity_types where is_system limit 1;

  insert into public.sessions(
    id, user_id, activity_type_id, origin, planning_precision, planned_date, current_planning_state, result_status, actual_started_at
  ) values
    (v_s1, v_u1, v_act, 'planned', 'date', current_date, 'scheduled', null, null),
    (v_s2, v_u1, v_act, 'planned', 'date', current_date - 1, 'scheduled', 'completed_as_planned', null),
    (v_s3, v_u1, v_act, 'planned', 'date', current_date - 2, 'scheduled', 'cancelled', null),
    (v_s4, v_u1, v_act, 'spontaneous', null, null, 'none', 'completed_spontaneous', now() - interval '1 day');
end;
$$;

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110100';

select is(
  (public.set_session_plan_b('33333333-3333-4333-8333-333333330101'::uuid, 'Marche douce 15 min'))->>'plan_b_description',
  'Marche douce 15 min',
  'owner can set plan B description'
);

select throws_ok(
  $$select public.set_session_plan_b('33333333-3333-4333-8333-333333330101'::uuid, '   ')$$,
  '22023',
  'invalid_plan_b_description',
  'blank non-null plan B description is rejected'
);

select is(
  (public.activate_session_plan_b('33333333-3333-4333-8333-333333330101'::uuid, array['fatigue'], true, 'cancelled'))->>'result_status',
  'completed_adapted',
  'activating plan B with mark_completed records completed_adapted'
);

select is(
  (select counterfactual_saved from public.sessions where id = '33333333-3333-4333-8333-333333330101'::uuid),
  true,
  'activating plan B records counterfactual_saved flag'
);

select is(
  (select counterfactual_answer from public.sessions where id = '33333333-3333-4333-8333-333333330101'::uuid),
  'cancelled',
  'activating plan B records the neutral counterfactual answer'
);

select throws_ok(
  $$select public.activate_session_plan_b('33333333-3333-4333-8333-333333330101'::uuid, null, true, 'maybe')$$,
  '22023',
  'invalid_counterfactual_answer',
  'an unknown counterfactual answer is rejected'
);

select throws_ok(
  $$select public.activate_session_plan_b('33333333-3333-4333-8333-333333330101'::uuid, array['invalid_cond'], false, null)$$,
  '22023',
  'invalid_day_condition',
  'an unknown day condition is rejected'
);

select throws_ok(
  $$select public.activate_session_plan_b('33333333-3333-4333-8333-333333330103'::uuid, array['weather'], true, null)$$,
  '22023',
  'session_already_cancelled',
  'cancelled session cannot activate plan B'
);

select is(
  (public.get_my_session_flow_summary(28))->>'plan_b',
  '1',
  'flow summary counts activated plan B session'
);

select is(
  (public.get_my_session_flow_summary(28))->>'completed_total',
  '3',
  'flow summary sums completed_as_planned, plan_b, and spontaneous'
);

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220100';

select throws_ok(
  $$select public.activate_session_plan_b('33333333-3333-4333-8333-333333330101'::uuid, array['late_work'], true, null)$$,
  'P0002',
  'session_not_found',
  'other user cannot activate another user session plan B'
);

reset role;
set local role anon;
set local request.jwt.claim.role = 'anon';
set local request.jwt.claim.sub = '';

select throws_ok(
  $$select public.get_my_session_flow_summary(28)$$,
  '42501',
  null,
  'anon role cannot execute get_my_session_flow_summary'
);

select * from finish();
rollback;
