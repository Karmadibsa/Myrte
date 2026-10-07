begin;
select plan(9);

select has_function(
  'public',
  'get_my_sent_support_requests',
  array['integer'],
  'owner-only sent support request projection exists'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.get_my_sent_support_requests(integer)',
    'EXECUTE'
  ),
  'authenticated role may execute sent support projection'
);

insert into auth.users(id,email) values
('aaaaaaaa-4040-4040-8040-aaaaaaaaaaaa','support-owner@myrte.test'),
('bbbbbbbb-4040-4040-8040-bbbbbbbbbbbb','support-recipient-a@myrte.test'),
('cccccccc-4040-4040-8040-cccccccccccc','support-recipient-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-4040-4040-8040-aaaaaaaaaaaa','Support Owner','support_owner'),
('bbbbbbbb-4040-4040-8040-bbbbbbbbbbbb','Support Recipient A','support_recipient_a'),
('cccccccc-4040-4040-8040-cccccccccccc','Support Recipient B','support_recipient_b');

insert into public.support_requests(id,requester_user_id,created_at) values
(
  'aaaaaaaa-4040-4040-8040-000000000001',
  'aaaaaaaa-4040-4040-8040-aaaaaaaaaaaa',
  now()-interval '5 minutes'
),
(
  'cccccccc-4040-4040-8040-000000000001',
  'cccccccc-4040-4040-8040-cccccccccccc',
  now()-interval '4 minutes'
);

insert into public.support_request_recipients(
  support_request_id,recipient_user_id,response_reaction_key,responded_at
) values
(
  'aaaaaaaa-4040-4040-8040-000000000001',
  'bbbbbbbb-4040-4040-8040-bbbbbbbbbbbb',
  'courage',
  now()-interval '2 minutes'
),
(
  'aaaaaaaa-4040-4040-8040-000000000001',
  'cccccccc-4040-4040-8040-cccccccccccc',
  null,
  null
),
(
  'cccccccc-4040-4040-8040-000000000001',
  'aaaaaaaa-4040-4040-8040-aaaaaaaaaaaa',
  null,
  null
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-4040-4040-8040-aaaaaaaaaaaa';

select is(
  (select count(*)::int from public.get_my_sent_support_requests(20)),
  1,
  'projection only returns requests created by caller'
);

select is(
  (select recipient_count::int from public.get_my_sent_support_requests(20)),
  2,
  'projection returns recipient count'
);

select is(
  (select responded_count::int from public.get_my_sent_support_requests(20)),
  1,
  'projection returns response count'
);

select is(
  (select closed_at from public.get_my_sent_support_requests(20)),
  null::timestamptz,
  'request is initially open'
);

select lives_ok(
  $$select public.close_support_request(
    'aaaaaaaa-4040-4040-8040-000000000001'::uuid
  )$$,
  'requester can close own support request'
);

select ok(
  (select closed_at is not null from public.get_my_sent_support_requests(20)),
  'closed request remains visible as historical state'
);

select throws_ok(
  $$select * from public.get_my_sent_support_requests(0)$$,
  '22023',
  'invalid_limit',
  'projection rejects invalid limits'
);

select * from finish();
rollback;
