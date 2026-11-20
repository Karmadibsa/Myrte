begin;
select plan(22);

select ok(
  not has_table_privilege('authenticated','public.sharing_person_overrides','INSERT'),
  'person sharing override insert requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.sharing_person_overrides','UPDATE'),
  'person sharing override update requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.sharing_person_overrides','DELETE'),
  'person sharing override delete requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.session_sharing_overrides','INSERT'),
  'session sharing override insert requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.session_sharing_overrides','UPDATE'),
  'session sharing override update requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.session_sharing_overrides','DELETE'),
  'session sharing override delete requires RPC'
);

insert into auth.users(id,email) values
('55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa','privacy-a@myrte.test'),
('66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb','privacy-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone) values
('55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Privacy A','privacy_a','Europe/Paris'),
('66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Privacy B','privacy_b','Europe/Paris');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.set_person_sharing_override(
    '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb','goal_text',true
  )$$,
  '23514',
  'accepted_friendship_required',
  'override cannot be prepared before friendship is accepted'
);

reset role;
insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '55555555-0000-4000-8000-000000000001',
  '55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'accepted',
  now()
);

insert into public.notification_person_preferences(
  user_id,source_user_id,category,enabled
) values (
  '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'encouragement_received',
  false
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_person_sharing_override(
    '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb','goal_text',true
  )$$,
  'accepted friend can receive a person-level sharing override'
);

reset role;

select is(
  (select count(*)::int
   from public.sharing_person_overrides
   where owner_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and viewer_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and permission_key='goal_text'),
  1,
  'person sharing override is stored once'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.create_spontaneous_session_idempotent(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    now(),
    '23232323-0000-4000-8000-000000000001'::uuid,
    30,
    null,
    null
  )$$,
  'owner can create a session for session-level privacy test'
);

select lives_ok(
  $$select public.set_session_sharing_override(
    (select id from public.sessions
     where user_id=auth.uid()
     order by created_at desc limit 1),
    '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'duration_distance',
    false
  )$$,
  'accepted friend can receive a session-level override'
);

reset role;

select is(
  (select count(*)::int
   from public.session_sharing_overrides
   where owner_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and viewer_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  1,
  'session sharing override is stored once'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_close_friend(
    '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true
  )$$,
  'close-friend state can be set before relationship cleanup'
);

select lives_ok(
  $$select public.block_user(
    '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  )$$,
  'blocking the person succeeds'
);

reset role;
select is(
  (select count(*)::int
   from public.sharing_person_overrides
   where (owner_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
          and viewer_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb')
      or (owner_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
          and viewer_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa')),
  0,
  'blocking clears person-level sharing state in both directions'
);

select is(
  (select count(*)::int
   from public.session_sharing_overrides
   where (owner_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
          and viewer_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb')
      or (owner_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
          and viewer_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa')),
  0,
  'blocking clears session sharing state in both directions'
);

select is(
  (select count(*)::int
   from public.close_friend_flags
   where (owner_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
          and friend_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb')
      or (owner_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
          and friend_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa')),
  0,
  'blocking clears close-friend state'
);

select is(
  (select count(*)::int
   from public.notification_person_preferences
   where (user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
          and source_user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb')
      or (user_id='66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
          and source_user_id='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa')),
  0,
  'blocking clears relationship-scoped notification preferences'
);

select is(
  (select status::text
   from public.friendships
   where id='55555555-0000-4000-8000-000000000001'),
  'removed',
  'blocking ends the friendship'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='55555555-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.set_person_sharing_override(
    '66666666-bbbb-4bbb-8bbb-bbbbbbbbbbbb','goal_text',true
  )$$,
  '23514',
  'accepted_friendship_required',
  'stale override cannot be recreated after relationship ended'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.clear_person_sharing_override(uuid,public.sharing_permission_key)',
    'EXECUTE'
  ),
  'owner can explicitly clear a person override'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.clear_session_sharing_override(uuid,uuid,public.sharing_permission_key)',
    'EXECUTE'
  ),
  'owner can explicitly clear a session override'
);

select * from finish();
rollback;
