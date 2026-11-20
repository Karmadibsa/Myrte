begin;
select plan(8);

select ok(
  position(
    'private.lock_relationship_pair' in
    pg_get_functiondef(
      'public.send_encouragement_idempotent(uuid,text,uuid,uuid)'::regprocedure
    )
  ) > 0,
  'encouragement creation serializes against relationship transitions'
);

select ok(
  position(
    'private.lock_relationship_pair' in
    pg_get_functiondef(
      'public.create_support_request_idempotent(uuid[],uuid)'::regprocedure
    )
  ) > 0,
  'support-request creation serializes against relationship transitions'
);

insert into auth.users(id,email) values
('aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa','social-race-a@myrte.test'),
('bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb','social-race-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa','Social Race A','social_race_a'),
('bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb','Social Race B','social_race_b');

insert into public.friendships(
  requester_user_id,addressee_user_id,status,responded_at
) values (
  'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa',
  'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb',
  'accepted',
  now()
);

insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled) values
(
  'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa',
  'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb',
  true
);

insert into public.notification_preferences(user_id,category,enabled) values
(
  'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb',
  'support_request_received',
  true
)
on conflict(user_id,category) do update set enabled=excluded.enabled;

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb';

select lives_ok(
  $$select public.block_user(
    'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa'::uuid
  )$$,
  'blocking the peer succeeds'
);

reset role;

select is(
  (
    select status::text
    from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)
          =least(
            'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa'::uuid,
            'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb'::uuid
          )
      and greatest(f.requester_user_id,f.addressee_user_id)
          =greatest(
            'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa'::uuid,
            'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb'::uuid
          )
  ),
  'removed',
  'block transition removes the accepted friendship atomically'
);

set local role authenticated;
set local request.jwt.claim.sub='aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa';

select throws_ok(
  $$select public.send_encouragement_idempotent(
    'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb'::uuid,
    (select key from public.social_reaction_catalog where active order by key limit 1),
    null::uuid,
    'aaaaaaaa-3030-4030-8030-aaaaaaaa0001'::uuid
  )$$,
  '23514',
  'accepted_friendship_required',
  'blocked sender sees only the generic missing accepted friendship'
);

select throws_ok(
  $$select public.create_support_request_idempotent(
    array['bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb'::uuid],
    'aaaaaaaa-3030-4030-8030-aaaaaaaa0002'::uuid
  )$$,
  '23514',
  'accepted_friendship_required',
  'blocked requester sees only the generic missing accepted friendship'
);

reset role;

select is(
  (
    select count(*)::int
    from public.encouragements
    where sender_user_id='aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa'::uuid
      and recipient_user_id='bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb'::uuid
  ),
  0,
  'no encouragement crosses the block boundary'
);

select is(
  (
    select count(*)::int
    from public.support_requests
    where requester_user_id='aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa'::uuid
  ),
  0,
  'no support request crosses the block boundary'
);

select * from finish();
rollback;
