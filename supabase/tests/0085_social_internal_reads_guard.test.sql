begin;
select plan(6);

select ok(
  not has_table_privilege('authenticated','public.close_friend_flags','SELECT'),
  'raw close-friend flags are not browser-readable'
);

select ok(
  not has_table_privilege('authenticated','public.user_blocks','SELECT'),
  'raw block rows are not browser-readable'
);

select ok(
  not has_table_privilege('authenticated','public.session_sharing_overrides','SELECT'),
  'raw session sharing overrides are not browser-readable'
);

select has_function(
  'public',
  'get_circle_relationships',
  array[]::text[],
  'relationship projection remains available'
);

select has_function(
  'public',
  'get_effective_sharing_for_person',
  array['uuid'],
  'effective person sharing projection remains available'
);

select has_function(
  'public',
  'resolve_social_permission',
  array['uuid','uuid','uuid','public.sharing_permission_key'],
  'server-side social permission resolver remains available'
);

select * from finish();
rollback;
