begin;
select plan(7);

select has_function(
  'public',
  'get_social_planned_sessions',
  array['integer'],
  'social planned-session projection exists'
);

insert into auth.users(id,email) values
('aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa','planned-share-owner@myrte.test'),
('bbbbbbbb-5050-4050-8050-bbbbbbbbbbbb','planned-share-viewer@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa','Planned Share Owner','planned_share_owner'),
('bbbbbbbb-5050-4050-8050-bbbbbbbbbbbb','Planned Share Viewer','planned_share_viewer');

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  'cccccccc-5050-4050-8050-cccccccccccc',
  'aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa',
  'bbbbbbbb-5050-4050-8050-bbbbbbbbbbbb',
  'accepted',
  now()
);

insert into public.sessions(
  id,user_id,activity_type_id,origin,planning_precision,
  planned_week_start,current_planning_state
)
select
  'dddddddd-5050-4050-8050-dddddddddddd',
  'aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa',
  a.id,
  'planned',
  'week',
  date '2026-10-05',
  'to_place'
from public.activity_types a
where a.canonical_key='walking_hiking';

insert into public.sharing_presets(
  owner_user_id,audience,permission_key,allowed
) values
(
  'aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa',
  'friend',
  'planned_activity',
  true
),
(
  'aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa',
  'friend',
  'activity_type',
  true
),
(
  'aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa',
  'friend',
  'planned_day',
  false
)
on conflict(owner_user_id,audience,permission_key)
do update set allowed=excluded.allowed;

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-5050-4050-8050-bbbbbbbbbbbb';

select is(
  (
    select count(*)::int
    from public.get_social_planned_sessions(20)
    where session_id='dddddddd-5050-4050-8050-dddddddddddd'
  ),
  1,
  'planned activity remains visible when planned_activity is allowed'
);

select is(
  (
    select activity_label
    from public.get_social_planned_sessions(20)
    where session_id='dddddddd-5050-4050-8050-dddddddddddd'
  ),
  'Marche / randonnée',
  'activity label remains independently controlled'
);

select is(
  (
    select planned_week_start
    from public.get_social_planned_sessions(20)
    where session_id='dddddddd-5050-4050-8050-dddddddddddd'
  ),
  null::date,
  'week bucket is hidden when planned_day is denied'
);

reset role;

update public.sharing_presets
set allowed=true
where owner_user_id='aaaaaaaa-5050-4050-8050-aaaaaaaaaaaa'
  and audience='friend'
  and permission_key='planned_day';

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='bbbbbbbb-5050-4050-8050-bbbbbbbbbbbb';

select is(
  (
    select planned_week_start
    from public.get_social_planned_sessions(20)
    where session_id='dddddddd-5050-4050-8050-dddddddddddd'
  ),
  date '2026-10-05',
  'week bucket is visible once planned_day is allowed'
);

select is(
  (
    select planned_date
    from public.get_social_planned_sessions(20)
    where session_id='dddddddd-5050-4050-8050-dddddddddddd'
  ),
  null::date,
  'week precision does not invent an exact planned date'
);

select ok(
  position(
    '''planned_day''' in
    pg_get_functiondef('public.get_social_planned_sessions(integer)'::regprocedure)
  ) > 0,
  'final projection definition contains the planned_day permission'
);

select * from finish();
rollback;
