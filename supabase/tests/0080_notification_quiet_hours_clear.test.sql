begin;
select plan(6);

insert into auth.users(id,email)
values ('a0a0a0a0-8080-4080-8080-808080808080','quiet-clear@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='a0a0a0a0-8080-4080-8080-808080808080';

select lives_ok(
  $$select public.set_notification_quiet_hours('22:30','07:15')$$,
  'user can configure quiet hours'
);

select is(
  (
    select count(*)::int
    from public.notification_preferences
    where user_id=auth.uid()
      and quiet_hours_start='22:30'
      and quiet_hours_end='07:15'
  ),
  5,
  'configured quiet hours apply to all notification categories'
);

select lives_ok(
  $$select public.set_notification_quiet_hours(null,null)$$,
  'user can clear quiet hours'
);

select is(
  (
    select count(*)::int
    from public.notification_preferences
    where user_id=auth.uid()
      and (quiet_hours_start is not null or quiet_hours_end is not null)
  ),
  0,
  'clearing removes quiet hours from every category'
);

select is(
  (
    select count(*)::int
    from public.notification_preferences
    where user_id=auth.uid()
  ),
  5,
  'clearing quiet hours keeps category preference rows'
);

select lives_ok(
  $$select public.set_notification_preference(
    'session_reminder',
    true,
    null,
    null
  )$$,
  'category can be enabled without recreating quiet hours'
);

select * from finish();
rollback;
