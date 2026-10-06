begin;

create or replace function public.create_planned_session(
  p_activity_type_id uuid,
  p_planning_precision public.planning_precision,
  p_planned_date date default null,
  p_planned_time time default null,
  p_planned_week_start date default null,
  p_planned_duration_minutes integer default null,
  p_planned_distance_meters integer default null,
  p_intention_note text default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
  v_state public.planning_state;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not exists (select 1 from public.activity_types a where a.id=p_activity_type_id and a.hidden_at is null and (a.is_system or a.owner_user_id=v_user_id)) then
    raise exception 'activity_type_not_available' using errcode='23503';
  end if;

  v_state := case when p_planning_precision = 'week' then 'to_place'::public.planning_state else 'scheduled'::public.planning_state end;

  insert into public.sessions(
    user_id, activity_type_id, origin, planning_precision, planned_date, planned_time,
    planned_week_start, planned_duration_minutes, planned_distance_meters, intention_note,
    current_planning_state
  ) values (
    v_user_id, p_activity_type_id, 'planned', p_planning_precision, p_planned_date, p_planned_time,
    p_planned_week_start, p_planned_duration_minutes, p_planned_distance_meters, p_intention_note,
    v_state
  ) returning * into v_session;

  insert into public.session_planning_events(
    session_id, user_id, event_type, new_precision, new_date, new_time, new_week_start
  ) values (
    v_session.id, v_user_id, 'created', p_planning_precision, p_planned_date, p_planned_time, p_planned_week_start
  );

  if p_planning_precision = 'datetime' then
    insert into private.notification_jobs(user_id, category, session_id, due_at, idempotency_key)
    values (
      v_user_id,
      'session_reminder',
      v_session.id,
      (p_planned_date + p_planned_time) at time zone coalesce((select timezone from public.profiles where user_id=v_user_id),'Europe/Paris') - interval '30 minutes',
      'session-reminder:' || v_session.id::text
    );
  end if;

  return v_session;
end;
$$;

revoke all on function public.create_planned_session(uuid, public.planning_precision, date, time, date, integer, integer, text) from public;
grant execute on function public.create_planned_session(uuid, public.planning_precision, date, time, date, integer, integer, text) to authenticated;

create or replace function public.create_spontaneous_session(
  p_activity_type_id uuid,
  p_actual_started_at timestamptz default now(),
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if not exists (select 1 from public.activity_types a where a.id=p_activity_type_id and a.hidden_at is null and (a.is_system or a.owner_user_id=v_user_id)) then
    raise exception 'activity_type_not_available' using errcode='23503';
  end if;

  insert into public.sessions(
    user_id, activity_type_id, actual_activity_type_id, origin, current_planning_state,
    result_status, actual_started_at, actual_duration_minutes, actual_distance_meters, result_recorded_at
  ) values (
    v_user_id, p_activity_type_id, p_activity_type_id, 'spontaneous', 'none',
    'completed_spontaneous', p_actual_started_at, p_actual_duration_minutes, p_actual_distance_meters, now()
  ) returning * into v_session;

  return v_session;
end;
$$;

revoke all on function public.create_spontaneous_session(uuid, timestamptz, integer, integer) from public;
grant execute on function public.create_spontaneous_session(uuid, timestamptz, integer, integer) to authenticated;

create or replace function public.reschedule_session(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_new_precision public.planning_precision,
  p_new_date date default null,
  p_new_time time default null,
  p_new_week_start date default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_before public.sessions;
  v_after public.sessions;
  v_event_type public.planning_event_type;
  v_state public.planning_state;
begin
  select * into v_before from public.sessions
  where id=p_session_id and user_id=v_user_id and updated_at=p_expected_updated_at for update;

  if not found then raise exception 'conflict_or_not_found' using errcode='40001'; end if;
  if v_before.origin <> 'planned' or v_before.result_status is not null then
    raise exception 'session_not_reschedulable' using errcode='23514';
  end if;

  v_state := case when p_new_precision='week' then 'to_place'::public.planning_state else 'scheduled'::public.planning_state end;
  v_event_type := case
    when v_before.planning_precision='week' and p_new_precision<>'week' then 'scheduled_from_unscheduled'::public.planning_event_type
    when v_before.planning_precision<>'week' and p_new_precision='week' then 'moved_to_unscheduled'::public.planning_event_type
    else 'rescheduled'::public.planning_event_type
  end;

  update public.sessions set
    planning_precision=p_new_precision,
    planned_date=p_new_date,
    planned_time=p_new_time,
    planned_week_start=p_new_week_start,
    current_planning_state=v_state
  where id=p_session_id
  returning * into v_after;

  insert into public.session_planning_events(
    session_id,user_id,event_type,
    previous_precision,previous_date,previous_time,previous_week_start,
    new_precision,new_date,new_time,new_week_start
  ) values (
    v_after.id,v_user_id,v_event_type,
    v_before.planning_precision,v_before.planned_date,v_before.planned_time,v_before.planned_week_start,
    p_new_precision,p_new_date,p_new_time,p_new_week_start
  );

  update private.notification_jobs set status='cancelled', cancelled_at=now()
  where session_id=p_session_id and category='session_reminder' and status='pending';

  if p_new_precision='datetime' then
    insert into private.notification_jobs(user_id,category,session_id,due_at,idempotency_key)
    values (
      v_user_id,'session_reminder',p_session_id,
      (p_new_date + p_new_time) at time zone coalesce((select timezone from public.profiles where user_id=v_user_id),'Europe/Paris') - interval '30 minutes',
      'session-reminder:' || p_session_id::text || ':' || extract(epoch from now())::bigint::text
    );
  end if;

  return v_after;
end;
$$;

revoke all on function public.reschedule_session(uuid,timestamptz,public.planning_precision,date,time,date) from public;
grant execute on function public.reschedule_session(uuid,timestamptz,public.planning_precision,date,time,date) to authenticated;

create or replace function public.record_session_result(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_result_status public.session_result_status,
  p_actual_started_at timestamptz default null,
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null,
  p_actual_activity_type_id uuid default null,
  p_feeling_score smallint default null,
  p_primary_reason_id smallint default null,
  p_secondary_reason_ids smallint[] default '{}',
  p_reason_free_text text default null,
  p_changed_duration boolean default false,
  p_changed_distance boolean default false,
  p_changed_activity boolean default false,
  p_changed_timing boolean default false,
  p_changed_perceived_intensity boolean default false,
  p_changed_other boolean default false,
  p_adaptation_other_text text default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
  v_secondary smallint;
begin
  if coalesce(array_length(p_secondary_reason_ids,1),0) > 2 then
    raise exception 'too_many_secondary_reasons' using errcode='23514';
  end if;
  if p_result_status='completed_adapted' and not (
    p_changed_duration or p_changed_distance or p_changed_activity or p_changed_timing or p_changed_perceived_intensity or p_changed_other
  ) then
    raise exception 'adaptation_required' using errcode='23514';
  end if;
  if p_result_status='cancelled' and p_feeling_score is not null then
    raise exception 'feeling_not_allowed_for_cancelled' using errcode='23514';
  end if;
  if p_actual_activity_type_id is not null and not exists (
    select 1 from public.activity_types a where a.id=p_actual_activity_type_id and (a.is_system or a.owner_user_id=v_user_id)
  ) then
    raise exception 'actual_activity_type_not_available' using errcode='23503';
  end if;

  update public.sessions set
    result_status=p_result_status,
    actual_started_at=case when p_result_status='cancelled' then null else p_actual_started_at end,
    actual_duration_minutes=case when p_result_status='cancelled' then null else p_actual_duration_minutes end,
    actual_distance_meters=case when p_result_status='cancelled' then null else p_actual_distance_meters end,
    actual_activity_type_id=case when p_result_status='cancelled' then null else coalesce(p_actual_activity_type_id, activity_type_id) end,
    result_recorded_at=now()
  where id=p_session_id and user_id=v_user_id and updated_at=p_expected_updated_at and origin='planned' and result_status is null
  returning * into v_session;

  if not found then raise exception 'conflict_or_not_found' using errcode='40001'; end if;

  delete from public.session_result_reasons where session_id=p_session_id;
  if p_primary_reason_id is not null then
    insert into public.session_result_reasons(session_id,reason_id,priority,free_text)
    values(p_session_id,p_primary_reason_id,'primary',p_reason_free_text);
  end if;
  foreach v_secondary in array coalesce(p_secondary_reason_ids,'{}') loop
    insert into public.session_result_reasons(session_id,reason_id,priority)
    values(p_session_id,v_secondary,'secondary');
  end loop;

  if p_result_status='completed_adapted' then
    insert into public.session_adaptations(
      session_id,changed_duration,changed_distance,changed_activity,changed_timing,
      changed_perceived_intensity,changed_other,other_text
    ) values (
      p_session_id,p_changed_duration,p_changed_distance,p_changed_activity,p_changed_timing,
      p_changed_perceived_intensity,p_changed_other,p_adaptation_other_text
    );
  end if;

  if p_feeling_score is not null then
    insert into public.session_feelings(session_id,feeling_score) values(p_session_id,p_feeling_score);
  end if;

  update private.notification_jobs set status='cancelled', cancelled_at=now()
  where session_id=p_session_id and category='session_reminder' and status='pending';

  return v_session;
end;
$$;

revoke all on function public.record_session_result(uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,boolean,boolean,text) from public;
grant execute on function public.record_session_result(uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,boolean,boolean,text) to authenticated;

commit;
