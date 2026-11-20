begin;
select plan(4);

insert into auth.users(id,email)
values ('bbbbbbbb-5555-4555-8555-555555555555','invite-expiry@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-5555-4555-8555-555555555555';

select lives_ok(
  $$select * from public.create_friend_invite(168)$$,
  'seven-day private invite remains valid'
);

select throws_ok(
  $$select * from public.create_friend_invite(169)$$,
  '23514',
  'invalid_invite_expiry',
  'invite cannot exceed seven days'
);

select lives_ok(
  $$select * from public.create_friend_invite(1)$$,
  'shorter private invite remains allowed'
);

reset role;

select ok(
  not exists(
    select 1
    from private.invite_tokens
    where creator_user_id='bbbbbbbb-5555-4555-8555-555555555555'
      and expires_at>created_at+interval '168 hours'
  ),
  'stored invites never exceed seven days'
);

select * from finish();
rollback;
