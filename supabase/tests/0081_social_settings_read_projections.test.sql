begin;
select plan(12);

select ok(
  not has_table_privilege('authenticated','public.sharing_presets','SELECT'),
  'raw sharing presets are not browser-readable'
);
select ok(
  not has_table_privilege('authenticated','public.sharing_person_overrides','SELECT'),
  'raw person sharing overrides are not browser-readable'
);
select ok(
  not has_table_privilege('authenticated','public.notification_person_preferences','SELECT'),
  'raw person notification preferences are not browser-readable'
);

select has_function(
  'public','get_my_sharing_presets',array[]::text[],
  'owner sharing preset projection exists'
);
select has_function(
  'public','get_my_person_sharing_overrides',array['uuid'],
  'person sharing override projection exists'
);
select has_function(
  'public','get_my_person_notification_preferences',array['uuid'],
  'person notification preference projection exists'
);

insert into auth.users(id,email) values
('11111111-8888-4888-8888-111111111111','projection-owner@myrte.test'),
('22222222-8888-4888-8888-222222222222','projection-peer@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('11111111-8888-4888-8888-111111111111','Projection Owner','projection_owner'),
('22222222-8888-4888-8888-222222222222','Projection Peer','projection_peer');

insert into public.friendships(
  requester_user_id,addressee_user_id,status,responded_at
) values (
  '11111111-8888-4888-8888-111111111111',
  '22222222-8888-4888-8888-222222222222',
  'accepted',
  now()
);

insert into public.sharing_presets(
  owner_user_id,audience,permission_key,allowed
) values (
  '11111111-8888-4888-8888-111111111111',
  'friend','goal_text',true
);

insert into public.sharing_person_overrides(
  owner_user_id,viewer_user_id,permission_key,allowed
) values (
  '11111111-8888-4888-8888-111111111111',
  '22222222-8888-4888-8888-222222222222',
  'feeling',false
);

insert into public.notification_person_preferences(
  user_id,source_user_id,category,enabled
) values (
  '11111111-8888-4888-8888-111111111111',
  '22222222-8888-4888-8888-222222222222',
  'encouragement_received',false
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-8888-4888-8888-111111111111';

select is(
  (select count(*)::int from public.get_my_sharing_presets()),
  1,
  'owner projection returns only own sharing presets'
);
select is(
  (select allowed from public.get_my_sharing_presets()
   where permission_key='goal_text' and audience='friend'),
  true,
  'sharing preset projection returns the configured value'
);
select is(
  (select allowed from public.get_my_person_sharing_overrides(
    '22222222-8888-4888-8888-222222222222'
  ) where permission_key='feeling'),
  false,
  'person sharing projection returns the configured override'
);
select is(
  (select enabled from public.get_my_person_notification_preferences(
    '22222222-8888-4888-8888-222222222222'
  ) where category='encouragement_received'),
  false,
  'person notification projection returns the configured value'
);

select throws_ok(
  $$select * from public.get_my_person_sharing_overrides(
    '11111111-8888-4888-8888-111111111111'
  )$$,
  '23514',
  'cannot_configure_self',
  'person sharing projection rejects self lookup'
);
select throws_ok(
  $$select * from public.get_my_person_notification_preferences(
    '11111111-8888-4888-8888-111111111111'
  )$$,
  '23514',
  'cannot_configure_self',
  'person notification projection rejects self lookup'
);

select * from finish();
rollback;
