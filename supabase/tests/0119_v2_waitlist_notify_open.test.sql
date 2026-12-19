begin;
select plan(10);

select has_function('public', 'admin_notify_waitlist_open', array[]::text[], 'admin_notify_waitlist_open exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220119';
  v_a uuid := '11111111-1111-4111-8111-111111110119';
begin
  insert into auth.users(id, email) values
    (v_res, 'no_res_0119@example.com'), (v_a, 'no_a_0119@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0119', 'res_0119'), (v_a, 'A 0119', 'a_0119') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into private.waitlist_entries(email, source, consent_notice_version) values
    ('one0119@example.org', 'landing', 'notice-v2'),
    ('two0119@example.org', 'signup_closed', 'notice-v2');
  update private.platform_settings set account_signup_open = false;
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110119';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110119","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_notify_waitlist_open()$$, '42501', 'admin_forbidden', 'member cannot notify the waitlist');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220119';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220119","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_notify_waitlist_open()$$, '55000', 'signup_closed', 'refused while account creation is closed');

reset role;
update private.platform_settings set account_signup_open = true;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220119';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220119","role":"authenticated","aal":"aal2"}';
select is(public.admin_notify_waitlist_open(), 2, 'two people are queued once signups are open');
select is(public.admin_notify_waitlist_open(), 0, 'a second call queues nobody again');

reset role;
select is((select count(*) from private.email_outbox where kind = 'waitlist_open' and status = 'pending'), 2::bigint, 'two waitlist e-mails are pending');
select ok((select bool_and(payload ? 'token') from private.email_outbox where kind = 'waitlist_open'), 'each e-mail carries its unsubscribe token');
select ok((select count(*) from private.admin_audit_log where action_type = 'waitlist_open_notified') >= 1, 'the notification is audited');
select is(public.leave_waitlist((select unsubscribe_token from private.waitlist_entries where email = 'one0119@example.org'))->>'ok', 'true', 'leaving the waitlist works after the e-mail was queued');
select is((select count(*) from private.email_outbox where kind = 'waitlist_open' and status = 'cancelled' and to_email is null and payload = '{}'::jsonb), 1::bigint, 'the queued e-mail is cancelled and scrubbed');
select * from finish();
rollback;
