begin;

create or replace function public.create_planned_session(
  p_activity_type_id uuid,
  p_planning_precision public.planning_precision,
  p_planned_date date default null,
  p_planned_time time default null,
  p_planned_week_start date default null,
  p_planned_duration_minutes integer default null,
  p_planned_distance_meters integer default null,
  p_intention_note text default null,
  p_client_request_id uuid default null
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

  if p_client_request_id is not null then
    select * into v_session
    from public.sessions
    where user_id = v_user_id and client_request_id = p_client_request_id;

    if found then
      if v_session.activity_type_id is distinct from p_activity_type_id
         or v_session.planning_precision is distinct from p_planning_precision
         or v_session.planned_date is distinct from p_planned_date
         or v_session.planned_time is distinct from p_planned_time
         or v_session.planned_week_start is distinct from p_planned_week_start
         or v_session.planned_duration_minutes is distinct from p_planned_duration_minutes
         or v_session.planned_distance_meters is distinct from p_planned_distance_meters
         or v_session.intention_note is distinct from nullif(trim(p_intention_note),'') then
        raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
      end if;
      return v_session;
    end if;
  end if;

  if not exists (
    select 1 from public.activity_types a
    where a.id = p_activity_type_id
      and a.hidden_at is null
      and (a.is_system or a.owner_user_id = v_user_id)
  ) then
    raise exception 'activity_type_not_available' using errcode = '23503';
  end if;

  if p_planning_precision = 'week'
     and (p_planned_week_start is null or extract(isodow from p_planned_week_start) <> 1) then
    raise exception 'week_start_must_be_monday' using errcode = '23514';
  end if;

  v_state := case
    when p_planning_precision = 'week' then 'to_place'::public.planning_state
    else 'scheduled'::public.planning_state
  end;

  begin
    insert into public.sessions(
      user_id, activity_type_id, origin, planning_precision, planned_date, planned_time,
      planned_week_start, planned_duration_minutes, planned_distance_meters, intention_note,
      current_planning_state, client_request_id
    ) values (
      v_user_id, p_activity_type_id, 'planned', p_planning_precision, p_planned_date, p_planned_time,
      p_planned_week_start, p_planned_duration_minutes, p_planned_distance_meters,
      nullif(trim(p_intention_note), ''), v_state, p_client_request_id
    ) returning * into v_session;
  exception when unique_violation then
    if p_client_request_id is null then raise; end if;
    select * into v_session
    from public.sessions
    where user_id = v_user_id and client_request_id = p_client_request_id;

    if not found then raise; end if;

    if v_session.activity_type_id is distinct from p_activity_type_id
       or v_session.planning_precision is distinct from p_planning_precision
       or v_session.planned_date is distinct from p_planned_date
       or v_session.planned_time is distinct from p_planned_time
       or v_session.planned_week_start is distinct from p_planned_week_start
       or v_session.planned_duration_minutes is distinct from p_planned_duration_minutes
       or v_session.planned_distance_meters is distinct from p_planned_distance_meters
       or v_session.intention_note is distinct from nullif(trim(p_intention_note),'') then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;

    return v_session;
  end;

  insert into public.session_planning_events(
    session_id, user_id, event_type, new_precision, new_date, new_time, new_week_start
  ) values (
    v_session.id, v_user_id, 'created', p_planning_precision,
    p_planned_date, p_planned_time, p_planned_week_start
  );

  if p_planning_precision = 'datetime' then
    insert into private.notification_jobs(user_id, category, session_id, due_at, idempotency_key)
    values (
      v_user_id,
      'session_reminder',
      v_session.id,
      (p_planned_date + p_planned_time) at time zone coalesce(
        (select timezone from public.profiles where user_id = v_user_id),
        'Europe/Paris'
      ) - interval '30 minutes',
      'session-reminder:' || v_session.id::text
    );
  end if;

  return v_session;
end;
$$;
revoke all on function public.create_planned_session(uuid, public.planning_precision, date, time, date, integer, integer, text, uuid) from public;
grant execute on function public.create_planned_session(uuid, public.planning_precision, date, time, date, integer, integer, text, uuid) to authenticated;

commit;
