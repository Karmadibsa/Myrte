begin;
select plan(12);

select has_function('public', 'admin_platform_activity', array[]::text[], 'admin_platform_activity exists');
select has_function('public', 'admin_cancel_friend_request', array['uuid'], 'admin_cancel_friend_request exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220115';
  v_a uuid := '11111111-1111-4111-8111-111111110115';
  v_b uuid := '11111111-1111-4111-8111-111111110215';
begin
  insert into auth.users(id, email) values
    (v_res, 'mod_res_0115@example.com'), (v_a, 'mod_a_0115@example.com'), (v_b, 'mod_b_0115@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0115', 'res_0115'), (v_a, 'A 0115', 'secret_handle_a'), (v_b, 'B 0115', 'b_0115')
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into public.friendships(id, requester_user_id, addressee_user_id, status)
  values ('44444444-4444-4444-8444-444444440115', v_a, v_b, 'pending');
  insert into private.invite_tokens(id, creator_user_id, token_hash, expires_at)
  values ('55555555-5555-4555-8555-555555550115', v_a, 'hash0115', now() + interval '7 days');
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110115';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110115","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_list_pending_social()$$, '42501', 'admin_forbidden', 'member cannot list pending social items');
select throws_ok($$select public.admin_set_enrollment_open(false)$$, '42501', 'admin_forbidden', 'member cannot toggle enrollment');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220115';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220115","role":"authenticated","aal":"aal2"}';

select ok(jsonb_array_length(public.admin_list_pending_social()->'friend_requests') >= 1, 'pending friend request is listed');
select ok(position('secret_handle_a' in public.admin_list_pending_social()::text) = 0
  and position('example.org' in public.admin_list_pending_social()::text) = 0, 'moderation lists show pseudonyms, never handles or e-mails');
select ok(public.admin_cancel_friend_request('44444444-4444-4444-8444-444444440115'), 'admin cancels a pending request');
select throws_ok($$select public.admin_cancel_friend_request('44444444-4444-4444-8444-444444440115')$$, '22023', 'request_not_pending', 'cancelling twice is refused');
select ok(public.admin_revoke_invitation('55555555-5555-4555-8555-555555550115'), 'admin revokes an invitation');
select is(public.admin_set_enrollment_open(false), false, 'enrollment can be closed');
reset role;
select ok((select count(*) from private.admin_audit_log
  where action_type in ('platform_friend_request_cancelled', 'platform_invitation_revoked', 'study_enrollment_toggled')
    and admin_user_id = '22222222-2222-4222-8222-222222220115') = 3, 'each action is written to the audit log');
select is((public.admin_platform_activity()->>'enrollment_open')::boolean, false, 'activity overview reflects the enrollment switch');
select * from finish();
rollback;
