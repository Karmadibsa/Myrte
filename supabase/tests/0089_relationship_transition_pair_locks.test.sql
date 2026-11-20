begin;
select plan(7);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef('public.respond_friendship(uuid,boolean)'::regprocedure)
  ) > 0,
  'friendship response uses the relationship pair lock'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef('public.unblock_user(uuid)'::regprocedure)
  ) > 0,
  'unblock uses the relationship pair lock'
);

insert into auth.users(id,email) values
('aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa','respond-lock-a@myrte.test'),
('bbbbbbbb-9999-4999-8999-bbbbbbbbbbbb','respond-lock-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa','Respond Lock A','respond_lock_a'),
('bbbbbbbb-9999-4999-8999-bbbbbbbbbbbb','Respond Lock B','respond_lock_b');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status
) values (
  'cccccccc-9999-4999-8999-cccccccccccc',
  'aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa',
  'bbbbbbbb-9999-4999-8999-bbbbbbbbbbbb',
  'pending'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-9999-4999-8999-bbbbbbbbbbbb';

select lives_ok(
  $$select public.respond_friendship(
    'cccccccc-9999-4999-8999-cccccccccccc'::uuid,
    true
  )$$,
  'pending request can still be accepted'
);

select is(
  (
    select relationship_status::text
    from public.get_circle_relationships()
    where friendship_id='cccccccc-9999-4999-8999-cccccccccccc'
  ),
  'accepted',
  'accepted relationship remains visible through circle projection'
);

select throws_ok(
  $$select public.respond_friendship(
    'cccccccc-9999-4999-8999-cccccccccccc'::uuid,
    true
  )$$,
  'P0002',
  'friendship_not_actionable',
  'accepted request cannot be responded to twice'
);

select throws_ok(
  $$select public.unblock_user(
    'bbbbbbbb-9999-4999-8999-bbbbbbbbbbbb'::uuid
  )$$,
  '23514',
  'cannot_unblock_self',
  'unblock rejects self target'
);

set local request.jwt.claim.sub='aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa';

select lives_ok(
  $$select public.block_user(
    'bbbbbbbb-9999-4999-8999-bbbbbbbbbbbb'::uuid
  )$$,
  'block can be created before unblock'
);

select * from finish();
rollback;
