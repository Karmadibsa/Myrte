begin;
select plan(40);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110156','vis_a@example.com'),
 ('b1111111-1111-4111-8111-111111110156','vis_b@example.com'),
 ('c1111111-1111-4111-8111-111111110156','vis_c@example.com'),
 ('d1111111-1111-4111-8111-111111110156','vis_d@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110156','Axel','vis_a_156'),
 ('b1111111-1111-4111-8111-111111110156','Prisca','vis_b_156'),
 ('c1111111-1111-4111-8111-111111110156','Marie','vis_c_156'),
 ('d1111111-1111-4111-8111-111111110156','Sam','vis_d_156');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
select 'a1111111-1111-4111-8111-111111110156', x, 'accepted', now()
from unnest(array['b1111111-1111-4111-8111-111111110156','c1111111-1111-4111-8111-111111110156',
                  'd1111111-1111-4111-8111-111111110156']::uuid[]) x;
insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled) values
 ('a1111111-1111-4111-8111-111111110156','b1111111-1111-4111-8111-111111110156',true),
 ('b1111111-1111-4111-8111-111111110156','a1111111-1111-4111-8111-111111110156',true);
insert into public.sessions(id,user_id,activity_type_id,origin,planning_precision,current_planning_state,planned_date,planned_duration_minutes)
select 'a3333333-3333-4333-8333-333333330156','a1111111-1111-4111-8111-111111110156',
  (select id from public.activity_types where canonical_key='running' and owner_user_id is null),
  'planned','date','scheduled',current_date+1,40;

-- La ligne de séance telle que l'ami connecté la voit.
create function pg_temp.seen() returns bigint language sql as
$$select count(*) from public.get_social_planned_sessions(50)
  where session_id='a3333333-3333-4333-8333-333333330156'$$;

select ok(not has_function_privilege('anon','public.set_my_session_visibility(uuid,text)','execute'),'anon cannot set a visibility');
select ok(not has_function_privilege('anon','public.get_my_session_visibility(uuid)','execute'),'anon cannot read a visibility');
select ok(not has_function_privilege('anon','public.suggest_challenge_teams(uuid,text)','execute'),'anon cannot ask for teams');
select ok(not has_function_privilege('anon','public.apply_challenge_teams(uuid,uuid[],smallint[])','execute'),'anon cannot set teams');
select ok(not has_table_privilege('authenticated','public.session_visibility','select'),'the choice is only read through functions');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
select is(public.get_my_session_visibility('a3333333-3333-4333-8333-333333330156')-'session_id','{"level":null,"usual":"private"}'::jsonb,'nothing chosen: private');
select throws_ok($q$select public.set_my_session_visibility('a3333333-3333-4333-8333-333333330156','public')$q$,'22023','invalid_session_visibility','an unknown audience is refused');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),0::bigint,'a close friend sees nothing by default');
select throws_ok($q$select public.set_my_session_visibility('a3333333-3333-4333-8333-333333330156','friends')$q$,'P0002','session_not_found','the session of someone else is out of reach');
select throws_ok($q$select public.get_my_session_visibility('a3333333-3333-4333-8333-333333330156')$q$,'P0002','session_not_found','its setting too');

set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
select is(public.set_my_session_visibility('a3333333-3333-4333-8333-333333330156','close_friends')->>'level','close_friends','close friends only');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),1::bigint,'the close friend sees it');
select ok(public.resolve_social_permission('a1111111-1111-4111-8111-111111110156',auth.uid(),'a3333333-3333-4333-8333-333333330156','activity_type'),'with the sport');
select ok(not public.resolve_social_permission('a1111111-1111-4111-8111-111111110156',auth.uid(),'a3333333-3333-4333-8333-333333330156','feeling'),'never the feeling');
select ok(not public.resolve_social_permission('a1111111-1111-4111-8111-111111110156',auth.uid(),'a3333333-3333-4333-8333-333333330156','reasons'),'nor the reasons');
select ok(not public.resolve_social_permission('a1111111-1111-4111-8111-111111110156',auth.uid(),null,'planned_activity'),'other sessions stay private');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),0::bigint,'another friend does not');

set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
select lives_ok($q$select public.set_my_session_visibility('a3333333-3333-4333-8333-333333330156','friends')$q$,'all friends');
select lives_ok($q$select public.set_person_sharing_override('d1111111-1111-4111-8111-111111110156','planned_activity',false)$q$,'except one person');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),1::bigint,'a friend now sees it');
set local request.jwt.claim.sub = 'd1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),0::bigint,'a refusal set for one person still wins');

-- Une séance gardée pour soi, alors que tout est partagé d'habitude.
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
select public.set_sharing_preset('friend','planned_activity',true);
select is(public.set_my_session_visibility('a3333333-3333-4333-8333-333333330156','private')->>'usual','friends','the usual setting is shown too');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),0::bigint,'private hides it from everyone');
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
select is(public.export_my_data()->'session_visibility'->0->>'level','private','the choice is in the export');
select is(public.set_my_session_visibility('a3333333-3333-4333-8333-333333330156')->'level','null'::jsonb,'back to the usual setting');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110156';
select is(pg_temp.seen(),1::bigint,'which applies again');

-- Équipes.
reset role;
create temp table ids(k text primary key, v uuid);
grant all on ids to authenticated;
set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
insert into ids select 'later', public.create_challenge('team_vs_team','Bientôt',current_date+3,current_date+9,'km','duel',10);
insert into ids select 'now', public.create_challenge('team_vs_team','En cours',current_date,current_date+6,'km','duel',10);
insert into ids select 'bingo', public.create_challenge('bingo','Un bingo',current_date,current_date+6);
select public.invite_to_challenge(i.v,p.x,1::smallint)
from ids i, unnest(array['b1111111-1111-4111-8111-111111110156','c1111111-1111-4111-8111-111111110156','d1111111-1111-4111-8111-111111110156']::uuid[]) p(x)
where i.k in ('later','now');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110156';
select public.respond_challenge(v,true,50) from ids where k in ('later','now');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110156';
select public.respond_challenge(v,true,10) from ids where k='later';
set local request.jwt.claim.sub = 'd1111111-1111-4111-8111-111111110156';
select public.respond_challenge(v,true,40) from ids where k='later';
select throws_ok($q$select * from public.suggest_challenge_teams((select v from ids where k='later'))$q$,'P0002','challenge_not_found','only the creator can ask');

set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110156';
select is((select string_agg(left(s.user_id::text,1),'' order by s.user_id) from public.suggest_challenge_teams((select v from ids where k='later')) s where s.team=1),'ad','two and two, 50 km against 60');
select ok((select count(distinct s.team)=1 from public.suggest_challenge_teams((select v from ids where k='later'),'with') s where left(s.user_id::text,1) in ('a','b')),'playing with a close friend');
select ok((select count(distinct s.team)=2 from public.suggest_challenge_teams((select v from ids where k='later'),'against') s where left(s.user_id::text,1) in ('a','b')),'playing against a close friend');
select is((select count(*) from public.suggest_challenge_teams((select v from ids where k='later'),'with') s where s.team=1),2::bigint,'sizes stay even');
select throws_ok($q$select * from public.suggest_challenge_teams((select v from ids where k='later'),'x')$q$,'22023','invalid_affinity','an unknown wish is refused');
select throws_ok($q$select * from public.suggest_challenge_teams((select v from ids where k='bingo'))$q$,'P0002','challenge_not_found','other formats have no team');

select ok((select public.apply_challenge_teams((select v from ids where k='later'),array_agg(s.user_id),array_agg(s.team)) from public.suggest_challenge_teams((select v from ids where k='later')) s),'the proposal is applied');
select is((select string_agg(left(p->>'user_id',1),'' order by p->>'user_id') from jsonb_array_elements(public.get_challenge((select v from ids where k='later'))->'participants') p where p->>'team'='1'),'ad','as it was shown');
select throws_ok($q$select public.apply_challenge_teams((select v from ids where k='later'),array['b1111111-1111-4111-8111-111111110156']::uuid[],array[3]::smallint[])$q$,'22023','invalid_team','only two teams exist');

-- Défi commencé : la personne qui compte déjà dans une équipe ne bouge plus.
select ok(not exists(select 1 from public.suggest_challenge_teams((select v from ids where k='now')) s where left(s.user_id::text,1)='b'),'once started, a placed member stays');
select throws_ok($q$select public.apply_challenge_teams((select v from ids where k='now'),array['b1111111-1111-4111-8111-111111110156']::uuid[],array[2]::smallint[])$q$,'P0002','challenge_team_unavailable','and cannot be moved');

-- Encouragements.
select is((select count(*) from public.social_reaction_catalog where key like 'boost\_%' and active),8::bigint,'eight ready-made answers');
select is((select count(*) from public.social_reaction_catalog where key like 'boost\_%' and char_length(label_fr)>80),0::bigint,'short enough for a phone');

select * from finish();
rollback;
