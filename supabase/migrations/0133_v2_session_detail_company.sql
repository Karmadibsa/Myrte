begin;

-- Le mode de la séance (seul, à deux, en groupe, migration 0132) est lisible dans la fiche de la
-- séance pour être proposé dès l'enregistrement du résultat.

drop function public.get_my_session_detail(uuid);

create function public.get_my_session_detail(
  p_session_id uuid
)
returns table(
  session_id uuid,
  activity_label text,
  planned_activity_label text,
  actual_activity_label text,
  origin public.session_origin,
  result_status public.session_result_status,
  display_date date,
  planned_date date,
  planned_time time,
  planned_week_start date,
  planned_duration_minutes integer,
  planned_distance_meters integer,
  actual_duration_minutes integer,
  actual_distance_meters integer,
  feeling_score smallint,
  was_moved boolean,
  intention_note text,
  primary_reason_label text,
  reason_free_text text,
  secondary_reason_labels text[],
  adaptation_labels text[],
  adaptation_other_text text,
  result_recorded_at timestamptz,
  company public.session_company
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

  if not exists(
    select 1 from public.sessions s
    where s.id=p_session_id
      and s.user_id=v_user_id
  ) then
    raise exception 'session_not_found' using errcode='P0002';
  end if;

  select coalesce(p.timezone,'Europe/Paris')
  into v_timezone
  from public.profiles p
  where p.user_id=v_user_id;

  v_timezone:=coalesce(v_timezone,'Europe/Paris');

  return query
  select
    s.id,
    coalesce(actual_a.label,planned_a.label),
    planned_a.label,
    actual_a.label,
    s.origin,
    s.result_status,
    coalesce(
      (s.actual_started_at at time zone v_timezone)::date,
      s.planned_date,
      s.planned_week_start,
      (s.result_recorded_at at time zone v_timezone)::date,
      (s.created_at at time zone v_timezone)::date
    ),
    s.planned_date,
    s.planned_time,
    s.planned_week_start,
    s.planned_duration_minutes,
    s.planned_distance_meters,
    s.actual_duration_minutes,
    s.actual_distance_meters,
    sf.feeling_score,
    exists(
      select 1
      from public.session_planning_events pe
      where pe.session_id=s.id
        and pe.event_type<>'created'
    ),
    s.intention_note,
    (
      select r.label_fr
      from public.session_result_reasons rr
      join public.reason_catalog r on r.id=rr.reason_id
      where rr.session_id=s.id
        and rr.priority='primary'
      limit 1
    ),
    (
      select rr.free_text
      from public.session_result_reasons rr
      where rr.session_id=s.id
        and rr.priority='primary'
      limit 1
    ),
    coalesce(
      array(
        select r.label_fr
        from public.session_result_reasons rr
        join public.reason_catalog r on r.id=rr.reason_id
        where rr.session_id=s.id
          and rr.priority='secondary'
        order by r.sort_order,r.id
      ),
      '{}'::text[]
    ),
    coalesce(
      array_remove(array[
        case when sa.changed_duration then 'Durée' end,
        case when sa.changed_distance then 'Distance' end,
        case when sa.changed_activity then 'Activité' end,
        case when sa.changed_timing then 'Moment' end,
        case when sa.changed_perceived_intensity then 'Intensité ressentie' end,
        case when sa.changed_other then 'Autre' end
      ],null),
      '{}'::text[]
    ),
    sa.other_text,
    s.result_recorded_at,
    s.company
  from public.sessions s
  join public.activity_types planned_a
    on planned_a.id=s.activity_type_id
  left join public.activity_types actual_a
    on actual_a.id=s.actual_activity_type_id
  left join public.session_feelings sf
    on sf.session_id=s.id
  left join public.session_adaptations sa
    on sa.session_id=s.id
  where s.id=p_session_id
    and s.user_id=v_user_id;
end;
$$;

revoke all on function public.get_my_session_detail(uuid)
  from public, anon, authenticated;
grant execute on function public.get_my_session_detail(uuid)
  to authenticated;

commit;
