begin;

create or replace function public.get_trend_evidence_details(
  p_trend_id uuid
)
returns table(
  evidence_id uuid,
  evidence_type text,
  session_id uuid,
  activity_label text,
  session_date date,
  planning_event_type text,
  reason_label text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if not exists(
    select 1
    from public.trends t
    where t.id=p_trend_id
      and t.user_id=auth.uid()
  ) then
    raise exception 'trend_not_found' using errcode='P0002';
  end if;

  return query
  select
    te.id,
    te.evidence_type,
    te.session_id,
    a.label,
    coalesce(
      s.actual_started_at::date,
      s.planned_date,
      s.planned_week_start,
      pe.occurred_at::date
    ),
    pe.event_type::text,
    r.label_fr
  from public.trend_evidence te
  left join public.sessions s
    on s.id=te.session_id
   and s.user_id=auth.uid()
  left join public.activity_types a
    on a.id=coalesce(s.actual_activity_type_id,s.activity_type_id)
  left join public.session_planning_events pe
    on pe.id=te.planning_event_id
   and pe.user_id=auth.uid()
  left join public.reason_catalog r
    on r.id=te.reason_id
  where te.trend_id=p_trend_id
  order by
    coalesce(
      s.result_recorded_at,
      s.actual_started_at,
      pe.occurred_at,
      te.created_at
    ),
    te.id;
end;
$$;

revoke all on function public.get_trend_evidence_details(uuid)
  from public, anon, authenticated;
grant execute on function public.get_trend_evidence_details(uuid)
  to authenticated;

commit;
