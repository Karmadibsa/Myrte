begin;
select plan(6);

select has_column('public', 'sessions', 'counterfactual_answer', 'sessions has counterfactual_answer column');

do $$
declare
  v_u uuid := '11111111-1111-4111-8111-111111110134';
  v_act uuid;
begin
  insert into auth.users(id, email) values (v_u, 'v2_cf_0134@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle)
  values (v_u, 'CF 0134', 'cf_0134') on conflict (user_id) do nothing;
  select id into v_act from public.activity_types where is_system limit 1;
  insert into public.sessions(
    id, user_id, activity_type_id, origin, planning_precision, planned_date, current_planning_state, result_status
  ) values
    ('33333333-3333-4333-8333-333333330134', v_u, v_act, 'planned', 'date', current_date, 'scheduled', null),
    ('33333333-3333-4333-8333-333333330135', v_u, v_act, 'planned', 'date', current_date, 'scheduled', null);
end;
$$;

select throws_ok(
  $$update public.sessions set counterfactual_answer = 'maybe' where id = '33333333-3333-4333-8333-333333330134'$$,
  '23514',
  null,
  'the table refuses an unknown counterfactual answer'
);

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110134';

select is(
  (public.activate_session_plan_b('33333333-3333-4333-8333-333333330134'::uuid, null, true, 'as_planned'))->>'counterfactual_answer',
  'as_planned',
  'the neutral answer is stored as given'
);
select is(
  (select counterfactual_saved from public.sessions where id = '33333333-3333-4333-8333-333333330134'),
  false,
  'only the answer cancelled counts as a saved session'
);
select is(
  (public.activate_session_plan_b('33333333-3333-4333-8333-333333330135'::uuid, null, true, 'cancelled'))->>'counterfactual_saved',
  'true',
  'the answer cancelled sets counterfactual_saved'
);
select is(
  (public.activate_session_plan_b('33333333-3333-4333-8333-333333330135'::uuid, null, false, null))->>'counterfactual_answer',
  'cancelled',
  'a later call without answer keeps the recorded answer'
);

select * from finish();
rollback;
