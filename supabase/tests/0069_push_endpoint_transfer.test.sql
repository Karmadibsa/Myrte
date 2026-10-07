begin;
select plan(7);

insert into auth.users(id,email) values
('aaaaaaaa-9999-4999-8999-999999999991','push-owner-a@myrte.test'),
('aaaaaaaa-9999-4999-8999-999999999992','push-owner-b@myrte.test');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-9999-4999-8999-999999999991';

select lives_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/shared-endpoint',
    'p256dh-key-owner-a',
    'auth-a',
    'test'
  )$$,
  'first account can register endpoint'
);

set local request.jwt.claim.sub='aaaaaaaa-9999-4999-8999-999999999992';

select throws_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/shared-endpoint',
    'p256dh-key-owner-b',
    'auth-b',
    'test'
  )$$,
  '42501',
  'push_endpoint_owned_by_another_user',
  'active endpoint cannot be taken by another account'
);

set local request.jwt.claim.sub='aaaaaaaa-9999-4999-8999-999999999991';

select is(
  public.revoke_push_subscription(
    'https://push.example.test/device/shared-endpoint'
  ),
  true,
  'first account can revoke its device endpoint'
);

set local request.jwt.claim.sub='aaaaaaaa-9999-4999-8999-999999999992';

select lives_ok(
  $$select public.register_push_subscription(
    'https://push.example.test/device/shared-endpoint',
    'p256dh-key-owner-b',
    'auth-b',
    'shared browser'
  )$$,
  'second account can claim endpoint only after revocation'
);

reset role;

select is(
  (select user_id
   from public.push_subscriptions
   where endpoint='https://push.example.test/device/shared-endpoint'),
  'aaaaaaaa-9999-4999-8999-999999999992'::uuid,
  'revoked endpoint ownership moves to second account'
);

select ok(
  (select revoked_at is null
   from public.push_subscriptions
   where endpoint='https://push.example.test/device/shared-endpoint'),
  'claimed endpoint becomes active again'
);

select is(
  (select p256dh
   from public.push_subscriptions
   where endpoint='https://push.example.test/device/shared-endpoint'),
  'p256dh-key-owner-b',
  'claimed endpoint refreshes its cryptographic key material'
);

select * from finish();
rollback;
