begin;
select plan(8);

select has_function(
  'public',
  'get_my_session_sharing_overrides',
  array['uuid'],
  'owner-only session sharing projection exists'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.get_my_session_sharing_overrides(uuid)',
    'EXECUTE'
  ),
  'authenticated role may execute session sharing projection'
);

select ok(
  not has_table_privilege(
    'authenticated',
    'public.session_sharing_overrides',
    'SELECT'
  ),
  'raw session sharing overrides remain unreadable'
);

insert into auth.users(id,email) values
('aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa','session-share-owner@myrte.test'),
('bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb','session-share-viewer@myrte.test'),
('cccccccc-3030-4030-8030-cccccccccccc','session-share-other@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa','Session Share Owner','session_share_owner'),
('bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb','Session Share Viewer','session_share_viewer'),
('cccccccc-3030-4030-8030-cccccccccccc','Session Share Other','session_share_other');

insert into public.sessions(
  id,user_id,activity_type_id,origin,planning_precision,planned_date,current_planning_state
)
select
  'aaaaaaaa-3030-4030-8030-000000000001',
  'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa',
  a.id,
  'planned',
  'date',
  current_date,
  'scheduled'
from public.activity_types a
where a.canonical_key='walking_hiking';

insert into public.sessions(
  id,user_id,activity_type_id,origin,planning_precision,planned_date,current_planning_state
)
select
  'cccccccc-3030-4030-8030-000000000001',
  'cccccccc-3030-4030-8030-cccccccccccc',
  a.id,
  'planned',
  'date',
  current_date,
  'scheduled'
from public.activity_types a
where a.canonical_key='walking_hiking';

insert into public.session_sharing_overrides(
  session_id,owner_user_id,viewer_user_id,permission_key,allowed
) values
(
  'aaaaaaaa-3030-4030-8030-000000000001',
  'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa',
  'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb',
  'activity_type',
  true
),
(
  'cccccccc-3030-4030-8030-000000000001',
  'cccccccc-3030-4030-8030-cccccccccccc',
  'aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa',
  'activity_type',
  true
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-3030-4030-8030-aaaaaaaaaaaa';

select is(
  (
    select count(*)::int
    from public.get_my_session_sharing_overrides(
      'aaaaaaaa-3030-4030-8030-000000000001'
    )
  ),
  1,
  'projection returns only overrides for the caller-owned session'
);

select is(
  (
    select viewer_user_id
    from public.get_my_session_sharing_overrides(
      'aaaaaaaa-3030-4030-8030-000000000001'
    )
  ),
  'bbbbbbbb-3030-4030-8030-bbbbbbbbbbbb'::uuid,
  'projection identifies the configured viewer'
);

select is(
  (
    select viewer_display_name
    from public.get_my_session_sharing_overrides(
      'aaaaaaaa-3030-4030-8030-000000000001'
    )
  ),
  'Session Share Viewer',
  'projection exposes a useful viewer display name'
);

select is(
  (
    select allowed
    from public.get_my_session_sharing_overrides(
      'aaaaaaaa-3030-4030-8030-000000000001'
    )
  ),
  true,
  'projection returns the explicit override value'
);

select throws_ok(
  $$select * from public.get_my_session_sharing_overrides(
    'cccccccc-3030-4030-8030-000000000001'::uuid
  )$$,
  'P0002',
  'session_not_found',
  'caller cannot inspect another user session overrides'
);

select * from finish();
rollback;
