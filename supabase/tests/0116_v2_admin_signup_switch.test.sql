begin;
select plan(8);

select has_function('public', 'hook_before_user_created', array['jsonb'], 'hook exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220116';
  v_a uuid := '11111111-1111-4111-8111-111111110116';
begin
  insert into auth.users(id, email) values
    (v_res, 'sw_res_0116@example.com'), (v_a, 'sw_a_0116@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0116', 'res_0116'), (v_a, 'A 0116', 'a_0116') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
end;
$$;

select is(public.hook_before_user_created('{}'::jsonb), '{}'::jsonb, 'signups are allowed by default');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110116';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110116","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_set_account_signup_open(false)$$, '42501', 'admin_forbidden', 'member cannot close signups');
select throws_ok($$select public.hook_before_user_created('{}'::jsonb)$$, '42501', 'permission denied for function hook_before_user_created', 'members cannot call the hook');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220116';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220116","role":"authenticated","aal":"aal2"}';
select is(public.admin_set_account_signup_open(false), false, 'researcher closes signups');
select is(public.admin_get_account_signup_open(), false, 'state is readable by the researcher');

reset role;
select is((public.hook_before_user_created('{}'::jsonb)->'error'->>'http_code')::int, 403, 'closed signups are refused with 403');
select ok((select count(*) from private.admin_audit_log where action_type = 'platform_account_signup_toggled'
  and admin_user_id = '22222222-2222-4222-8222-222222220116') = 1, 'toggle is audited');
select * from finish();
rollback;
