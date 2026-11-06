begin;
select plan(10);

insert into auth.users(id,email) values
('11111111-9898-4989-8989-111111111111','invite-guard-a@myrte.test'),
('22222222-9898-4989-8989-222222222222','invite-guard-b@myrte.test');
insert into public.profiles(user_id,display_name,social_handle) values
('11111111-9898-4989-8989-111111111111','Invite Guard A','invite_guard_a'),
('22222222-9898-4989-8989-222222222222','Invite Guard B','invite_guard_b');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-9898-4989-8989-111111111111';

select throws_ok(
  $$select * from public.create_friend_invite(null::integer)$$,
  '23514', 'invalid_invite_expiry',
  'null expiry is rejected explicitly rather than bypassing the bound'
);
select throws_ok(
  $$select * from public.create_friend_invite(169)$$,
  '23514', 'invalid_invite_expiry',
  'existing seven-day maximum remains unchanged'
);
select lives_ok(
  $$select * from public.create_friend_invite(168)$$,
  'seven-day invite is still creatable'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub='22222222-9898-4989-8989-222222222222';

select throws_ok(
  $$select public.accept_friend_invite(null::text)$$,
  'P0002', 'invalid_invite',
  'null token is rejected without attempting to hash'
);
select throws_ok(
  $$select public.accept_friend_invite(repeat('a', 100000))$$,
  'P0002', 'invalid_invite',
  'oversized tokens are rejected before hashing'
);
select throws_ok(
  $$select public.accept_friend_invite(repeat('g', 64))$$,
  'P0002', 'invalid_invite',
  'non-hexadecimal invite tokens are rejected'
);
select throws_ok(
  $$select public.accept_friend_invite(repeat('A', 64))$$,
  'P0002', 'invalid_invite',
  'uppercase tokens not issued by Myrte are rejected'
);
select throws_ok(
  $$select public.accept_friend_invite(repeat('0', 64))$$,
  'P0002', 'invite_unavailable',
  'valid syntax with an unknown token keeps the same neutral response'
);

reset role;

select is(
  (select count(*)::int from public.friendships
    where '22222222-9898-4989-8989-222222222222'::uuid
      in (requester_user_id,addressee_user_id)),
  0,
  'invalid tokens do not create a friendship'
);
select ok(
  position('pg_advisory_xact_lock' in
    pg_get_functiondef('public.accept_friend_invite(text)'::regprocedure))>0,
  'existing relationship concurrency guard remains in the RPC'
);

select * from finish();
rollback;
