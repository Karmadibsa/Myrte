begin;
select plan(11);

insert into auth.users(id,email) values
('dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa','support-a@myrte.test'),
('eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb','support-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Support A','support_a'),
('eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Support B','support_b');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  'dddddddd-0000-4000-8000-000000000001',
  'dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'accepted',
  now()
);

insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
values (
  'dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  true
);

insert into public.notification_preferences(user_id,category,enabled)
values (
  'eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'support_request_received',
  true
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.create_support_request_idempotent(
    array['eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid],
    '39393939-0000-4000-8000-000000000001'::uuid
  )$$,
  'support request can be created'
);

reset role;

select is(
  (select count(*)::int
   from private.notification_jobs
   where category='support_request_received'
     and user_id='eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and status='pending'),
  1,
  'support request creates one pending notification job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

select lives_ok(
  $$select public.respond_support_request(
    (select id from public.support_requests
     where requester_user_id='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    'bravo'
  )$$,
  'recipient can respond once'
);

select lives_ok(
  $$select public.respond_support_request(
    (select id from public.support_requests
     where requester_user_id='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    'bravo'
  )$$,
  'same response replay is idempotent'
);

select throws_ok(
  $$select public.respond_support_request(
    (select id from public.support_requests
     where requester_user_id='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     order by created_at desc limit 1),
    'courage'
  )$$,
  '23514',
  'support_request_already_responded',
  'different second response cannot overwrite history'
);

reset role;

select is(
  (select response_reaction_key
   from public.support_request_recipients
   where recipient_user_id='eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
   order by responded_at desc limit 1),
  'bravo',
  'original response remains unchanged'
);

select is(
  (select count(*)::int
   from private.notification_jobs
   where category='support_request_received'
     and user_id='eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and status='pending'),
  0,
  'responding cancels obsolete pending Push work'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.create_support_request_idempotent(
    array['eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid],
    '39393939-0000-4000-8000-000000000002'::uuid
  )$$,
  'second support request can be created'
);

select lives_ok(
  $$select public.close_support_request(
    (select id from public.support_requests
     where requester_user_id='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
       and closed_at is null
     order by created_at desc limit 1)
  )$$,
  'requester can close an open request'
);

reset role;

select is(
  (select count(*)::int
   from private.notification_jobs j
   join public.support_requests sr on sr.id=j.support_request_id
   where sr.requester_user_id='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and sr.closed_at is not null
     and j.category='support_request_received'
     and j.status='pending'),
  0,
  'closing request cancels pending support Push work'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='eeeeeeee-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

select throws_ok(
  $$select public.respond_support_request(
    (select id from public.support_requests
     where requester_user_id='dddddddd-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
       and closed_at is not null
     order by created_at desc limit 1),
    'bravo'
  )$$,
  '23514',
  'support_request_closed',
  'closed request cannot be answered'
);

select * from finish();
rollback;
