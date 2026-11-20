begin;
select plan(9);

insert into auth.users(id,email) values
('11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa','cleanup-a@myrte.test'),
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','cleanup-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Cleanup A','cleanup_a'),
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Cleanup B','cleanup_b');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '33333333-cccc-4ccc-8ccc-cccccccccccc',
  '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'accepted',
  now()
);

insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
values (
  '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  true
);

insert into public.sharing_person_overrides(
  owner_user_id,viewer_user_id,permission_key,allowed
) values (
  '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'goal_text',
  true
);

insert into public.notification_person_preferences(
  user_id,source_user_id,category,enabled
) values (
  '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'encouragement_received',
  false
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.remove_friendship(
    '33333333-cccc-4ccc-8ccc-cccccccccccc'
  )$$,
  'friendship can be removed'
);

reset role;

select is(
  (select status::text from public.friendships
   where id='33333333-cccc-4ccc-8ccc-cccccccccccc'),
  'removed',
  'relationship is marked removed'
);

select is(
  (select count(*)::int from public.close_friend_flags
   where owner_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and friend_user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'close-friend classification is cleared'
);

select is(
  (select count(*)::int from public.sharing_person_overrides
   where owner_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and viewer_user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'person sharing override is cleared'
);

select is(
  (select count(*)::int from public.notification_person_preferences
   where user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0,
  'per-person social notification preference is cleared'
);

update public.friendships
set requester_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    addressee_user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    status='accepted',
    responded_at=now(),
    ended_at=null
where id='33333333-cccc-4ccc-8ccc-cccccccccccc';

insert into public.sharing_person_overrides(
  owner_user_id,viewer_user_id,permission_key,allowed
) values (
  '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'completed_activity',
  true
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.block_user(
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  )$$,
  'user can block former friend'
);

reset role;

select is(
  (select count(*)::int from public.sharing_person_overrides
   where owner_user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and viewer_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0,
  'blocking clears reverse sharing overrides too'
);

select ok(
  exists(
    select 1 from public.user_blocks
    where blocker_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      and blocked_user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  ),
  'block remains stored'
);

select is(
  (select status::text from public.friendships
   where id='33333333-cccc-4ccc-8ccc-cccccccccccc'),
  'removed',
  'blocking leaves relationship removed'
);

select * from finish();
rollback;
