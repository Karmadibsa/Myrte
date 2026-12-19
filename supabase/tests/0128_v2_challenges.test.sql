begin;
select plan(30);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110128','ch_a@example.com'),
 ('b1111111-1111-4111-8111-111111110128','ch_p@example.com'),
 ('c1111111-1111-4111-8111-111111110128','ch_s@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110128','Axel Momper','ch_a_128'),
 ('b1111111-1111-4111-8111-111111110128','Prisca Martin','ch_p_128'),
 ('c1111111-1111-4111-8111-111111110128','Sam Etranger','ch_s_128');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
values ('a1111111-1111-4111-8111-111111110128','b1111111-1111-4111-8111-111111110128','accepted',now());

-- Séances terminées : Axel 2 x 15 km (=30 km), Prisca 1 x 25 km
insert into public.sessions(user_id,activity_type_id,origin,current_planning_state,result_status,actual_started_at,actual_duration_minutes,actual_distance_meters,result_recorded_at)
select 'a1111111-1111-4111-8111-111111110128',(select id from public.activity_types where canonical_key='running'),'spontaneous','none','completed_spontaneous',now(),60,15000,now() from generate_series(1,2);
insert into public.sessions(user_id,activity_type_id,origin,current_planning_state,result_status,actual_started_at,actual_duration_minutes,actual_distance_meters,result_recorded_at)
values ('b1111111-1111-4111-8111-111111110128',(select id from public.activity_types where canonical_key='running'),'spontaneous','none','completed_spontaneous',now(),150,25000,now());

create table public.zz_ids(k text primary key, v uuid);
grant all on table public.zz_ids to authenticated;

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110128';

select throws_ok($q$insert into public.challenges(creator_user_id,format,title,starts_on,ends_on) values (auth.uid(),'bingo','abc',current_date,current_date)$q$,'42501',null,'direct INSERT on challenges is refused');
select throws_ok($q$update public.challenge_participants set manual_pct=100$q$,'42501',null,'direct UPDATE on participants is refused');
select throws_ok($q$select public.create_challenge('community','Défi global',current_date,current_date+7)$q$,'42501',null,'users cannot create community challenges');
select throws_ok($q$select public.create_challenge('bingo','Ab',current_date,current_date+7)$q$,'23514',null,'title too short is refused');
select throws_ok($q$select public.create_challenge('bingo','Bingo',current_date,current_date+120)$q$,'23514',null,'challenge longer than 92 days is refused');

-- 1. Effort relatif coopératif (plafond 110 %)
insert into public.zz_ids select 'rel', public.create_challenge('relative_effort','Effort relatif',current_date-3,current_date+4,'km','coop',25);
select throws_ok($q$select public.invite_to_challenge((select v from public.zz_ids where k='rel'),'c1111111-1111-4111-8111-111111110128')$q$,'42501',null,'only friends can be invited');
select is(public.invite_to_challenge((select v from public.zz_ids where k='rel'),'b1111111-1111-4111-8111-111111110128'), true, 'a friend is invited');
select is((public.get_challenge((select v from public.zz_ids where k='rel'))->'participants'->0->>'pct')::int, 110, 'coop: 120 percent of contract is capped at 110');

set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110128';
select is(jsonb_array_length(public.list_my_challenges()), 1, 'the invitee sees the invitation');
select is(public.respond_challenge((select v from public.zz_ids where k='rel'), true, 50), true, 'the friend accepts with a personal target of 50 km');
select is((select p->>'pct' from jsonb_array_elements(public.get_challenge((select v from public.zz_ids where k='rel'))->'participants') p where (p->>'is_me')::boolean)::int, 50, 'Prisca scores 50 percent of her own contract (25 of 50 km)');
select throws_ok($q$select public.respond_challenge((select v from public.zz_ids where k='rel'), false)$q$,'P0002',null,'a second response is refused');

set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110128';
select throws_ok($q$select public.get_challenge((select v from public.zz_ids where k='rel'))$q$,'P0002',null,'a stranger cannot read the challenge');
select is(jsonb_array_length(public.list_my_challenges()), 0, 'a stranger lists nothing');

-- 2. Duel (plafond 115 %)
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110128';
insert into public.zz_ids select 'duel', public.create_challenge('relative_effort','Duel relatif',current_date-3,current_date+4,'km','duel',25);
select is((public.get_challenge((select v from public.zz_ids where k='duel'))->'participants'->0->>'pct')::int, 115, 'duel: capped at 115');

-- 3. Contrat de semaine (plafond 100 %)
insert into public.zz_ids select 'wk', public.create_challenge('week_contract','Contrat de semaine',current_date-3,current_date+4,'sessions','coop',3);
select is((public.get_challenge((select v from public.zz_ids where k='wk'))->'participants'->0->>'pct')::int, 67, 'week contract: 2 sessions out of 3 tokens');
select is((public.get_challenge((select v from public.zz_ids where k='wk'))->>'average_pct')::int, 67, 'week contract average');

-- 4. Bingo
insert into public.zz_ids select 'bingo', public.create_challenge('bingo','Bingo équilibre',current_date,current_date+6);
select is(public.set_bingo_cell((select v from public.zz_ids where k='bingo'),1::smallint,true), array[1]::smallint[], 'bingo cell 1 validated');
select is(public.set_bingo_cell((select v from public.zz_ids where k='bingo'),4::smallint,true), array[1,4]::smallint[], 'bingo cell 4 validated');
select is(public.set_bingo_cell((select v from public.zz_ids where k='bingo'),4::smallint,true), array[1,4]::smallint[], 'validating twice does not duplicate');
select is((public.get_challenge((select v from public.zz_ids where k='bingo'))->'participants'->0->>'pct')::int, 40, 'bingo 2 of 5 = 40 percent');
select throws_ok($q$select public.set_bingo_cell((select v from public.zz_ids where k='bingo'),6::smallint,true)$q$,'22023',null,'bingo cell out of range is refused');

-- 5. Caps croisés
insert into public.zz_ids select 'caps', public.create_challenge('crossed_caps','Caps croisés',current_date,current_date+30,'sessions','coop',null,'Passer 3 tractions');
select is(public.set_challenge_cap_progress((select v from public.zz_ids where k='caps'),40), true, 'cap progress is recorded');
select throws_ok($q$select public.set_challenge_cap_progress((select v from public.zz_ids where k='caps'),101)$q$,'22023',null,'progress above 100 is refused');

-- 6. Équipe contre équipe
insert into public.zz_ids select 'team', public.create_challenge('team_vs_team','Équipes',current_date-3,current_date+4,'km','duel',25);
select is((public.get_challenge((select v from public.zz_ids where k='team'))->'participants'->0->>'pct')::int, 115, 'team format always uses the 115 cap');

-- 7. Défi communautaire : détail nominatif pour soi et amis, jauge anonyme pour les autres
reset role;
insert into public.challenges(id,creator_user_id,format,title,starts_on,ends_on,target_sessions)
values ('d1111111-1111-4111-8111-111111110128',null,'community','Pierre à l''édifice',current_date-3,current_date+27,10);
set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110128';
select public.join_community_challenge('d1111111-1111-4111-8111-111111110128');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110128';
select public.join_community_challenge('d1111111-1111-4111-8111-111111110128');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110128';
select public.join_community_challenge('d1111111-1111-4111-8111-111111110128');
select is((public.get_challenge('d1111111-1111-4111-8111-111111110128')->>'participants_count')::int, 3, 'community counts every member');
select is(jsonb_array_length(public.get_challenge('d1111111-1111-4111-8111-111111110128')->'friends'), 1, 'a stranger only sees themselves by name');
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110128';
select is(jsonb_array_length(public.get_challenge('d1111111-1111-4111-8111-111111110128')->'friends'), 2, 'a member sees themselves and mutual friends, not the stranger');
select is((public.get_challenge('d1111111-1111-4111-8111-111111110128')->>'collective_pct')::int, 30, 'collective gauge counts every member (3 sessions of 10)');

-- 8. Annulation
select is(public.cancel_challenge((select v from public.zz_ids where k='rel')), true, 'creator cancels');

select * from finish();
rollback;
