begin;

-- Sprint 3 hardening: session mutations are RPC-owned so a modified client cannot
-- bypass planning history, optimistic concurrency or reminder rescheduling.
revoke insert, update, delete on public.sessions from authenticated;

alter table public.sessions
  add column client_request_id uuid;

create unique index sessions_user_client_request_unique
  on public.sessions(user_id, client_request_id)
  where client_request_id is not null;

alter table public.sessions
  add constraint sessions_week_start_monday
  check (planned_week_start is null or extract(isodow from planned_week_start) = 1);

-- The bootstrap API is not deployed yet: replace the initial planning RPC with an
-- idempotent signature rather than keeping two ambiguous overloads.
drop function public.create_planned_session(
  uuid, public.planning_precision, date, time, date, integer, integer, text
);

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
    if found then return v_session; end if;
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

create or replace function public.get_week_sessions(p_week_start date)
returns setof public.sessions
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_timezone text;
  v_start_at timestamptz;
  v_end_at timestamptz;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start_must_be_monday' using errcode = '23514';
  end if;

  select coalesce(timezone, 'Europe/Paris') into v_timezone
  from public.profiles where user_id = v_user_id;
  v_timezone := coalesce(v_timezone, 'Europe/Paris');
  v_start_at := p_week_start::timestamp at time zone v_timezone;
  v_end_at := (p_week_start + 7)::timestamp at time zone v_timezone;

  return query
  select s.*
  from public.sessions s
  where s.user_id = v_user_id
    and (
      (s.origin = 'planned' and s.planned_date >= p_week_start and s.planned_date < p_week_start + 7)
      or (s.origin = 'planned' and s.planning_precision = 'week' and s.planned_week_start = p_week_start)
      or (s.origin = 'spontaneous' and s.actual_started_at >= v_start_at
          and s.actual_started_at < v_end_at)
    )
  order by
    coalesce(s.planned_date, s.planned_week_start, (s.actual_started_at at time zone v_timezone)::date),
    s.planned_time nulls last,
    s.created_at;
end;
$$;
revoke all on function public.get_week_sessions(date) from public;
grant execute on function public.get_week_sessions(date) to authenticated;

create or replace function public.update_planned_session(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_activity_type_id uuid,
  p_planning_precision public.planning_precision,
  p_planned_date date default null,
  p_planned_time time default null,
  p_planned_week_start date default null,
  p_planned_duration_minutes integer default null,
  p_planned_distance_meters integer default null,
  p_intention_note text default null,
  p_primary_reason_id smallint default null,
  p_secondary_reason_ids smallint[] default '{}',
  p_reason_free_text text default null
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
  v_state public.planning_state;
  v_event_type public.planning_event_type;
  v_event_id uuid;
  v_secondary smallint;
  v_planning_changed boolean;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  if coalesce(array_length(p_secondary_reason_ids, 1), 0) > 2 then
    raise exception 'too_many_secondary_reasons' using errcode = '23514';
  end if;
  if coalesce(array_length(p_secondary_reason_ids, 1), 0) <>
     (select count(distinct x) from unnest(coalesce(p_secondary_reason_ids, '{}'::smallint[])) x) then
    raise exception 'duplicate_secondary_reason' using errcode = '23514';
  end if;
  if p_primary_reason_id is not null and p_primary_reason_id = any(coalesce(p_secondary_reason_ids, '{}'::smallint[])) then
    raise exception 'reason_cannot_be_primary_and_secondary' using errcode = '23514';
  end if;
  if p_primary_reason_id is null and nullif(trim(p_reason_free_text), '') is not null then
    raise exception 'reason_free_text_requires_primary' using errcode = '23514';
  end if;

  if p_primary_reason_id is not null and not exists (
    select 1 from public.reason_catalog where id = p_primary_reason_id and active
  ) then
    raise exception 'reason_not_available' using errcode = '23503';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_secondary_reason_ids, '{}'::smallint[])) x
    where not exists(select 1 from public.reason_catalog r where r.id = x and r.active)
  ) then
    raise exception 'reason_not_available' using errcode = '23503';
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

  select * into v_before
  from public.sessions
  where id = p_session_id
    and user_id = v_user_id
    and updated_at = p_expected_updated_at
  for update;

  if not found then raise exception 'conflict_or_not_found' using errcode = '40001'; end if;
  if v_before.origin <> 'planned' or v_before.result_status is not null then
    raise exception 'session_not_editable' using errcode = '23514';
  end if;

  v_planning_changed :=
    v_before.planning_precision is distinct from p_planning_precision
    or v_before.planned_date is distinct from p_planned_date
    or v_before.planned_time is distinct from p_planned_time
    or v_before.planned_week_start is distinct from p_planned_week_start;

  if not v_planning_changed and (
    p_primary_reason_id is not null
    or coalesce(array_length(p_secondary_reason_ids, 1), 0) > 0
    or nullif(trim(p_reason_free_text), '') is not null
  ) then
    raise exception 'planning_reason_requires_move' using errcode = '23514';
  end if;

  v_state := case
    when p_planning_precision = 'week' then 'to_place'::public.planning_state
    else 'scheduled'::public.planning_state
  end;

  update public.sessions set
    activity_type_id = p_activity_type_id,
    planning_precision = p_planning_precision,
    planned_date = p_planned_date,
    planned_time = p_planned_time,
    planned_week_start = p_planned_week_start,
    planned_duration_minutes = p_planned_duration_minutes,
    planned_distance_meters = p_planned_distance_meters,
    intention_note = nullif(trim(p_intention_note), ''),
    current_planning_state = v_state
  where id = p_session_id
  returning * into v_after;

  if v_planning_changed then
    v_event_type := case
      when v_before.planning_precision = 'week' and p_planning_precision <> 'week'
        then 'scheduled_from_unscheduled'::public.planning_event_type
      when v_before.planning_precision <> 'week' and p_planning_precision = 'week'
        then 'moved_to_unscheduled'::public.planning_event_type
      else 'rescheduled'::public.planning_event_type
    end;

    insert into public.session_planning_events(
      session_id, user_id, event_type,
      previous_precision, previous_date, previous_time, previous_week_start,
      new_precision, new_date, new_time, new_week_start
    ) values (
      p_session_id, v_user_id, v_event_type,
      v_before.planning_precision, v_before.planned_date, v_before.planned_time, v_before.planned_week_start,
      p_planning_precision, p_planned_date, p_planned_time, p_planned_week_start
    ) returning id into v_event_id;

    if p_primary_reason_id is not null then
      insert into public.planning_event_reasons(planning_event_id, reason_id, priority, free_text)
      values(v_event_id, p_primary_reason_id, 'primary', nullif(trim(p_reason_free_text), ''));
    end if;

    foreach v_secondary in array coalesce(p_secondary_reason_ids, '{}'::smallint[]) loop
      insert into public.planning_event_reasons(planning_event_id, reason_id, priority)
      values(v_event_id, v_secondary, 'secondary');
    end loop;

    update private.notification_jobs
    set status = 'cancelled', cancelled_at = now()
    where session_id = p_session_id
      and category = 'session_reminder'
      and status = 'pending';

    if p_planning_precision = 'datetime' then
      insert into private.notification_jobs(user_id, category, session_id, due_at, idempotency_key)
      values (
        v_user_id,
        'session_reminder',
        p_session_id,
        (p_planned_date + p_planned_time) at time zone coalesce(
          (select timezone from public.profiles where user_id = v_user_id),
          'Europe/Paris'
        ) - interval '30 minutes',
        'session-reminder:' || p_session_id::text || ':' || extract(epoch from now())::bigint::text
      );
    end if;
  end if;

  return v_after;
end;
$$;
revoke all on function public.update_planned_session(uuid, timestamptz, uuid, public.planning_precision, date, time, date, integer, integer, text, smallint, smallint[], text) from public;
grant execute on function public.update_planned_session(uuid, timestamptz, uuid, public.planning_precision, date, time, date, integer, integer, text, smallint, smallint[], text) to authenticated;

create or replace function public.delete_planned_session(
  p_session_id uuid,
  p_expected_updated_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  select * into v_session
  from public.sessions
  where id = p_session_id
    and user_id = v_user_id
    and updated_at = p_expected_updated_at
  for update;

  if not found then raise exception 'conflict_or_not_found' using errcode = '40001'; end if;
  if v_session.origin <> 'planned' or v_session.result_status is not null then
    raise exception 'session_not_deletable' using errcode = '23514';
  end if;

  if exists (
    select 1
    from public.trend_evidence te
    where te.session_id = p_session_id
       or te.planning_event_id in (
         select e.id from public.session_planning_events e where e.session_id = p_session_id
       )
  ) then
    raise exception 'session_used_by_trend' using errcode = '23514';
  end if;

  delete from public.sessions where id = p_session_id;
  return p_session_id;
end;
$$;
revoke all on function public.delete_planned_session(uuid, timestamptz) from public;
grant execute on function public.delete_planned_session(uuid, timestamptz) to authenticated;

commit;
