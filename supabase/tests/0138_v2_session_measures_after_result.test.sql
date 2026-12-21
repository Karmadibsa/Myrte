begin;
select plan(17);

select function_privs_are('public','add_my_session_measures',array['uuid','smallint','integer','integer'],'authenticated',array['EXECUTE'],'authenticated can add measures');
select function_privs_are('public','add_my_session_measures',array['uuid','smallint','integer','integer'],'anon',array[]::text[],'anon cannot add measures');

do $$
declare
  v_a uuid := '11111111-1111-4111-8111-111111110138';
  v_b uuid := '11111111-1111-4111-8111-111111110139';
  v_act uuid;
begin
  insert into auth.users(id, email) values
    (v_a, 'v2_measures_a_0138@example.com'), (v_b, 'v2_measures_b_0138@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_a, 'Mesures A', 'mesures_a_0138'), (v_b, 'Mesures B', 'mesures_b_0138')
  on conflict (user_id) do nothing;
  select id into v_act from public.activity_types where is_system limit 1;
  insert into public.sessions(
    id, user_id, activity_type_id, origin, planning_precision, planned_date,
    current_planning_state, result_status, result_recorded_at, actual_duration_minutes
  ) values
    ('33333333-3333-4333-8333-000000000001', v_a, v_act, 'planned', 'date', current_date, 'scheduled', 'completed_as_planned', now(), null),
    ('33333333-3333-4333-8333-000000000002', v_a, v_act, 'planned', 'date', current_date, 'scheduled', 'completed_as_planned', now() - interval '61 minutes', null),
    ('33333333-3333-4333-8333-000000000003', v_a, v_act, 'planned', 'date', current_date, 'scheduled', 'cancelled', now(), null),
    ('33333333-3333-4333-8333-000000000004', v_a, v_act, 'planned', 'date', current_date, 'scheduled', null, null, null),
    ('33333333-3333-4333-8333-000000000005', v_b, v_act, 'planned', 'date', current_date, 'scheduled', 'completed_as_planned', now(), null),
    ('33333333-3333-4333-8333-000000000006', v_a, v_act, 'planned', 'date', current_date, 'scheduled', 'completed_as_planned', now(), 30);
  insert into public.session_feelings(session_id, feeling_score)
  values ('33333333-3333-4333-8333-000000000006', 2);
end;
$$;

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '';
select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000001', 3::smallint)$$,
  '28000', 'not_authenticated', 'a signed-in account is required');

set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110138';

select lives_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000001', 3::smallint, 42)$$,
  'empty fields of a fresh result can be filled');
select is((select actual_duration_minutes from public.sessions where id='33333333-3333-4333-8333-000000000001'), 42, 'duration is stored');
select is((select feeling_score from public.session_feelings where session_id='33333333-3333-4333-8333-000000000001'), 3::smallint, 'feeling is stored');
select is((select actual_distance_meters from public.sessions where id='33333333-3333-4333-8333-000000000001'), null::integer, 'a field left empty stays empty');

select lives_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000006', (-4)::smallint, 99, 5000)$$,
  'a replay or late tab does not fail');
select is((select actual_duration_minutes from public.sessions where id='33333333-3333-4333-8333-000000000006'), 30, 'an existing duration is never overwritten');
select is((select feeling_score from public.session_feelings where session_id='33333333-3333-4333-8333-000000000006'), 2::smallint, 'an existing feeling is never overwritten');
select is((select actual_distance_meters from public.sessions where id='33333333-3333-4333-8333-000000000006'), 5000, 'only the empty field is completed');

select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000002', 1::smallint)$$,
  '23514', 'measures_window_closed', 'refused more than one hour after the result');
select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000003', 1::smallint)$$,
  '23514', 'measures_not_allowed_for_result', 'refused for a cancelled session');
select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000004', 1::smallint)$$,
  '23514', 'measures_not_allowed_for_result', 'refused before any result');
select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000005', 1::smallint)$$,
  'P0002', 'session_not_found', 'another person''s session is not reachable');
select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000001', 9::smallint)$$,
  '23514', 'invalid_feeling_score', 'feeling stays between -5 and +5');
select throws_ok(
  $$select public.add_my_session_measures('33333333-3333-4333-8333-000000000001')$$,
  '23514', 'measures_required', 'an empty call is refused');

select * from finish();
rollback;
