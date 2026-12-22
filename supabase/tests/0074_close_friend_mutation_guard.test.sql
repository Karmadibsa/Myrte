begin;
select plan(7);

select ok(
  not has_table_privilege('authenticated','public.close_friend_flags','SELECT'),
  'close-friend flags cannot be read directly by authenticated'
);

select ok(
  not has_table_privilege('authenticated','public.close_friend_flags','INSERT'),
  'direct close-friend insert is forbidden'
);

select ok(
  not has_table_privilege('authenticated','public.close_friend_flags','UPDATE'),
  'direct close-friend update is forbidden'
);

select ok(
  not has_table_privilege('authenticated','public.close_friend_flags','DELETE'),
  'direct close-friend delete is forbidden'
);

insert into auth.users(id,email) values
('bbbbbbbb-7777-4777-8777-777777777771','close-a@myrte.test'),
('bbbbbbbb-7777-4777-8777-777777777772','close-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('bbbbbbbb-7777-4777-8777-777777777771','Close A','close_a'),
('bbbbbbbb-7777-4777-8777-777777777772','Close B','close_b');

insert into public.friendships(
  requester_user_id,addressee_user_id,status,responded_at
) values (
  'bbbbbbbb-7777-4777-8777-777777777771',
  'bbbbbbbb-7777-4777-8777-777777777772',
  'accepted',
  now()
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.set_close_friend(
    'bbbbbbbb-7777-4777-8777-777777777772'::uuid,
    true
  )$$,
  'guarded close-friend RPC remains available'
);

-- Depuis 0149, l'accord de l'autre personne est nécessaire.
set local request.jwt.claim.sub='bbbbbbbb-7777-4777-8777-777777777772';
do $$ begin
  perform public.set_close_friend('bbbbbbbb-7777-4777-8777-777777777771'::uuid,true);
end $$;

reset role;

select is(
  (
    select enabled
    from public.close_friend_flags
    where owner_user_id='bbbbbbbb-7777-4777-8777-777777777771'::uuid
      and friend_user_id='bbbbbbbb-7777-4777-8777-777777777772'::uuid
  ),
  true,
  'RPC can enable close-friend state'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.set_close_friend(
    'bbbbbbbb-7777-4777-8777-777777777772'::uuid,
    false
  )$$,
  'guarded RPC can disable close-friend state'
);

select * from finish();
rollback;
