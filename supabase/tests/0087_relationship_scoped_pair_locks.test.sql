begin;
select plan(12);

select has_function(
  'private',
  'lock_relationship_pair',
  array['uuid','uuid'],
  'private pair lock helper exists'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'private.lock_relationship_pair(uuid,uuid)',
    'EXECUTE'
  ),
  'authenticated role cannot execute pair lock helper directly'
);

select throws_ok(
  $$select private.lock_relationship_pair(
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid
  )$$,
  '23514',
  'invalid_relationship_pair',
  'pair lock rejects self-pairs'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef('public.set_close_friend(uuid,boolean)'::regprocedure)
  ) > 0,
  'close-friend mutation uses the pair lock'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef(
      'public.set_person_sharing_override(uuid,public.sharing_permission_key,boolean)'::regprocedure
    )
  ) > 0,
  'person sharing mutation uses the pair lock'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef(
      'public.set_session_sharing_override(uuid,uuid,public.sharing_permission_key,boolean)'::regprocedure
    )
  ) > 0,
  'session sharing mutation uses the pair lock'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef(
      'public.set_person_notification_preference(uuid,public.notification_category,boolean)'::regprocedure
    )
  ) > 0,
  'person notification mutation uses the pair lock'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef('public.remove_friendship(uuid)'::regprocedure)
  ) > 0,
  'friendship removal uses the pair lock'
);

select ok(
  position(
    'lock_relationship_pair' in
    pg_get_functiondef('public.block_user(uuid)'::regprocedure)
  ) > 0,
  'blocking uses the pair lock'
);

insert into auth.users(id,email) values
('aaaaaaaa-1111-4111-8111-111111111111','relationship-lock-a@myrte.test'),
('bbbbbbbb-2222-4222-8222-222222222222','relationship-lock-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-1111-4111-8111-111111111111','Lock A','relationship_lock_a'),
('bbbbbbbb-2222-4222-8222-222222222222','Lock B','relationship_lock_b');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  'cccccccc-3333-4333-8333-333333333333',
  'aaaaaaaa-1111-4111-8111-111111111111',
  'bbbbbbbb-2222-4222-8222-222222222222',
  'accepted',
  now()
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-1111-4111-8111-111111111111';

select lives_ok(
  $$select public.set_close_friend(
    'bbbbbbbb-2222-4222-8222-222222222222'::uuid,
    true
  )$$,
  'relationship-scoped setting succeeds while friendship is active'
);

select lives_ok(
  $$select public.block_user(
    'bbbbbbbb-2222-4222-8222-222222222222'::uuid
  )$$,
  'blocking succeeds and ends the relationship'
);

select throws_ok(
  $$select public.set_close_friend(
    'bbbbbbbb-2222-4222-8222-222222222222'::uuid,
    true
  )$$,
  '23514',
  'accepted_friendship_required',
  'relationship-scoped setting cannot be recreated after block'
);

select * from finish();
rollback;
