begin;
select plan(6);

insert into auth.users(id,email) values
('abababab-1111-4111-8111-111111111111','adapted-share-owner@myrte.test'),
('abababab-2222-4222-8222-222222222222','adapted-share-viewer@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone) values
('abababab-1111-4111-8111-111111111111','Adapted Owner','adapted_owner','Europe/Paris'),
('abababab-2222-4222-8222-222222222222','Adapted Viewer','adapted_viewer','Europe/Paris');

insert into public.friendships(
  requester_user_id,addressee_user_id,status,responded_at
) values (
  'abababab-1111-4111-8111-111111111111',
  'abababab-2222-4222-8222-222222222222',
  'accepted',
  now()
);

insert into public.sharing_presets(
  owner_user_id,audience,permission_key,allowed
) values
('abababab-1111-4111-8111-111111111111','friend','completed_activity',true),
('abababab-1111-4111-8111-111111111111','friend','activity_type',false);

insert into public.sessions(
  id,user_id,activity_type_id,actual_activity_type_id,origin,
  planning_precision,planned_date,current_planning_state,
  result_status,actual_duration_minutes,result_recorded_at
) values (
  'abababab-0000-4000-8000-000000000001',
  'abababab-1111-4111-8111-111111111111',
  (select id from public.activity_types where canonical_key='walking_hiking'),
  (select id from public.activity_types where canonical_key='cycling'),
  'planned',
  'date',
  current_date,
  'scheduled',
  'completed_adapted',
  45,
  now()
);

insert into public.session_adaptations(
  session_id,changed_activity
) values (
  'abababab-0000-4000-8000-000000000001',
  true
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='abababab-2222-4222-8222-222222222222';

select is(
  (select count(*)::int
   from public.get_social_recent_activity(20)
   where session_id='abababab-0000-4000-8000-000000000001'),
  1,
  'completed activity is visible when completed_activity permission is enabled'
);

select is(
  (select activity_label
   from public.get_social_recent_activity(20)
   where session_id='abababab-0000-4000-8000-000000000001'),
  null::text,
  'activity label stays hidden when activity_type permission is disabled'
);

select ok(
  coalesce((
    select string_agg(x::text,' ')
    from public.get_social_recent_activity(20) x
    where x.session_id='abababab-0000-4000-8000-000000000001'
  ),'') not like '%Marche%'
  and coalesce((
    select string_agg(x::text,' ')
    from public.get_social_recent_activity(20) x
    where x.session_id='abababab-0000-4000-8000-000000000001'
  ),'') not like '%Vélo%',
  'neither planned nor actual activity label leaks through other projected fields'
);

reset role;

update public.sharing_presets
set allowed=true
where owner_user_id='abababab-1111-4111-8111-111111111111'
  and audience='friend'
  and permission_key='activity_type';

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='abababab-2222-4222-8222-222222222222';

select is(
  (select activity_label
   from public.get_social_recent_activity(20)
   where session_id='abababab-0000-4000-8000-000000000001'),
  'Vélo',
  'activity permission reveals the actual activity for an adapted session'
);

select isnt(
  (select activity_label
   from public.get_social_recent_activity(20)
   where session_id='abababab-0000-4000-8000-000000000001'),
  'Marche / randonnée',
  'social projection does not mislabel adapted activity as the planned activity'
);

select ok(
  public.resolve_social_permission(
    'abababab-1111-4111-8111-111111111111',
    auth.uid(),
    'abababab-0000-4000-8000-000000000001',
    'activity_type'
  ),
  'central permission resolver reports activity type as allowed after preset change'
);

select * from finish();
rollback;
