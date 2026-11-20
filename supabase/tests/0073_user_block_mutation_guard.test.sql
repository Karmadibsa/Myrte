begin;
select plan(7);

select ok(
  not has_table_privilege('authenticated','public.user_blocks','SELECT'),
  'user blocks cannot be read directly by authenticated'
);

select ok(
  not has_table_privilege('authenticated','public.user_blocks','INSERT'),
  'direct block insert is forbidden'
);

select ok(
  not has_table_privilege('authenticated','public.user_blocks','UPDATE'),
  'direct block update is forbidden'
);

select ok(
  not has_table_privilege('authenticated','public.user_blocks','DELETE'),
  'direct unblock delete is forbidden'
);

insert into auth.users(id,email) values
('aaaaaaaa-7777-4777-8777-777777777771','block-a@myrte.test'),
('aaaaaaaa-7777-4777-8777-777777777772','block-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-7777-4777-8777-777777777771','Block A','block_a'),
('aaaaaaaa-7777-4777-8777-777777777772','Block B','block_b');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  'aaaaaaaa-7777-4777-8777-777777777773',
  'aaaaaaaa-7777-4777-8777-777777777771',
  'aaaaaaaa-7777-4777-8777-777777777772',
  'accepted',
  now()
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.block_user('aaaaaaaa-7777-4777-8777-777777777772'::uuid)$$,
  'guarded block RPC remains available'
);

reset role;

select is(
  (
    select status::text
    from public.friendships
    where id='aaaaaaaa-7777-4777-8777-777777777773'
  ),
  'removed',
  'blocking still closes the relationship through the RPC'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.unblock_user('aaaaaaaa-7777-4777-8777-777777777772'::uuid)$$,
  'guarded unblock RPC remains available'
);

select * from finish();
rollback;
