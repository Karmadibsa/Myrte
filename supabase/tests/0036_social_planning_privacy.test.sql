begin;
select plan(7);

insert into auth.users(id,email)
values
  ('34343434-1111-4111-8111-111111111111','privacy-owner@myrte.test'),
  ('34343434-2222-4222-8222-222222222222','privacy-viewer@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values
  (
    '34343434-1111-4111-8111-111111111111',
    'Privacy Owner',
    'privacy_owner',
    'Europe/Paris'
  ),
  (
    '34343434-2222-4222-8222-222222222222',
    'Privacy Viewer',
    'privacy_viewer',
    'Europe/Paris'
  );

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '34343434-0000-4000-8000-000000000001',
  '34343434-1111-4111-8111-111111111111',
  '34343434-2222-4222-8222-222222222222',
  'accepted',
  now()
);

insert into public.sharing_presets(
  owner_user_id,audience,permission_key,allowed
) values
  (
    '34343434-1111-4111-8111-111111111111',
    'friend',
    'planned_activity',
    true
  ),
  (
    '34343434-1111-4111-8111-111111111111',
    'friend',
    'planned_day',
    false
  ),
  (
    '34343434-1111-4111-8111-111111111111',
    'friend',
    'planned_exact_time',
    false
  );

insert into public.sessions(
  id,user_id,activity_type_id,origin,planning_precision,
  planned_date,planned_time,current_planning_state,created_at
) values
  (
    '34343434-0000-4000-8000-000000000011',
    '34343434-1111-4111-8111-111111111111',
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'planned','datetime',
    current_date+1,'09:00','scheduled',
    now()-interval '2 days'
  ),
  (
    '34343434-0000-4000-8000-000000000012',
    '34343434-1111-4111-8111-111111111111',
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'planned','datetime',
    current_date+20,'18:00','scheduled',
    now()-interval '1 day'
  );

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='34343434-2222-4222-8222-222222222222';

select is(
  (select count(*)::int from public.get_social_planned_sessions(20)),
  2,
  'viewer can see that two planned activities exist'
);

select ok(
  not exists(
    select 1
    from public.get_social_planned_sessions(20)
    where planned_date is not null
  ),
  'planned date is hidden without planned_day permission'
);

select ok(
  not exists(
    select 1
    from public.get_social_planned_sessions(20)
    where planned_week_start is not null
  ),
  'planned week is hidden without planned_day permission'
);

select ok(
  not exists(
    select 1
    from public.get_social_planned_sessions(20)
    where planned_time is not null
  ),
  'planned time is hidden without exact-time permission'
);

select is(
  (
    select session_id
    from public.get_social_planned_sessions(20)
    limit 1
  ),
  '34343434-0000-4000-8000-000000000012'::uuid,
  'result ordering follows neutral creation order, not hidden planned date'
);

select is(
  public.resolve_social_permission(
    '34343434-1111-4111-8111-111111111111',
    '34343434-2222-4222-8222-222222222222',
    null,
    'planned_activity'
  ),
  true,
  'planned activity permission remains enabled'
);

select is(
  public.resolve_social_permission(
    '34343434-1111-4111-8111-111111111111',
    '34343434-2222-4222-8222-222222222222',
    null,
    'planned_day'
  ),
  false,
  'planned day permission remains disabled'
);

select * from finish();
rollback;
