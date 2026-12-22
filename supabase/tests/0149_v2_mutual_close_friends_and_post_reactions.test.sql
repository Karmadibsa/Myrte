begin;
select plan(35);

insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-111111110149','mcf_a@example.com'),
 ('21111111-1111-4111-8111-111111110149','mcf_b@example.com'),
 ('31111111-1111-4111-8111-111111110149','mcf_c@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('11111111-1111-4111-8111-111111110149','Alix Test','mcf_a_153'),
 ('21111111-1111-4111-8111-111111110149','Bo Test','mcf_b_153'),
 ('31111111-1111-4111-8111-111111110149','Charlie Test','mcf_c_153');
-- A-B amis. C ne connaît personne.
insert into public.friendships(id,requester_user_id,addressee_user_id,status,responded_at) values
 ('41111111-1111-4111-8111-111111110149','11111111-1111-4111-8111-111111110149','21111111-1111-4111-8111-111111110149','accepted',now());
create table public.zz_ids(k text primary key, v uuid);
grant all on table public.zz_ids to authenticated;

set local role anon;
select throws_ok($q$select public.get_close_friend_requests()$q$, '42501', null, 'anon cannot list requests');
select throws_ok($q$select public.react_to_post(gen_random_uuid(),'steady')$q$, '42501', null, 'anon cannot react');
reset role; set local role authenticated;

set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110149';
select throws_ok($q$select * from public.close_friend_requests$q$, '42501', null, 'requests are not readable directly');
select throws_ok($q$select * from public.post_reactions$q$, '42501', null, 'who reacted is not readable directly');
select throws_ok($q$select public.set_close_friend('31111111-1111-4111-8111-111111110149',true)$q$, '23514', 'accepted_friendship_required', 'a stranger cannot be asked');
select throws_ok($q$select public.set_close_friend('21111111-1111-4111-8111-111111110149',null)$q$, '23502', null, 'null is refused');
insert into public.zz_ids values ('close', public.create_post('Pour mes proches','close_friends'));
select is(public.set_close_friend('21111111-1111-4111-8111-111111110149',true), false, 'asking does not create the agreement');
select is(public.set_close_friend('21111111-1111-4111-8111-111111110149',true), false, 'asking twice changes nothing');
select is((select direction from public.get_close_friend_requests()), 'outgoing', 'A sees their request');
select is((select is_close_friend from public.get_circle_relationships()), false, 'A is not a close friend yet');
select throws_ok($q$select public.create_support_request_idempotent(array['21111111-1111-4111-8111-111111110149'::uuid],gen_random_uuid())$q$, '23514', 'close_friend_required', 'a pending request gives no Coup de mou access');

set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110149';
select is((select direction from public.get_close_friend_requests()), 'incoming', 'B sees the request');
select is(jsonb_array_length(public.get_feed()), 0, 'a pending request does not open close-friend posts');
set local request.jwt.claim.sub = '31111111-1111-4111-8111-111111110149';
select is((select count(*)::int from public.get_close_friend_requests()), 0, 'C sees nothing');

-- Refus : la demande disparaît des deux côtés.
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110149';
select is(public.set_close_friend('11111111-1111-4111-8111-111111110149',false), false, 'B declines');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110149';
select is((select count(*)::int from public.get_close_friend_requests()), 0, 'the declined request is gone');
select is(public.set_close_friend('21111111-1111-4111-8111-111111110149',true), false, 'A asks again');
select is(jsonb_array_length(public.export_my_data()->'close_friend_requests'), 1, 'the export holds the request A sent');

-- Accord : effet dans les deux sens.
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110149';
select is(jsonb_array_length(public.export_my_data()->'close_friend_requests'), 0, 'the export of B does not name who asked');
select is(public.set_close_friend('11111111-1111-4111-8111-111111110149',true), true, 'B accepts');
select is((select is_close_friend from public.get_circle_relationships()), true, 'B has a close friend');
select is(jsonb_array_length(public.get_feed()), 1, 'the agreement opens close-friend posts');
select is((select count(*)::int from public.get_close_friend_requests()), 0, 'no request is left');

-- Réactions.
select is(public.react_to_post((select v from public.zz_ids where k='close'),'steady'), 'steady', 'B reacts');
select is(public.react_to_post((select v from public.zz_ids where k='close'),'milestone'), 'milestone', 'another reaction replaces the first');
select throws_ok($q$select public.react_to_post((select v from public.zz_ids where k='close'),'love')$q$, '23514', null, 'an unknown reaction is refused');
select is(public.get_feed()->0->>'my_reaction', 'milestone', 'B reads their reaction');
select is(jsonb_array_length(public.export_my_data()->'post_reactions'), 1, 'the export holds the reaction');
set local request.jwt.claim.sub = '31111111-1111-4111-8111-111111110149';
select throws_ok($q$select public.react_to_post((select v from public.zz_ids where k='close'),'steady')$q$, 'P0002', null, 'a stranger cannot react');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110149';
select is(public.get_feed()->0->'reactions', '{"milestone": 1}'::jsonb, 'the author reads totals, one per person');
select throws_ok($q$select public.react_to_post((select v from public.zz_ids where k='close'),'steady')$q$, '23514', 'cannot_react_to_own_post', 'no reaction to oneself');

-- Retrait par une seule personne : les deux redeviennent simples amis.
select is(public.set_close_friend('21111111-1111-4111-8111-111111110149',false), false, 'A ends the agreement');
select is(public.get_feed()->0->'reactions', '{}'::jsonb, 'a reaction without access no longer counts');
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110149';
select is((select is_close_friend from public.get_circle_relationships()), false, 'B is a simple friend again');

-- Fin d'amitié : une demande en attente ne survit pas.
select public.set_close_friend('11111111-1111-4111-8111-111111110149',true);
select public.remove_friendship('41111111-1111-4111-8111-111111110149');
reset role;
select is((select count(*)::int from public.close_friend_requests where requester_user_id='21111111-1111-4111-8111-111111110149'), 0, 'ending the friendship clears the request');

select * from finish();
rollback;
