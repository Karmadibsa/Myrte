begin;

drop function if exists public.create_spontaneous_session_idempotent(
  uuid, timestamptz, uuid, integer, integer
);

create or replace function public.create_spontaneous_session_idempotent(
  p_activity_type_id uuid,
  p_actual_started_at timestamptz,
  p_client_request_id uuid,
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null,
  p_feeling_score smallint default null
)
returns public.sessions
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_session public.sessions;
  v_existing_feeling smallint;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_client_request_id is null then
    raise exception 'client_request_id_required' using errcode='23502';
  end if;
  if p_actual_started_at is null then
    raise exception 'actual_started_at_required' using errcode='23502';
  end if;
  if p_actual_started_at>now()+interval '5 minutes' then
    raise exception 'actual_started_at_in_future' using errcode='23514';
  end if;
  if p_feeling_score is not null and p_feeling_score not between -5 and 5 then
    raise exception 'feeling_out_of_range' using errcode='23514';
  end if;
  if not exists(
    select 1
    from public.activity_types a
    where a.id=p_activity_type_id
      and a.hidden_at is null
      and (a.is_system or a.owner_user_id=v_user_id)
  ) then
    raise exception 'activity_type_not_available' using errcode='23503';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_user_id::text||':'||p_client_request_id::text,6)
  );

  select s.*
  into v_session
  from public.sessions s
  where s.user_id=v_user_id
    and s.client_request_id=p_client_request_id;

  if found then
    select sf.feeling_score
    into v_existing_feeling
    from public.session_feelings sf
    where sf.session_id=v_session.id;

    if v_session.origin<>'spontaneous'
       or v_session.activity_type_id is distinct from p_activity_type_id
       or v_session.actual_started_at is distinct from p_actual_started_at
       or v_session.actual_duration_minutes is distinct from p_actual_duration_minutes
       or v_session.actual_distance_meters is distinct from p_actual_distance_meters
       or v_existing_feeling is distinct from p_feeling_score then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;

    return v_session;
  end if;

  insert into public.sessions(
    user_id,
    activity_type_id,
    actual_activity_type_id,
    origin,
    current_planning_state,
    result_status,
    actual_started_at,
    actual_duration_minutes,
    actual_distance_meters,
    result_recorded_at,
    client_request_id
  )
  values(
    v_user_id,
    p_activity_type_id,
    p_activity_type_id,
    'spontaneous',
    'none',
    'completed_spontaneous',
    p_actual_started_at,
    p_actual_duration_minutes,
    p_actual_distance_meters,
    now(),
    p_client_request_id
  )
  returning * into v_session;

  if p_feeling_score is not null then
    insert into public.session_feelings(session_id,feeling_score)
    values(v_session.id,p_feeling_score);
  end if;

  return v_session;
end;
$$;

revoke all on function public.create_spontaneous_session_idempotent(
  uuid,timestamptz,uuid,integer,integer,smallint
) from public,anon,authenticated;
grant execute on function public.create_spontaneous_session_idempotent(
  uuid,timestamptz,uuid,integer,integer,smallint
) to authenticated;

-- The browser must use the idempotent contract above.
revoke all on function public.create_spontaneous_session(
  uuid,timestamptz,integer,integer
) from public,anon,authenticated;

commit;
