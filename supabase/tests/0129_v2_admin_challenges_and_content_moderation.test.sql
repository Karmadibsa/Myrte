begin;
select plan(16);

select has_function('public', 'admin_create_community_challenge', array['text', 'date', 'date', 'integer'], 'admin_create_community_challenge exists');
select has_function('public', 'admin_set_content_hidden', array['text', 'uuid', 'boolean'], 'admin_set_content_hidden exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220129';
  v_a uuid := '11111111-1111-4111-8111-111111110129';
begin
  insert into auth.users(id, email) values
    (v_res, 'ch_res_0129@example.com'), (v_a, 'ch_a_0129@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0129', 'res_0129'), (v_a, 'A 0129', 'secret_handle_0129') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into public.posts(id, author_user_id, body, visibility) values
    ('aaaaaaaa-0000-4000-8000-000000000129', v_a, 'Sortie du matin', 'friends'),
    ('aaaaaaaa-0000-4000-8000-000000000229', v_a, 'Mot très privé', 'private');
  insert into public.comments(id, post_id, author_user_id, body, private_to_post_author) values
    ('bbbbbbbb-0000-4000-8000-000000000129', 'aaaaaaaa-0000-4000-8000-000000000129', v_a, 'Bravo', false),
    ('bbbbbbbb-0000-4000-8000-000000000229', 'aaaaaaaa-0000-4000-8000-000000000129', v_a, 'Message réservé', true);
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110129';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110129","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_create_community_challenge('Défi de janvier', current_date, current_date + 20, 100)$$, '42501', 'admin_forbidden', 'a member cannot create a community challenge');
select throws_ok($$select public.admin_list_social_content()$$, '42501', 'admin_forbidden', 'a member cannot read the moderation list');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220129';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220129","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_create_community_challenge('Dé', current_date, current_date + 20, 100)$$, '22023', 'invalid_title', 'a too short title is refused');
select throws_ok($$select public.admin_create_community_challenge('Défi de janvier', current_date, current_date + 200, 100)$$, '22023', 'invalid_dates', 'a window longer than 92 days is refused');

select ok(public.admin_create_community_challenge('Défi de janvier', current_date, current_date + 20, 100) is not null, 'admin creates a community challenge');
select ok(exists(select 1 from jsonb_array_elements(public.admin_list_community_challenges()->'challenges') c
  where c->>'title' = 'Défi de janvier' and c->>'status' = 'active' and (c->>'participants_count')::int = 0),
  'the challenge is listed as active with no participant yet');

select ok(position('Mot très privé' in public.admin_list_social_content()::text) = 0
  and position('Message réservé' in public.admin_list_social_content()::text) = 0
  and position('secret_handle_0129' in public.admin_list_social_content()::text) = 0,
  'private posts, private comments and handles never reach the admin');
select ok(exists(select 1 from jsonb_array_elements(public.admin_list_social_content()->'posts') p
  where p->>'id' = 'aaaaaaaa-0000-4000-8000-000000000129' and p->>'hidden' = 'false'), 'a shared post is listed');

select is(public.admin_set_content_hidden('post', 'aaaaaaaa-0000-4000-8000-000000000129', true), true, 'admin hides a post');
select throws_ok($$select public.admin_set_content_hidden('post', 'aaaaaaaa-0000-4000-8000-000000000229', true)$$, 'P0002', 'content_not_found', 'a private post cannot be moderated');
select is(public.admin_set_content_hidden('post', 'aaaaaaaa-0000-4000-8000-000000000129', false), false, 'hiding is reversible');

select is(jsonb_array_length(public.admin_list_social_content(1)->'posts'), 1, 'the page is limited to the requested size');
select is((public.admin_list_social_content(1, '2000-01-01'::timestamptz, '2000-01-01'::timestamptz)->>'posts_more')::boolean, false,
  'an older cursor with nothing behind it reports no further page');

reset role;
select ok((select count(*) from private.admin_audit_log
  where action_type in ('community_challenge_created', 'social_content_visibility_changed')
    and admin_user_id = '22222222-2222-4222-8222-222222220129') = 3
  and not exists(select 1 from private.admin_audit_log where metadata::text like '%Sortie du matin%'),
  'actions are audited without copying the text');
select * from finish();
rollback;
