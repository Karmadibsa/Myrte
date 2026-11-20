begin;
select plan(4);

select ok(
  not has_table_privilege('authenticated','public.friendships','SELECT'),
  'raw friendship rows are not browser-readable'
);

select has_function(
  'public',
  'get_circle_relationships',
  array[]::text[],
  'circle relationship projection remains available'
);

insert into auth.users(id,email) values
('11111111-cccc-4ccc-8ccc-111111111111','friend-projection-a@myrte.test'),
('22222222-dddd-4ddd-8ddd-222222222222','friend-projection-b@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('11111111-cccc-4ccc-8ccc-111111111111','Projection A','projection_a2'),
('22222222-dddd-4ddd-8ddd-222222222222','Projection B','projection_b2');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '33333333-eeee-4eee-8eee-333333333333',
  '11111111-cccc-4ccc-8ccc-111111111111',
  '22222222-dddd-4ddd-8ddd-222222222222',
  'accepted',
  now()
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='11111111-cccc-4ccc-8ccc-111111111111';

select is(
  (select count(*)::int
   from public.get_circle_relationships()
   where friendship_id='33333333-eeee-4eee-8eee-333333333333'),
  1,
  'relationship remains visible through the guarded circle projection'
);

select throws_ok(
  $$select * from public.friendships$$,
  '42501',
  null,
  'authenticated browser role cannot query raw friendship rows'
);

select * from finish();
rollback;
