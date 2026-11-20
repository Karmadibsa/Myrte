begin;
select plan(7);

select ok(
  not has_table_privilege('authenticated','public.notification_preferences','SELECT'),
  'raw notification preferences are not browser-readable'
);

select has_function(
  'public',
  'get_my_notification_preferences',
  array[]::text[],
  'owner notification preference projection exists'
);

insert into auth.users(id,email) values
('11111111-aaaa-4aaa-8aaa-111111111111','notification-projection-a@myrte.test'),
('22222222-bbbb-4bbb-8bbb-222222222222','notification-projection-b@myrte.test');

insert into public.notification_preferences(
  user_id,category,enabled,quiet_hours_start,quiet_hours_end
) values
(
  '11111111-aaaa-4aaa-8aaa-111111111111',
  'session_reminder',true,'22:00','08:00'
),
(
  '22222222-bbbb-4bbb-8bbb-222222222222',
  'weekly_review_reminder',true,null,null
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-111111111111';

select is(
  (select count(*)::int from public.get_my_notification_preferences()),
  1,
  'projection only returns the authenticated user rows'
);

select is(
  (select category::text from public.get_my_notification_preferences()),
  'session_reminder',
  'projection exposes the category'
);

select is(
  (select enabled from public.get_my_notification_preferences()),
  true,
  'projection exposes enabled state'
);

select is(
  (select quiet_hours_start::text from public.get_my_notification_preferences()),
  '22:00:00',
  'projection exposes quiet-hours start'
);

select is(
  (select quiet_hours_end::text from public.get_my_notification_preferences()),
  '08:00:00',
  'projection exposes quiet-hours end'
);

select * from finish();
rollback;
