begin;
select plan(8);

insert into auth.users(id,email) values
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','rls-a@myrte.test'),
('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','rls-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','User A','rlsa'),
('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','User B','rlsb');
insert into public.practice_profiles(user_id,current_situation,realistic_min_sessions_per_week,normal_sessions_per_week) values
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','starting',1,2),
('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','starting',1,2);
insert into public.sessions(id,user_id,activity_type_id,origin,planning_precision,planned_date,current_planning_state)
select 'aaaaaaaa-0000-4000-8000-000000000001','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',a.id,'planned','date',current_date,'scheduled'
from public.activity_types a where a.canonical_key='walking_hiking';
insert into public.sessions(id,user_id,activity_type_id,origin,planning_precision,planned_date,current_planning_state)
select 'bbbbbbbb-0000-4000-8000-000000000001','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',a.id,'planned','date',current_date,'scheduled'
from public.activity_types a where a.canonical_key='walking_hiking';

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select is((select count(*)::int from public.profiles),1,'A sees only own profile');
select is((select count(*)::int from public.practice_profiles),1,'A sees only own practice profile');
select is((select count(*)::int from public.sessions),1,'A sees only own session');
select is((with changed as (
  update public.profiles set display_name='Hacked'
  where user_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' returning 1
) select count(*)::int from changed),0,'A cannot update B profile');
select ok(
  not has_table_privilege('authenticated','public.sessions','UPDATE'),
  'authenticated cannot bypass session mutation RPCs with direct UPDATE'
);
select is((select count(*)::int from public.activity_types where is_system),11,'system activities remain readable');
select ok(not public.resolve_social_permission(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',null,'goal_text'
),'no friendship means no social permission');

reset role;
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','accepted',now());
insert into public.sharing_presets(owner_user_id,audience,permission_key,allowed)
values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','friend','goal_text',true);
insert into public.user_blocks(blocker_user_id,blocked_user_id)
values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select ok(not public.resolve_social_permission(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',null,'goal_text'
),'block overrides accepted friendship and sharing preset');

select * from finish();
rollback;
