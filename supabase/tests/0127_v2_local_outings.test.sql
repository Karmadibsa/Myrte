begin;
select plan(23);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110127','out_a@example.com'),
 ('b1111111-1111-4111-8111-111111110127','out_f@example.com'),
 ('c1111111-1111-4111-8111-111111110127','out_s@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110127','Axel Momper','out_a_127'),
 ('b1111111-1111-4111-8111-111111110127','Prisca Martin','out_f_127'),
 ('c1111111-1111-4111-8111-111111110127','Sam Etranger','out_s_127');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
values ('a1111111-1111-4111-8111-111111110127','b1111111-1111-4111-8111-111111110127','accepted',now());
create table public.zz_ids(k text primary key, v uuid);
grant all on table public.zz_ids to authenticated;

select is(private.commune_distance_km('nancy','nancy'), 0, 'same commune is at 0 km');
select ok(private.commune_distance_km('luneville','nancy') between 22 and 28, 'Lunéville-Nancy is about 25 km as the crow flies');
select ok(private.commune_distance_km('luneville','epinal') > 40, 'Lunéville-Épinal is more than 40 km');
select is(private.commune_distance_km('nancy','luneville'), private.commune_distance_km('luneville','nancy'), 'distance is symmetric');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110127';

select throws_ok($q$insert into public.outings(organizer_user_id,title,commune_id,weekday,start_time,activity_type_id,duration_minutes) values (auth.uid(),'x','nancy',1,'18:00',gen_random_uuid(),30)$q$,'42501',null,'direct INSERT on outings is refused');
select throws_ok($q$delete from public.outing_participants$q$,'42501',null,'direct DELETE on participants is refused');
select throws_ok($q$select public.create_outing('Blablarun','nowhere',3::smallint,'18:30',(select id from public.activity_types where canonical_key='running'),45::smallint)$q$,'P0002',null,'unknown commune is refused');
select throws_ok($q$select public.create_outing('Blablarun','luneville',3::smallint,'18:30',gen_random_uuid(),45::smallint)$q$,'P0002',null,'unknown activity is refused');

insert into public.zz_ids select 'o_friends', public.create_outing('Blablarun Lunéville','luneville',3::smallint,'18:30',(select id from public.activity_types where canonical_key='running'),45::smallint,7);
insert into public.zz_ids select 'o_public', public.create_outing('Club Épinal','epinal',6::smallint,'09:00',(select id from public.activity_types where canonical_key='walking_hiking'),90::smallint,null,true);

select is(jsonb_array_length(public.search_outings('luneville',15)), 1, 'radius 15 km around Lunéville finds only the local outing');
select is((public.search_outings('luneville',15)->0->>'title'), 'Blablarun Lunéville', 'result carries the title');
select is((public.search_outings('luneville',15)->0->>'start_time'), '18:30', 'result carries the fixed time');
select is((public.search_outings('luneville',15)->0->>'participants_count')::int, 1, 'the organizer is the first participant');
select is(jsonb_array_length(public.search_outings('luneville',100)), 2, 'radius 100 km finds both');
select is((public.search_outings('luneville',100)->0->>'commune_id'), 'luneville', 'results are sorted by distance');
select throws_ok($q$select public.search_outings('luneville',101)$q$,'22023',null,'radius above 100 km is refused');

-- visibilité : ami voit tout, étranger ne voit que le public
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110127';
select is(jsonb_array_length(public.search_outings('luneville',100)), 2, 'a friend sees friends-only and public outings');
select is((public.search_outings('luneville',15)->0->>'organizer_display'), 'Axel M.', 'organizer shown as first name + initial');
select is(public.join_outing((select v from public.zz_ids where k='o_friends')), true, 'a friend joins (Je participe)');
select is((public.search_outings('luneville',15)->0->>'participants_count')::int, 2, 'participants count updated');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110127';
select is(jsonb_array_length(public.search_outings('luneville',100)), 1, 'a stranger only sees the public outing');
select throws_ok($q$select public.join_outing((select v from public.zz_ids where k='o_friends'))$q$,'P0002',null,'a stranger cannot join a friends-only outing');

-- annulation
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110127';
select is(public.cancel_outing((select v from public.zz_ids where k='o_friends')), true, 'organizer cancels');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110127';
select is(jsonb_array_length(public.search_outings('luneville',15)), 0, 'a cancelled outing disappears from search');

select * from finish();
rollback;
