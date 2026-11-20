begin;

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

  if p_actual_started_at>now()+interval '5 minutes' then
    raise exception 'actual_started_at_in_future' using errcode='23514';
  end if;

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

commit;
