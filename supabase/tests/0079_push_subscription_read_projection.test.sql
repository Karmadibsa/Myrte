begin;
select plan(7);

select ok(
  not has_table_privilege('authenticated','public.push_subscriptions','SELECT'),
  'browser role cannot read raw push subscription rows'
);

select has_function(
  'public','get_my_push_subscriptions',
  array[]::text[],
  'safe owner-only push projection exists'
);

insert into auth.users(id,email) values
('f1f1f1f1-7777-4777-8777-777777777771','push-view-a@myrte.test'),
('f2f2f2f2-7777-4777-8777-777777777772','push-view-b@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='f1f1f1f1-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/view-a',
    'p256dh-owner-a-key',
    'auth-owner-a',
    'browser A'
  )$$,
  'first owner can register subscription'
);

set local request.jwt.claim.sub='f2f2f2f2-7777-4777-8777-777777777772';

select lives_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/view-b',
    'p256dh-owner-b-key',
    'auth-owner-b',
    'browser B'
  )$$,
  'second owner can register subscription'
);

set local request.jwt.claim.sub='f1f1f1f1-7777-4777-8777-777777777771';

select is(
  (select count(*)::int from public.get_my_push_subscriptions()),
  1,
  'safe projection returns only current users subscriptions'
);

select is(
  (select user_agent_summary from public.get_my_push_subscriptions()),
  'browser A',
  'safe projection returns allowed device metadata'
);

select ok(
  pg_get_functiondef('public.get_my_push_subscriptions()'::regprocedure)
    not like '%p256dh%'
  and pg_get_functiondef('public.get_my_push_subscriptions()'::regprocedure)
    not like '%ps.auth%',
  'safe projection definition does not return push cryptographic key material'
);

select * from finish();
rollback;
