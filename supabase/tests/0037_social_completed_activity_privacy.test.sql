begin;
select plan(12);

insert into auth.users(id,email)
values
  ('45454545-1111-4111-8111-111111111111','feed-owner@myrte.test'),
  ('45454545-2222-4222-8222-222222222222','feed-viewer@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values
  (
    '45454545-1111-4111-8111-111111111111',
    'Feed Owner',
    'feed_owner',
    'Europe/Paris'
  ),
  (
    '45454545-2222-4222-8222-222222222222',
    'Feed Viewer',
    'feed_viewer',
    'Europe/Paris'
  );

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  '45454545-0000-4000-8000-000000000001',
  '45454545-1111-4111-8111-111111111111',
  '45454545-2222-4222-8222-222222222222',
  'accepted',
  now()
);

insert into public.sharing_presets(
  owner_user_id,audience,permission_key,allowed
) values
  ('45454545-1111-4111-8111-111111111111','friend','completed_activity',true),
  ('45454545-1111-4111-8111-111111111111','friend','activity_type',true),
  ('45454545-1111-4111-8111-111111111111','friend','result_status',false),
  ('45454545-1111-4111-8111-111111111111','friend','duration_distance',false),
  ('45454545-1111-4111-8111-111111111111','friend','moved_cancelled',false),
  ('45454545-1111-4111-8111-111111111111','friend','feeling',false),
  ('45454545-1111-4111-8111-111111111111','friend','reasons',false);

insert into public.sessions(
  id,user_id,activity_type_id,actual_activity_type_id,origin,
  planning_precision,planned_date,current_planning_state,
  result_status,actual_started_at,actual_duration_minutes,
  result_recorded_at
) values
  (
    '45454545-0000-4000-8000-000000000011',
    '45454545-1111-4111-8111-111111111111',
    (select id from public.activity_types where canonical_key='walking_hiking'),
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'planned','date',current_date,'scheduled',
    'completed_adapted',now()-interval '1 hour',35,now()-interval '30 minutes'
  ),
  (
    '45454545-0000-4000-8000-000000000012',
    '45454545-1111-4111-8111-111111111111',
    (select id from public.activity_types where canonical_key='walking_hiking'),
    null,
    'planned','date',current_date-1,'scheduled',
    'cancelled',null,null,now()-interval '2 hours'
  );

insert into public.session_planning_events(
  id,session_id,user_id,event_type,
  previous_precision,previous_date,new_precision,new_date
) values (
  '45454545-0000-4000-8000-000000000021',
  '45454545-0000-4000-8000-000000000011',
  '45454545-1111-4111-8111-111111111111',
  'rescheduled','date',current_date-1,'date',current_date
);

insert into public.session_result_reasons(
  session_id,reason_id,priority,free_text
) values (
  '45454545-0000-4000-8000-000000000011',
  (select id from public.reason_catalog where key='schedule_time'),
  'primary',
  'texte personnel qui ne doit jamais sortir'
);

insert into public.planning_event_reasons(
  planning_event_id,reason_id,priority,free_text
) values (
  '45454545-0000-4000-8000-000000000021',
  (select id from public.reason_catalog where key='weather_conditions'),
  'primary',
  'autre texte personnel'
);

insert into public.session_feelings(session_id,feeling_score)
values (
  '45454545-0000-4000-8000-000000000011',
  3
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='45454545-2222-4222-8222-222222222222';

select is(
  (select count(*)::int from public.get_social_recent_activity(20)),
  1,
  'cancelled session stays hidden without moved_cancelled permission'
);

select is(
  (select result_status from public.get_social_recent_activity(20)),
  null,
  'result status is hidden independently'
);

select is(
  (select duration_minutes from public.get_social_recent_activity(20)),
  null,
  'duration is hidden independently'
);

select is(
  (select feeling_score from public.get_social_recent_activity(20)),
  null,
  'feeling is hidden independently'
);

select is(
  (select was_moved from public.get_social_recent_activity(20)),
  false,
  'move history is hidden independently'
);

select is(
  cardinality(
    (select reason_labels from public.get_social_recent_activity(20))
  ),
  0,
  'reasons are hidden independently'
);

reset role;

update public.sharing_presets
set allowed=true
where owner_user_id='45454545-1111-4111-8111-111111111111'
  and audience='friend'
  and permission_key in (
    'result_status',
    'duration_distance',
    'moved_cancelled',
    'feeling',
    'reasons'
  );

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='45454545-2222-4222-8222-222222222222';

select is(
  (select count(*)::int from public.get_social_recent_activity(20)),
  2,
  'cancelled session becomes visible only after moved_cancelled permission'
);

select is(
  (select duration_minutes
   from public.get_social_recent_activity(20)
   where session_id='45454545-0000-4000-8000-000000000011'),
  35,
  'duration is visible when permitted'
);

select is(
  (select feeling_score
   from public.get_social_recent_activity(20)
   where session_id='45454545-0000-4000-8000-000000000011'),
  3::smallint,
  'feeling is visible when permitted'
);

select is(
  (select was_moved
   from public.get_social_recent_activity(20)
   where session_id='45454545-0000-4000-8000-000000000011'),
  true,
  'move history is visible when permitted'
);

select ok(
  (select reason_labels
   from public.get_social_recent_activity(20)
   where session_id='45454545-0000-4000-8000-000000000011')
  @> array['Le moment prévu ne convenait plus','Les conditions météo ont joué'],
  'structured result and planning reasons are visible when permitted'
);

select ok(
  coalesce((
    select string_agg(x::text,' ')
    from public.get_social_recent_activity(20) x
  ),'') not like '%texte personnel%'
  and coalesce((
    select string_agg(x::text,' ')
    from public.get_social_recent_activity(20) x
  ),'') not like '%autre texte personnel%',
  'social feed never exposes reason free text'
);

select * from finish();
rollback;
