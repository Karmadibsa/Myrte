begin;
select plan(21);

select ok(
  exists(
    select 1 from information_schema.columns
    where table_schema='private'
      and table_name='notification_jobs'
      and column_name in ('source_user_id','friendship_id','encouragement_id','support_request_id')
    group by table_schema,table_name
    having count(*)=4
  ),
  'notification jobs expose all social reference columns'
);

select ok(
  exists(
    select 1 from pg_constraint
    where conname='notification_jobs_social_shape'
  ),
  'social notification job shape is constrained'
);

insert into auth.users(id,email) values
('11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa','social-a@myrte.test'),
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','social-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone) values
('11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Social A','social_a','Europe/Paris'),
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Social B','social_b','Europe/Paris');

insert into public.notification_preferences(user_id,category,enabled) values
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','friendship_action',true),
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','encouragement_received',true),
('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','support_request_received',true);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.request_friendship_by_handle('social_b')$$,
  'friend request succeeds'
);

reset role;
select is(
  (select count(*)::int
   from private.notification_jobs
   where user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and category='friendship_action'),
  1,
  'friend request creates one actionable notification job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.request_friendship_by_handle('social_b')$$,
  'replaying the same pending friend request is accepted'
);

reset role;
select is(
  (select count(*)::int
   from private.notification_jobs
   where user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and category='friendship_action'),
  1,
  'friend request replay does not duplicate its notification job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

select lives_ok(
  $$select public.respond_friendship(
    (select friendship_id from public.get_circle_relationships()
     where other_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
    true
  )$$,
  'recipient can accept the friendship'
);

set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.send_encouragement_idempotent(
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','bravo',null,
    '21212121-0000-4000-8000-000000000001'::uuid
  )$$,
  'encouragement succeeds independently from Push delivery'
);

reset role;
select is(
  (select count(*)::int
   from private.notification_jobs
   where user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and category='encouragement_received'),
  1,
  'allowed encouragement creates one notification job'
);

reset role;

select lives_ok(
  $$insert into public.notification_person_preferences(
      user_id,source_user_id,category,enabled
    ) values (
      '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'encouragement_received',
      false
    )$$,
  'recipient can disable encouragement Push from this person'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.send_encouragement_idempotent(
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb','courage',null,
    '21212121-0000-4000-8000-000000000002'::uuid
  )$$,
  'encouragement itself still succeeds when Push from sender is disabled'
);

reset role;
select is(
  (select count(*)::int
   from public.encouragements
   where sender_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and recipient_user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  2,
  'both encouragements remain in the product inbox'
);

select is(
  (select count(*)::int
   from private.notification_jobs
   where user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and category='encouragement_received'),
  1,
  'person-level Push disable prevents a second encouragement job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.set_close_friend(
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true
  )$$,
  'requester can classify accepted friend as close'
);

-- Depuis 0149, l'accord de l'autre personne est nécessaire.
set local request.jwt.claim.sub='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
do $$ begin
  perform public.set_close_friend('11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
end $$;
set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select lives_ok(
  $$select public.create_support_request_idempotent(
    array['22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid],
    '21212121-0000-4000-8000-000000000003'::uuid
  )$$,
  'support request succeeds for an allowed close friend'
);

reset role;
select is(
  (select count(*)::int
   from private.notification_jobs
   where user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and category='support_request_received'),
  1,
  'support request creates one notification job'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

select lives_ok(
  $$select public.set_person_notification_preference(
      '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'support_request_received',
      false
    )$$,
  'recipient can disable future support requests from this person'
);

set local request.jwt.claim.sub='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select throws_ok(
  $$select public.create_support_request_idempotent(
    array['22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid],
    '21212121-0000-4000-8000-000000000004'::uuid
  )$$,
  '42501',
  'recipient_disabled_support_from_sender',
  'disabled person-level support permission blocks a new support request'
);

reset role;
set local role service_role;
set local request.jwt.claim.role='service_role';

select lives_ok(
  $$select * from public.claim_due_notification_jobs(50)$$,
  'worker can claim due social notification jobs'
);

reset role;

create temporary table _claimed_social_job as
select j.id, j.claim_token
from private.notification_jobs j
where j.category='encouragement_received'
  and j.user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  and j.source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  and j.status='processing'
limit 1;
grant select on _claimed_social_job to service_role;

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  (
    select public.notification_job_still_deliverable(j.id,j.claim_token)
    from _claimed_social_job j
  ),
  false,
  'person-level preference is rechecked after claim'
);

reset role;

select ok(
  exists(
    select 1 from private.notification_jobs j
    where j.category='encouragement_received'
      and j.user_id='22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
      and j.source_user_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      and j.status='cancelled'
      and j.last_error_code='person_preference_disabled_after_claim'
  ),
  'claimed social job is cancelled rather than delivered after preference change'
);

select * from finish();
rollback;
