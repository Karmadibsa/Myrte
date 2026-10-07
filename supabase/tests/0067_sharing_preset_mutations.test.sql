begin;
select plan(7);

select ok(
  has_table_privilege('authenticated','public.sharing_presets','SELECT'),
  'sharing presets remain readable by owner under RLS'
);

select ok(
  not has_table_privilege('authenticated','public.sharing_presets','INSERT'),
  'sharing preset insert requires RPC'
);

select ok(
  not has_table_privilege('authenticated','public.sharing_presets','UPDATE'),
  'sharing preset update requires RPC'
);

select ok(
  not has_table_privilege('authenticated','public.sharing_presets','DELETE'),
  'sharing preset delete requires RPC'
);

insert into auth.users(id,email)
values ('ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa','preset-owner@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_sharing_preset(
    'friend',
    'completed_activity',
    true
  )$$,
  'owner can enable friend sharing through guarded RPC'
);

select is(
  (
    select allowed
    from public.sharing_presets
    where owner_user_id=auth.uid()
      and audience='close_friend'
      and permission_key='completed_activity'
  ),
  true,
  'enabling friend preset also keeps close-friend preset enabled'
);

select throws_ok(
  $$select public.set_sharing_preset(
    'close_friend',
    'completed_activity',
    false
  )$$,
  '23514',
  'close_friend_preset_cannot_be_less_than_friend',
  'RPC prevents close-friend visibility from becoming stricter than friend visibility'
);

select * from finish();
rollback;
