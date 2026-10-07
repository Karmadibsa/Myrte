begin;
select plan(6);

select ok(
  position(
    'pg_advisory_xact_lock' in
    pg_get_functiondef('public.request_friendship_by_handle(text)'::regprocedure)
  ) > 0,
  'direct friendship requests serialize pair creation'
);

select ok(
  position(
    'pg_advisory_xact_lock' in
    pg_get_functiondef('public.accept_friend_invite(text)'::regprocedure)
  ) > 0,
  'private invite acceptance serializes pair creation'
);

insert into auth.users(id,email) values
('11111111-1111-4111-8111-111111111111','pair-lock-a@myrte.test'),
('22222222-2222-4222-8222-222222222222','pair-lock-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('11111111-1111-4111-8111-111111111111','Pair Lock A','pair_lock_a'),
('22222222-2222-4222-8222-222222222222','Pair Lock B','pair_lock_b');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';

select lives_ok(
  $$select public.request_friendship_by_handle('pair_lock_b')$$,
  'first side can create the pending relationship'
);

set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';

select lives_ok(
  $$select public.request_friendship_by_handle('pair_lock_a')$$,
  'reverse request reuses the existing pending relationship'
);

reset role;

select is(
  (
    select count(*)::int
    from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)
          ='11111111-1111-4111-8111-111111111111'::uuid
      and greatest(f.requester_user_id,f.addressee_user_id)
          ='22222222-2222-4222-8222-222222222222'::uuid
  ),
  1,
  'only one friendship row exists for the pair'
);

select is(
  (
    select status::text
    from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)
          ='11111111-1111-4111-8111-111111111111'::uuid
      and greatest(f.requester_user_id,f.addressee_user_id)
          ='22222222-2222-4222-8222-222222222222'::uuid
  ),
  'pending',
  'reverse request does not mutate pending direction implicitly'
);

select * from finish();
rollback;
