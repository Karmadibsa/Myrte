begin;
select plan(16);

select ok(
  has_table_privilege('authenticated','public.activity_types','SELECT'),
  'activities remain readable under RLS'
);
select ok(
  not has_table_privilege('authenticated','public.activity_types','INSERT'),
  'custom activity creation requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.activity_types','UPDATE'),
  'custom activity hiding requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.user_activity_preferences','INSERT'),
  'activity preference insert requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.user_activity_preferences','UPDATE'),
  'activity preference update requires RPC'
);
select ok(
  not has_table_privilege('authenticated','public.user_activity_preferences','DELETE'),
  'activity preference delete requires RPC'
);
select has_function(
  'public','set_activity_preference',
  array['uuid','boolean','smallint'],
  'activity preference RPC exists'
);
select has_function(
  'public','hide_custom_activity',
  array['uuid'],
  'custom activity hide RPC exists'
);

insert into auth.users(id,email) values
('33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa','activity-a@myrte.test'),
('44444444-bbbb-4bbb-8bbb-bbbbbbbbbbbb','activity-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone) values
('33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Activity A','activity_a','Europe/Paris'),
('44444444-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Activity B','activity_b','Europe/Paris');

insert into public.activity_types(
  id,label,supports_duration,supports_distance,is_system,owner_user_id
) values (
  '33333333-0000-4000-8000-000000000001',
  'Activité privée A',
  true,
  false,
  false,
  '33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_activity_preference(
    '33333333-0000-4000-8000-000000000001'::uuid,true,3::smallint
  )$$,
  'owner can prefer their visible custom activity'
);

reset role;
select is(
  (select sort_order::int
   from public.user_activity_preferences
   where user_id='33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and activity_type_id='33333333-0000-4000-8000-000000000001'),
  3,
  'preference stores requested sort order'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='44444444-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

select throws_ok(
  $$select public.set_activity_preference(
    '33333333-0000-4000-8000-000000000001'::uuid,true,0::smallint
  )$$,
  '23503',
  'activity_type_not_available',
  'another user cannot prefer a private custom activity'
);

set local request.jwt.claim.sub='33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.hide_custom_activity(
    '33333333-0000-4000-8000-000000000001'
  )$$,
  'owner can hide their custom activity'
);

reset role;
select ok(
  (select hidden_at is not null
   from public.activity_types
   where id='33333333-0000-4000-8000-000000000001'),
  'hidden custom activity remains in history instead of being deleted'
);

select is(
  (select count(*)::int
   from public.user_activity_preferences
   where user_id='33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and activity_type_id='33333333-0000-4000-8000-000000000001'),
  0,
  'hiding a custom activity removes its preference atomically'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.set_activity_preference(
    '33333333-0000-4000-8000-000000000001'::uuid,true,0::smallint
  )$$,
  '23503',
  'activity_type_not_available',
  'hidden custom activity cannot be re-added as frequent'
);

select lives_ok(
  $$select public.set_activity_preference(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    true,
    0::smallint
  )$$,
  'system activity remains selectable'
);

select * from finish();
rollback;
