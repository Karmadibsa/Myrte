begin;
select plan(8);

insert into auth.users(id,email) values
('aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa','block-privacy-a@myrte.test'),
('bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb','block-privacy-b@myrte.test'),
('cccccccc-2020-4020-8020-cccccccccccc','block-privacy-c@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa','Block Privacy A','block_privacy_a'),
('bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb','Block Privacy B','block_privacy_b'),
('cccccccc-2020-4020-8020-cccccccccccc','Block Privacy C','block_privacy_c');

insert into public.user_blocks(blocker_user_id,blocked_user_id) values
('bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb','aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa'),
('aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa','cccccccc-2020-4020-8020-cccccccccccc');

insert into private.invite_tokens(
  creator_user_id,token_hash,expires_at,max_uses
) values
(
  'bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb',
  private.hash_invite_token('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'),
  now()+interval '1 hour',
  1
),
(
  'cccccccc-2020-4020-8020-cccccccccccc',
  private.hash_invite_token('cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc'),
  now()+interval '1 hour',
  1
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa';

select throws_ok(
  $$select public.request_friendship_by_handle('block_privacy_b')$$,
  'P0002',
  'profile_not_found',
  'incoming block is indistinguishable from an unavailable exact handle'
);

reset role;

select ok(
  not exists(
    select 1
    from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)
          =least(
            'aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa'::uuid,
            'bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb'::uuid
          )
      and greatest(f.requester_user_id,f.addressee_user_id)
          =greatest(
            'aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa'::uuid,
            'bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb'::uuid
          )
  ),
  'hidden incoming block creates no friendship row'
);

set local role authenticated;

select throws_ok(
  $$select public.request_friendship_by_handle('block_privacy_c')$$,
  '42501',
  'relationship_blocked',
  'caller still receives an explicit error for their own outgoing block'
);

select throws_ok(
  $$select public.accept_friend_invite(
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
  )$$,
  'P0002',
  'invite_unavailable',
  'invite creator blocking the caller is indistinguishable from an unavailable invite'
);

reset role;

select is(
  (
    select used_count
    from private.invite_tokens
    where token_hash=private.hash_invite_token(
      'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
    )
  ),
  0,
  'hidden incoming block does not consume the private invite'
);

set local role authenticated;

select throws_ok(
  $$select public.accept_friend_invite(
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc'
  )$$,
  '42501',
  'relationship_blocked',
  'caller still receives an explicit error when they blocked the invite creator'
);

-- Le corps est dans une fonction privée depuis 0150.
reset role;
select ok(
  position(
    'pg_advisory_xact_lock' in
    pg_get_functiondef('private.request_friendship(uuid,uuid)'::regprocedure)
  ) > 0,
  'friendship request keeps pair serialization'
);

select ok(
  position(
    'pg_advisory_xact_lock' in
    pg_get_functiondef('public.accept_friend_invite(text)'::regprocedure)
  ) > 0,
  'invite acceptance keeps pair serialization'
);

select * from finish();
rollback;
