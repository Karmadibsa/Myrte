begin;
select plan(9);

select has_function(
  'public',
  'get_my_blocked_users',
  array[]::text[],
  'owner-only blocked-users projection exists'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.get_my_blocked_users()',
    'EXECUTE'
  ),
  'authenticated role may execute blocked-users projection'
);

select ok(
  not has_table_privilege(
    'authenticated',
    'public.user_blocks',
    'SELECT'
  ),
  'raw user_blocks remains unreadable to authenticated'
);

insert into auth.users(id,email) values
('aaaaaaaa-1010-4010-8010-aaaaaaaaaaaa','blocked-owner@myrte.test'),
('bbbbbbbb-1010-4010-8010-bbbbbbbbbbbb','blocked-target@myrte.test'),
('cccccccc-1010-4010-8010-cccccccccccc','blocked-other@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-1010-4010-8010-aaaaaaaaaaaa','Blocked Owner','blocked_owner'),
('bbbbbbbb-1010-4010-8010-bbbbbbbbbbbb','Blocked Target','blocked_target'),
('cccccccc-1010-4010-8010-cccccccccccc','Blocked Other','blocked_other');

insert into public.user_blocks(blocker_user_id,blocked_user_id,created_at) values
(
  'aaaaaaaa-1010-4010-8010-aaaaaaaaaaaa',
  'bbbbbbbb-1010-4010-8010-bbbbbbbbbbbb',
  now()-interval '2 minutes'
),
(
  'cccccccc-1010-4010-8010-cccccccccccc',
  'aaaaaaaa-1010-4010-8010-aaaaaaaaaaaa',
  now()-interval '1 minute'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-1010-4010-8010-aaaaaaaaaaaa';

select is(
  (select count(*)::int from public.get_my_blocked_users()),
  1,
  'projection only returns people blocked by the caller'
);

select is(
  (select blocked_user_id from public.get_my_blocked_users()),
  'bbbbbbbb-1010-4010-8010-bbbbbbbbbbbb'::uuid,
  'projection returns the blocked target'
);

select is(
  (select display_name from public.get_my_blocked_users()),
  'Blocked Target',
  'projection exposes only useful display identity'
);

select ok(
  not exists(
    select 1
    from public.get_my_blocked_users()
    where blocked_user_id='cccccccc-1010-4010-8010-cccccccccccc'::uuid
  ),
  'projection never reveals who blocked the caller'
);

select lives_ok(
  $$select public.unblock_user(
    'bbbbbbbb-1010-4010-8010-bbbbbbbbbbbb'::uuid
  )$$,
  'caller can unblock a person returned by the projection'
);

select is(
  (select count(*)::int from public.get_my_blocked_users()),
  0,
  'unblocked person disappears from the owner projection'
);

select * from finish();
rollback;
