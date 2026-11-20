begin;
select plan(11);

insert into auth.users(id,email) values
('44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa','social-idem-a@myrte.test'),
('55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb','social-idem-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Idem A','idem_a'),
('55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Idem B','idem_b');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '66666666-cccc-4ccc-8ccc-cccccccccccc',
  '44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'accepted',
  now()
);

insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
values (
  '44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  true
);

insert into public.notification_preferences(user_id,category,enabled) values
('55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb','encouragement_received',true),
('55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb','support_request_received',true);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.send_encouragement_idempotent(
    '55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'bravo',
    null,
    '77777777-dddd-4ddd-8ddd-dddddddddddd'::uuid
  )$$,
  'initial encouragement succeeds'
);

select lives_ok(
  $$select public.send_encouragement_idempotent(
    '55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'bravo',
    null,
    '77777777-dddd-4ddd-8ddd-dddddddddddd'::uuid
  )$$,
  'identical encouragement replay succeeds'
);

select is(
  (select count(*)::int
   from public.encouragements
   where sender_user_id=auth.uid()
     and client_request_id='77777777-dddd-4ddd-8ddd-dddddddddddd'::uuid),
  1,
  'encouragement replay creates one row'
);

select throws_ok(
  $$select public.send_encouragement_idempotent(
    '55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'courage',
    null,
    '77777777-dddd-4ddd-8ddd-dddddddddddd'::uuid
  )$$,
  '23514',
  'client_request_id_reused_with_different_payload',
  'encouragement request id cannot identify a different payload'
);

reset role;

select is(
  (select count(*)::int
   from private.notification_jobs
   where encouragement_id=(
     select id
     from public.encouragements
     where sender_user_id='44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
       and client_request_id='77777777-dddd-4ddd-8ddd-dddddddddddd'::uuid
   )),
  1,
  'encouragement replay creates one notification job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.create_support_request_idempotent(
    array['55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid],
    '88888888-eeee-4eee-8eee-eeeeeeeeeeee'::uuid
  )$$,
  'initial support request succeeds'
);

select lives_ok(
  $$select public.create_support_request_idempotent(
    array['55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid],
    '88888888-eeee-4eee-8eee-eeeeeeeeeeee'::uuid
  )$$,
  'identical support request replay succeeds'
);

select is(
  (select count(*)::int
   from public.support_requests
   where requester_user_id=auth.uid()
     and client_request_id='88888888-eeee-4eee-8eee-eeeeeeeeeeee'::uuid),
  1,
  'support replay creates one request'
);

select is(
  (select count(*)::int
   from public.support_request_recipients rr
   join public.support_requests sr on sr.id=rr.support_request_id
   where sr.requester_user_id=auth.uid()
     and sr.client_request_id='88888888-eeee-4eee-8eee-eeeeeeeeeeee'::uuid),
  1,
  'support replay creates one recipient row'
);

reset role;

select is(
  (select count(*)::int
   from private.notification_jobs j
   join public.support_requests sr on sr.id=j.support_request_id
   where sr.requester_user_id='44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and sr.client_request_id='88888888-eeee-4eee-8eee-eeeeeeeeeeee'::uuid),
  1,
  'support replay creates one notification job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='44444444-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.create_support_request_idempotent(
    array[
      '55555555-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
      '99999999-ffff-4fff-8fff-ffffffffffff'::uuid
    ],
    '88888888-eeee-4eee-8eee-eeeeeeeeeeee'::uuid
  )$$,
  '23514',
  'client_request_id_reused_with_different_payload',
  'support request id cannot identify a different recipient set'
);

select * from finish();
rollback;
