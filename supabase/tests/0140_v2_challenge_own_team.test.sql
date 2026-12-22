begin;
select plan(13);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110140','team_a@example.com'),
 ('b1111111-1111-4111-8111-111111110140','team_b@example.com'),
 ('c1111111-1111-4111-8111-111111110140','team_c@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110140','Axel','team_a_140'),
 ('b1111111-1111-4111-8111-111111110140','Prisca','team_b_140'),
 ('c1111111-1111-4111-8111-111111110140','Sam','team_c_140');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
values ('a1111111-1111-4111-8111-111111110140','b1111111-1111-4111-8111-111111110140','accepted',now());

create table public.zz_ids(k text primary key, v uuid);
grant all on table public.zz_ids to authenticated;

select ok(not has_function_privilege('anon','public.choose_my_challenge_team(uuid,smallint)','execute'),'anon cannot choose a team');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110140';
insert into public.zz_ids select 'team', public.create_challenge('team_vs_team','Deux équipes',current_date,current_date+7,'km','duel',20);
insert into public.zz_ids select 'bingo', public.create_challenge('bingo','Un bingo',current_date,current_date+7);

-- Un défi créé avant cette migration : créateur sans équipe.
select is(jsonb_array_length(public.get_challenge((select v from public.zz_ids where k='team'))->'participants'),1,'a challenge without teams stays readable');
select is(public.get_challenge((select v from public.zz_ids where k='team'))->'teams','[]'::jsonb,'no team average before anyone chose');

select throws_ok($q$select public.choose_my_challenge_team((select v from public.zz_ids where k='team'),3::smallint)$q$,'22023',null,'only two teams exist');
select throws_ok($q$select public.choose_my_challenge_team((select v from public.zz_ids where k='team'),null)$q$,'22023',null,'a team is required');
select is(public.choose_my_challenge_team((select v from public.zz_ids where k='team'),2::smallint),true,'the creator chooses a team');
select is(public.get_challenge((select v from public.zz_ids where k='team'))->'teams','[{"team":2,"mean_pct":0}]'::jsonb,'the creator now counts in the average');
select is(public.choose_my_challenge_team((select v from public.zz_ids where k='team'),2::smallint),true,'choosing the same team again is harmless');
select throws_ok($q$select public.choose_my_challenge_team((select v from public.zz_ids where k='team'),1::smallint)$q$,'P0002',null,'switching teams is refused');
select throws_ok($q$select public.choose_my_challenge_team((select v from public.zz_ids where k='bingo'),1::smallint)$q$,'P0002',null,'other formats have no team');
select public.invite_to_challenge((select v from public.zz_ids where k='team'),'b1111111-1111-4111-8111-111111110140',1::smallint);

set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110140';
select throws_ok($q$select public.choose_my_challenge_team((select v from public.zz_ids where k='team'),1::smallint)$q$,'P0002',null,'an unanswered invitation cannot choose');
select public.respond_challenge((select v from public.zz_ids where k='team'),true,10);
select is(jsonb_array_length(public.get_challenge((select v from public.zz_ids where k='team'))->'teams'),2,'both teams have an average');

set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110140';
select throws_ok($q$select public.choose_my_challenge_team((select v from public.zz_ids where k='team'),1::smallint)$q$,'P0002',null,'a stranger cannot join a team');

select * from finish();
rollback;
