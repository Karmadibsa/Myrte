begin;
select plan(6);

insert into auth.users(id,email)
values ('eeeeeeee-7777-4777-8777-777777777771','push-bounds@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='eeeeeeee-7777-4777-8777-777777777771';

select lives_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/valid-endpoint',
    'p256dh-valid-key',
    'auth-valid',
    'browser'
  )$$,
  'valid HTTPS push subscription remains accepted'
);

select throws_ok(
  $$select public.register_push_subscription(
    'http://push.example.test/device/insecure-endpoint',
    'p256dh-valid-key',
    'auth-valid',
    'browser'
  )$$,
  '23514',
  'invalid_push_subscription',
  'non-HTTPS endpoint is rejected'
);

select throws_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/has space',
    'p256dh-valid-key',
    'auth-valid',
    'browser'
  )$$,
  '23514',
  'invalid_push_subscription',
  'endpoint containing whitespace is rejected'
);

select throws_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/'||repeat('x',5000),
    'p256dh-valid-key',
    'auth-valid',
    'browser'
  )$$,
  '23514',
  'invalid_push_subscription',
  'oversized endpoint is rejected'
);

select throws_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/valid-second',
    repeat('k',513),
    'auth-valid',
    'browser'
  )$$,
  '23514',
  'invalid_push_subscription',
  'oversized p256dh key is rejected'
);

reset role;

select ok(
  not exists(
    select 1
    from public.push_subscriptions
    where user_id='eeeeeeee-7777-4777-8777-777777777771'::uuid
      and (
        endpoint not like 'https://%'
        or length(endpoint)>4096
        or length(p256dh)>512
        or length(auth)>512
      )
  ),
  'stored push subscriptions respect technical bounds'
);

select * from finish();
rollback;
