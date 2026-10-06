begin;

create or replace function public.get_my_session_history(
  p_limit integer default 50
)
returns table(
  session_id uuid,
  activity_label text,
  origin public.session_origin,
  result_status public.session_result_status,
  display_date date,
  duration_minutes integer,
  distance_meters integer,
  feeling_score smallint,
  was_moved boolean,
  reason_labels text[],
  result_recorded_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_timezone text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_limit<1 or p_limit>100 then
    raise exception 'invalid_limit' using errcode='23514';
  end if;

  select coalesce(p.timezone,'Europe/Paris')
  into v_timezone
  from public.profiles p
  where p.user_id=v_user_id;

  v_timezone:=coalesce(v_timezone,'Europe/Paris');

  return query
  select
    s.id,
    a.label,
    s.origin,
    s.result_status,
    coalesce(
      (s.actual_started_at at time zone v_timezone)::date,
      s.planned_date,
      s.planned_week_start,
      (s.result_recorded_at at time zone v_timezone)::date,
      (s.created_at at time zone v_timezone)::date
    ),
    s.actual_duration_minutes,
    s.actual_distance_meters,
    sf.feeling_score,
    exists(
      select 1
      from public.session_planning_events pe
      where pe.session_id=s.id
        and pe.event_type<>'created'
    ),
    coalesce(
      array(
        select r.label_fr
        from public.session_result_reasons rr
        join public.reason_catalog r on r.id=rr.reason_id
        where rr.session_id=s.id
        order by
          case rr.priority when 'primary' then 0 else 1 end,
          r.sort_order,
          r.id
      ),
      '{}'::text[]
    ),
    s.result_recorded_at
  from public.sessions s
  join public.activity_types a
    on a.id=coalesce(s.actual_activity_type_id,s.activity_type_id)
  left join public.session_feelings sf
    on sf.session_id=s.id
  where s.user_id=v_user_id
    and s.result_status is not null
  order by
    coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at) desc,
    s.id
  limit p_limit;
end;
$$;

revoke all on function public.get_my_session_history(integer)
  from public, anon, authenticated;
grant execute on function public.get_my_session_history(integer)
  to authenticated;

commit;
