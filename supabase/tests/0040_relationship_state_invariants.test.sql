begin;
select plan(8);

insert into auth.users(id,email) values
('ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa','friend-a@myrte.test'),
('ffffffff-bbbb-4bbb-8bbb-bbbbbbbbbbbb','friend-b@myrte.test');

select lives_ok(
  $$insert into public.friendships(
    requester_user_id,addressee_user_id,status
  ) values (
    'ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'ffffffff-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'pending'
  )$$,
  'pending friendship without response timestamps is coherent'
);

select throws_ok(
  $$insert into public.friendships(
    requester_user_id,addressee_user_id,status
  ) values (
    'ffffffff-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'accepted'
  )$$,
  '23505',
  null,
  'pair uniqueness still prevents duplicate relationship'
);

update public.friendships
set status='accepted',responded_at=now()
where requester_user_id='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  and addressee_user_id='ffffffff-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

select is(
  (select status::text from public.friendships
   where requester_user_id='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'accepted',
  'accepted relationship with response timestamp is coherent'
);

select throws_ok(
  $$update public.friendships
    set responded_at=null
    where requester_user_id='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  '23514',
  null,
  'accepted relationship cannot lose response timestamp'
);

select throws_ok(
  $$update public.friendships
    set status='pending',ended_at=now()
    where requester_user_id='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  '23514',
  null,
  'pending relationship cannot carry an end timestamp'
);

update public.friendships
set status='removed',ended_at=now()
where requester_user_id='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select is(
  (select status::text from public.friendships
   where requester_user_id='ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'removed',
  'removed relationship carries an end timestamp'
);

select throws_ok(
  $$insert into private.invite_tokens(
    creator_user_id,token_hash,expires_at
  ) values (
    'ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'bad-expiry',
    now()-interval '1 minute'
  )$$,
  '23514',
  null,
  'invite cannot expire before creation'
);

select lives_ok(
  $$insert into private.invite_tokens(
    creator_user_id,token_hash,expires_at
  ) values (
    'ffffffff-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'good-expiry',
    now()+interval '1 hour'
  )$$,
  'future invite expiry remains valid'
);

select * from finish();
rollback;
