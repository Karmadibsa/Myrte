begin;
select plan(18);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110152','goal_a@example.com'),
 ('b1111111-1111-4111-8111-111111110152','goal_b@example.com'),
 ('c1111111-1111-4111-8111-111111110152','goal_c@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110152','Axel','goal_a_152'),
 ('b1111111-1111-4111-8111-111111110152','Prisca','goal_b_152'),
 ('c1111111-1111-4111-8111-111111110152','Marie','goal_c_152');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at) values
 ('a1111111-1111-4111-8111-111111110152','b1111111-1111-4111-8111-111111110152','accepted',now());
insert into public.user_goals(id,user_id,category,title,unit,target_value) values
 ('a2222222-2222-4222-8222-222222220152','a1111111-1111-4111-8111-111111110152','sport_cap','Courir 10 km','km',10);

select ok(not has_function_privilege('anon','public.update_my_goal(uuid,text,text,numeric,text,text,date,text)','execute'),'anon cannot edit a goal');
select ok(not has_function_privilege('anon','public.get_friend_goals(uuid)','execute'),'anon cannot read goals');
select is((select visibility::text from public.user_goals where id='a2222222-2222-4222-8222-222222220152'),'private','a goal is private by default');

set local role authenticated;
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110152';
select is(public.get_friend_goals('a1111111-1111-4111-8111-111111110152'),'[]'::jsonb,'a friend does not see a private goal');
select throws_ok($q$select public.update_my_goal('a2222222-2222-4222-8222-222222220152','Pris')$q$,'P0002','goal_not_found','the goal of someone else cannot be edited');

set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110152';
select is(public.update_my_goal('a2222222-2222-4222-8222-222222220152','Courir 12 km','km',12,'fixed_date',null,'2027-06-14','close_friends')->>'title','Courir 12 km','the wording can change before the first value');
select is(public.record_my_goal_progress('a2222222-2222-4222-8222-222222220152',6)->>'current_value','6.00','progress is still recorded');
select throws_ok($q$select public.update_my_goal('a2222222-2222-4222-8222-222222220152','Nager 1 km','km',1)$q$,'22023','goal_wording_locked','the wording is locked once a value exists');
select is(public.update_my_goal('a2222222-2222-4222-8222-222222220152','Courir 12 km','km',15,'own_pace',null,null,'close_friends')->>'target_value','15.00','the target stays free');
select throws_ok($q$select public.update_my_goal('a2222222-2222-4222-8222-222222220152','Courir 12 km','km',15,'own_pace',null,null,'public')$q$,'22023','invalid_goal_visibility','an unknown audience is refused');

set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110152';
select is(public.get_friend_goals('a1111111-1111-4111-8111-111111110152'),'[]'::jsonb,'a plain friend does not see a close-friend goal');
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110152';
select lives_ok($q$select public.set_close_friend('b1111111-1111-4111-8111-111111110152',true)$q$,'A marks B as close');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110152';
-- Depuis la 0149, un ami proche se choisit à deux.
select lives_ok($q$select public.set_close_friend('a1111111-1111-4111-8111-111111110152',true)$q$,'B accepts');
select is(public.get_friend_goals('a1111111-1111-4111-8111-111111110152')->0->>'title','Courir 12 km','a close friend sees it');
select ok(not (public.get_friend_goals('a1111111-1111-4111-8111-111111110152')->0 ? 'entries'),'the history of values is not shared');
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110152';
select lives_ok($q$select public.set_my_goal_status('a2222222-2222-4222-8222-222222220152','archived')$q$,'A puts it aside');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110152';
select is(public.get_friend_goals('a1111111-1111-4111-8111-111111110152'),'[]'::jsonb,'a goal put aside is no longer shown');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110152';
select is(public.get_friend_goals('a1111111-1111-4111-8111-111111110152'),'[]'::jsonb,'a stranger sees nothing');

select * from finish();
rollback;
