begin;
select plan(9);

insert into auth.users(id,email) values
('aaaaaaaa-6666-4666-8666-666666666661','social-fresh-a@myrte.test'),
('aaaaaaaa-6666-4666-8666-666666666662','social-fresh-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-6666-4666-8666-666666666661','Fresh A','fresh_a'),
('aaaaaaaa-6666-4666-8666-666666666662','Fresh B','fresh_b');

insert into public.notification_preferences(user_id,category,enabled) values
('aaaaaaaa-6666-4666-8666-666666666662','friendship_action',true);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-6666-4666-8666-666666666661';

select lives_ok(
  $$select public.request_friendship_by_handle('fresh_b')$$,
  'friendship request creates normally'
);

reset role;

select is(
  (select count(*)::int
   from private.notification_jobs
   where user_id='aaaaaaaa-6666-4666-8666-666666666662'
     and category='friendship_action'
     and status='pending'),
  1,
  'pending friendship Push exists before response'
);

update private.notification_jobs
set status='processing',
    claimed_at=now(),
    claim_token='aaaaaaaa-6666-4666-8666-666666666663'::uuid
where user_id='aaaaaaaa-6666-4666-8666-666666666662'
  and category='friendship_action'
  and status='pending';

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-6666-4666-8666-666666666662';

select lives_ok(
  $$select public.respond_friendship(
    (select id
     from public.friendships
     where requester_user_id='aaaaaaaa-6666-4666-8666-666666666661'
       and addressee_user_id='aaaaaaaa-6666-4666-8666-666666666662'),
    true
  )$$,
  'recipient can accept friendship while Push is already claimed'
);

reset role;

set local role service_role;
set local request.jwt.claim.role='service_role';

select is(
  public.notification_job_still_deliverable(
    (select id
     from private.notification_jobs
     where user_id='aaaaaaaa-6666-4666-8666-666666666662'
       and category='friendship_action'
     order by created_at desc
     limit 1),
    'aaaaaaaa-6666-4666-8666-666666666663'::uuid
  ),
  false,
  'claimed friendship Push is suppressed after response'
);

reset role;

select is(
  (select status::text
   from private.notification_jobs
   where user_id='aaaaaaaa-6666-4666-8666-666666666662'
     and category='friendship_action'
   order by created_at desc
   limit 1),
  'cancelled',
  'suppressed friendship Push is cancelled'
);

select is(
  (select last_error_code
   from private.notification_jobs
   where user_id='aaaaaaaa-6666-4666-8666-666666666662'
     and category='friendship_action'
   order by created_at desc
   limit 1),
  'friendship_not_actionable',
  'friendship cancellation records an explicit reason'
);

update public.friendships
set status='removed',ended_at=now()
where requester_user_id='aaaaaaaa-6666-4666-8666-666666666661'
  and addressee_user_id='aaaaaaaa-6666-4666-8666-666666666662';

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-6666-4666-8666-666666666661';

select lives_ok(
  $$select public.request_friendship_by_handle('fresh_b')$$,
  'relationship can be requested again after removal'
);

reset role;

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-6666-4666-8666-666666666662';

select lives_ok(
  $$select public.respond_friendship(
    (select id
     from public.friendships
     where least(requester_user_id,addressee_user_id)=least(
       'aaaaaaaa-6666-4666-8666-666666666661'::uuid,
       'aaaaaaaa-6666-4666-8666-666666666662'::uuid
     )
       and greatest(requester_user_id,addressee_user_id)=greatest(
       'aaaaaaaa-6666-4666-8666-666666666661'::uuid,
       'aaaaaaaa-6666-4666-8666-666666666662'::uuid
     )
  ),true)$$,
  're-requested relationship remains actionable'
);

select is(
  (select status::text
   from public.friendships
   where least(requester_user_id,addressee_user_id)=least(
     'aaaaaaaa-6666-4666-8666-666666666661'::uuid,
     'aaaaaaaa-6666-4666-8666-666666666662'::uuid
   )
     and greatest(requester_user_id,addressee_user_id)=greatest(
       'aaaaaaaa-6666-4666-8666-666666666661'::uuid,
       'aaaaaaaa-6666-4666-8666-666666666662'::uuid
     )),
  'accepted',
  'relationship state remains coherent after second cycle'
);

select * from finish();
rollback;
