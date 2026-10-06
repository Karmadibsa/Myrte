begin;

create or replace function public.evaluate_trends(p_as_of date default current_date)
returns setof public.trends
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_first_use date;
  v_window_start date := p_as_of - 41;
  v_reason record;
  v_context record;
  v_trend public.trends;
  v_algorithm_version constant text := 'rules-v1';
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;

  -- Serialize recalculation for one user only. This closes the race where two
  -- concurrent requests both observe "no current trend" and create duplicates.
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text,0));

  select min(coalesce(s.planned_date, s.planned_week_start, s.actual_started_at::date, s.created_at::date))
    into v_first_use
  from public.sessions s where s.user_id = v_user_id;

  if v_first_use is null or p_as_of - v_first_use < 20 then
    return;
  end if;

  -- Type A: primary reason selected at least 3 times across at least 2 ISO weeks.
  for v_reason in
    select r.id as reason_id,
           r.label_fr,
           count(*)::int as occurrences,
           count(distinct date_trunc('week', coalesce(s.result_recorded_at, s.updated_at)))::int as distinct_weeks
    from public.session_result_reasons rr
    join public.reason_catalog r on r.id = rr.reason_id
    join public.sessions s on s.id = rr.session_id
    where s.user_id = v_user_id
      and rr.priority = 'primary'
      and coalesce(s.result_recorded_at::date, s.updated_at::date) between v_window_start and p_as_of
    group by r.id, r.label_fr
    having count(*) >= 3
       and count(distinct date_trunc('week', coalesce(s.result_recorded_at, s.updated_at))) >= 2
  loop
    if not exists (
      select 1 from public.trends t
      where t.user_id=v_user_id
        and t.trend_type='recurring_reason'
        and t.algorithm_version=v_algorithm_version
        and t.evidence_summary->>'reason_id'=v_reason.reason_id::text
        and (
          t.status in ('new','viewed','relevant','adjusted')
          or (t.status in ('not_relevant','unsure') and t.suppressed_until > now())
        )
    ) then
      insert into public.trends(
        user_id,trend_type,window_start,window_end,title,statement,numerator,denominator,evidence_summary,algorithm_version
      ) values (
        v_user_id,'recurring_reason',v_window_start,p_as_of,
        'Un motif revient dans vos écarts',
        format('%s a été indiqué comme raison principale %s fois sur les 6 dernières semaines.', v_reason.label_fr, v_reason.occurrences),
        v_reason.occurrences,null,
        jsonb_build_object('reason_id',v_reason.reason_id,'reason_label',v_reason.label_fr,'distinct_weeks',v_reason.distinct_weeks),
        v_algorithm_version
      ) returning * into v_trend;

      insert into public.trend_evidence(trend_id,session_id,reason_id,evidence_type)
      select v_trend.id, s.id, v_reason.reason_id, 'primary_reason'
      from public.session_result_reasons rr
      join public.sessions s on s.id=rr.session_id
      where s.user_id=v_user_id and rr.priority='primary' and rr.reason_id=v_reason.reason_id
        and coalesce(s.result_recorded_at::date,s.updated_at::date) between v_window_start and p_as_of;

      return next v_trend;
    end if;
  end loop;

  -- Type B (first MVP operationalisation): same ISO weekday is an unambiguous comparable context.
  -- Time-of-day buckets are intentionally NOT invented here; they require an explicit product arbitration.
  for v_context in
    with base as (
      select s.id,
             extract(isodow from created_event.new_date)::int as iso_weekday,
             case
               when s.result_status='completed_as_planned'
                    and not exists (
                      select 1 from public.session_planning_events e2
                      where e2.session_id=s.id and e2.event_type <> 'created'
                    ) then 'as_planned'
               when s.result_status in ('completed_adapted','cancelled')
                    or exists (
                      select 1 from public.session_planning_events e3
                      where e3.session_id=s.id and e3.event_type <> 'created'
                    ) then 'changed'
               else 'other'
             end as outcome_pattern
      from public.sessions s
      join lateral (
        select e.new_date
        from public.session_planning_events e
        where e.session_id=s.id and e.event_type='created' and e.new_date is not null
        order by e.occurred_at asc limit 1
      ) created_event on true
      where s.user_id=v_user_id and s.origin='planned'
        and created_event.new_date between v_window_start and p_as_of
        and s.result_status is not null
    ), grouped as (
      select iso_weekday,
             count(*)::int as denominator,
             count(*) filter(where outcome_pattern='as_planned')::int as as_planned_count,
             count(*) filter(where outcome_pattern='changed')::int as changed_count
      from base group by iso_weekday
      having count(*) >= 4
    )
    select *,
           case when as_planned_count >= 3 and as_planned_count::numeric/denominator >= .75 then 'as_planned'
                when changed_count >= 3 and changed_count::numeric/denominator >= .75 then 'changed'
           end as dominant_pattern,
           greatest(as_planned_count,changed_count)::int as numerator
    from grouped
    where (as_planned_count >= 3 and as_planned_count::numeric/denominator >= .75)
       or (changed_count >= 3 and changed_count::numeric/denominator >= .75)
  loop
    if not exists (
      select 1 from public.trends t
      where t.user_id=v_user_id
        and t.trend_type='planning_context'
        and t.algorithm_version=v_algorithm_version
        and t.evidence_summary->>'context_type'='iso_weekday'
        and t.evidence_summary->>'context_value'=v_context.iso_weekday::text
        and t.evidence_summary->>'pattern'=v_context.dominant_pattern
        and (
          t.status in ('new','viewed','relevant','adjusted')
          or (t.status in ('not_relevant','unsure') and t.suppressed_until > now())
        )
    ) then
      insert into public.trends(
        user_id,trend_type,window_start,window_end,title,statement,numerator,denominator,evidence_summary,algorithm_version
      ) values (
        v_user_id,'planning_context',v_window_start,p_as_of,
        'Un contexte de planification se répète',
        case v_context.dominant_pattern
          when 'as_planned' then format('%s de vos %s séances prévues ce jour de la semaine ont été réalisées comme prévu au cours des 6 dernières semaines.',v_context.numerator,v_context.denominator)
          else format('%s de vos %s séances prévues ce jour de la semaine ont été déplacées, annulées ou adaptées au cours des 6 dernières semaines.',v_context.numerator,v_context.denominator)
        end,
        v_context.numerator,v_context.denominator,
        jsonb_build_object('context_type','iso_weekday','context_value',v_context.iso_weekday,'pattern',v_context.dominant_pattern),
        v_algorithm_version
      ) returning * into v_trend;

      insert into public.trend_evidence(trend_id,session_id,planning_event_id,evidence_type)
      select v_trend.id, s.id, created_event.id, 'planning_context_weekday'
      from public.sessions s
      join lateral (
        select e.id,e.new_date
        from public.session_planning_events e
        where e.session_id=s.id and e.event_type='created' and e.new_date is not null
        order by e.occurred_at asc limit 1
      ) created_event on true
      where s.user_id=v_user_id
        and s.result_status is not null
        and created_event.new_date between v_window_start and p_as_of
        and extract(isodow from created_event.new_date)::int=v_context.iso_weekday;

      return next v_trend;
    end if;
  end loop;
end;
$$;
revoke all on function public.evaluate_trends(date) from public;
grant execute on function public.evaluate_trends(date) to authenticated;

commit;
