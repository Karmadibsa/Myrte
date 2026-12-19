begin;
select plan(6);

select has_function('public', 'purge_waitlist', array[]::text[], 'purge_waitlist exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220118';
begin
  insert into auth.users(id, email) values (v_res, 'ret_res_0118@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values (v_res, 'Res 0118', 'res_0118')
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into private.waitlist_entries(email, source, consent_notice_version, notified_at) values
    ('old0118@example.org', 'landing', 'notice-v2', now() - interval '40 days'),
    ('recent0118@example.org', 'landing', 'notice-v2', now() - interval '5 days');
  insert into private.waitlist_entries(email, source, consent_notice_version)
  values ('waiting0118@example.org', 'landing', 'notice-v2');
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220118';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220118","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.purge_waitlist()$$, '42501', 'permission denied for function purge_waitlist', 'users cannot call the purge');
select throws_ok($$select public.admin_set_waitlist_retention(0)$$, '22023', 'invalid_retention_days', 'retention must be between 1 and 365 days');

reset role;
select is(public.purge_waitlist(), 1, 'only the entry notified more than 30 days ago is purged');
select is((select count(*) from private.waitlist_entries where email in ('recent0118@example.org', 'waiting0118@example.org')), 2::bigint, 'recent and not-yet-notified entries are kept');
select is((select waitlist_retention_days from private.platform_settings), 30, 'default retention is 30 days');
select * from finish();
rollback;
