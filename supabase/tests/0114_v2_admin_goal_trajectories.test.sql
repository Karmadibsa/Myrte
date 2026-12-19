begin;
select plan(6);

select has_function('public', 'admin_goal_trajectories', array[]::text[], 'admin_goal_trajectories exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220114';
  v_a uuid := '11111111-1111-4111-8111-111111110114';
  v_cap uuid := gen_random_uuid();
  v_reg uuid := gen_random_uuid();
begin
  insert into auth.users(id, email) values
    (v_res, 'gt_res_0114@example.com'), (v_a, 'gt_a_0114@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0114', 'res_0114'), (v_a, 'A 0114', 'a_0114') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at)
  values ('aaaaaaaa-0000-4000-8000-000000000114', 'T114A', v_a, 't', 't', now() - interval '30 days');

  insert into public.user_goals(id, user_id, category, title, unit, start_value, target_value)
  values (v_cap, v_a, 'sport_cap', 'Titre libre identifiant', 'tractions', 0, 3),
         (v_reg, v_a, 'regularity', 'Regularite privee', null, null, null);
  insert into public.user_goal_entries(goal_id, user_id, value, recorded_on) values
    (v_cap, v_a, 1, (now() - interval '15 days')::date),
    (v_cap, v_a, 2, (now() - interval '2 days')::date),
    (v_reg, v_a, 3, (now() - interval '2 days')::date);
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110114';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110114","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_goal_trajectories()$$, '42501', 'admin_forbidden', 'member cannot read goal trajectories');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220114';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220114","role":"authenticated","aal":"aal2"}';
select is(jsonb_array_length(public.admin_goal_trajectories()->'series'), 1, 'only the sport cap series is exposed');
select ok(position('Titre libre' in public.admin_goal_trajectories()::text) = 0, 'free-text goal titles are never exposed');
select ok(not exists(
  select 1 from jsonb_array_elements(public.admin_goal_trajectories()->'series') s where s->>'category' <> 'sport_cap'),
  'only caps and wellbeing categories are exposed');
select is(jsonb_array_length(public.admin_goal_trajectories()->'series'->0->'points'), 2, 'cap series has its two entries');
select * from finish();
rollback;
