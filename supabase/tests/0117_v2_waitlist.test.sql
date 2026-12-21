begin;
select plan(12);

select has_function('public', 'join_waitlist', array['text', 'boolean', 'text', 'text', 'boolean'], 'join_waitlist exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220117';
  v_a uuid := '11111111-1111-4111-8111-111111110117';
begin
  insert into auth.users(id, email) values
    (v_res, 'wl_res_0117@example.com'), (v_a, 'wl_a_0117@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0117', 'res_0117'), (v_a, 'A 0117', 'a_0117') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
end;
$$;

set local role service_role;
select throws_ok($$select public.join_waitlist('a@example.org', false)$$, '22023', 'consent_required', 'consent is required');
select throws_ok($$select public.join_waitlist('pas-un-mail', true)$$, '22023', 'invalid_email', 'invalid e-mail is refused');
select is(public.join_waitlist('Alice.Test@Example.org', true)->>'ok', 'true', 'anonymous visitor joins the waitlist');
select is(public.join_waitlist('alice.test@example.org', true, 'landing', 'notice-v2', true)->>'ok', 'true', 'joining twice gives the same answer');

reset role;
set local role anon;
select throws_ok($$select public.join_waitlist('x@example.org', true)$$, '42501', 'permission denied for function join_waitlist', 'anon cannot call the waitlist function directly');
reset role;
select is((select count(*) from private.waitlist_entries where lower(email) = 'alice.test@example.org'), 1::bigint, 'no duplicate entry');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110117';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110117","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_waitlist_overview()$$, '42501', 'admin_forbidden', 'member cannot read the waitlist');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220117';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220117","role":"authenticated","aal":"aal2"}';
select ok(position('alice.test' in public.admin_waitlist_overview()::text) = 0
  and position('a***@e***.org' in public.admin_waitlist_overview()::text) > 0, 'admin sees masked addresses only');

reset role;
select is(public.leave_waitlist((select unsubscribe_token from private.waitlist_entries limit 1))->>'ok', 'true', 'unsubscribe by token');
-- La liste ouvre avant les comptes : fermer les inscriptions ne la bloque pas.
reset role;
update private.platform_settings set account_signup_open = false;
select ok(public.hook_before_user_created('{}'::jsonb) ? 'error', 'account creation is closed');
set local role service_role;
select is(public.join_waitlist('avant.ouverture@example.org', true, 'landing')->>'ok', 'true', 'the waitlist stays open while accounts are closed');
reset role;

select * from finish();
rollback;
