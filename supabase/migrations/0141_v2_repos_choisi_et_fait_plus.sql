-- « Repos choisi » et « J'ai fait plus » (CDC V2 §4.3, §7.1, §9.4 ; accord d'Axel, 21/12/2026).
-- La base accepte ces deux états depuis 0110 et l'adhérence (A_initial, A_actif) les compte déjà :
-- cette migration met à jour les lectures qui ne les connaissaient pas encore.
begin;

-- 1. Activité partagée : « J'ai fait plus » est une séance faite, avec la même permission.
--    « Repos choisi » n'est JAMAIS montré à un proche : il peut dire une fatigue ou une gêne.
create or replace function public.get_social_recent_activity(
  p_limit integer default 20
)
returns table(
  session_id uuid,
  owner_user_id uuid,
  owner_display_name text,
  activity_label text,
  result_status public.session_result_status,
  duration_minutes integer,
  distance_meters integer,
  feeling_score smallint,
  was_moved boolean,
  was_cancelled boolean,
  reason_labels text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.user_id,
    p.display_name,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'activity_type'
      )
      then a.label
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'result_status'
      )
      or (
        s.result_status='cancelled'
        and public.resolve_social_permission(
          s.user_id,auth.uid(),s.id,'moved_cancelled'
        )
      )
      then s.result_status
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'duration_distance'
      )
      then s.actual_duration_minutes
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'duration_distance'
      )
      then s.actual_distance_meters
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'feeling'
      )
      then sf.feeling_score
      else null
    end,

    (
      public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'moved_cancelled'
      )
      and exists(
        select 1
        from public.session_planning_events pe
        where pe.session_id=s.id
          and pe.event_type<>'created'
      )
    ),

    (
      s.result_status='cancelled'
      and public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'moved_cancelled'
      )
    ),

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'reasons'
      )
      then coalesce(
        array(
          select q.label
          from (
            select r.label_fr as label
            from public.session_result_reasons rr
            join public.reason_catalog r on r.id=rr.reason_id
            where rr.session_id=s.id

            union

            select r.label_fr as label
            from public.planning_event_reasons per
            join public.session_planning_events pe
              on pe.id=per.planning_event_id
            join public.reason_catalog r on r.id=per.reason_id
            where pe.session_id=s.id
              and public.resolve_social_permission(
                s.user_id,auth.uid(),s.id,'moved_cancelled'
              )
          ) q
          order by q.label
        ),
        '{}'::text[]
      )
      else '{}'::text[]
    end

  from public.sessions s
  join public.profiles p on p.user_id=s.user_id
  join public.activity_types a
    on a.id=coalesce(s.actual_activity_type_id,s.activity_type_id)
  left join public.session_feelings sf on sf.session_id=s.id

  where auth.uid() is not null
    and s.user_id<>auth.uid()
    and s.result_status is not null
    and (
      (
        s.result_status in (
          'completed_as_planned',
          'completed_plus',
          'completed_adapted',
          'completed_spontaneous'
        )
        and public.resolve_social_permission(
          s.user_id,auth.uid(),s.id,'completed_activity'
        )
      )
      or (
        s.result_status='cancelled'
        and public.resolve_social_permission(
          s.user_id,auth.uid(),s.id,'moved_cancelled'
        )
      )
    )

  order by
    coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at) desc,
    s.id
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;

-- 2. Flux du Bilan : deux étapes de plus. Un repos ne compte ni comme fait, ni comme annulé.
create or replace function public.get_my_session_flow_summary(
  p_days integer default 28
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_since date;
  v_planned_total integer := 0;
  v_spontaneous_total integer := 0;
  v_as_planned integer := 0;
  v_plus integer := 0;
  v_plan_b integer := 0;
  v_adapted integer := 0;
  v_rescheduled integer := 0;
  v_pending integer := 0;
  v_cancelled integer := 0;
  v_rest integer := 0;
  v_saved_counterfactual integer := 0;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'invalid_window_days' using errcode = '22023';
  end if;

  v_since := (current_date - (p_days - 1))::date;

  with scoped as (
    select
      s.id,
      s.origin,
      s.result_status,
      s.used_plan_b,
      s.counterfactual_saved,
      exists (
        select 1
          from public.session_planning_events e
         where e.session_id = s.id
           and e.event_type = 'rescheduled'
      ) as was_rescheduled
    from public.sessions s
    where s.user_id = v_uid
      and coalesce(
        s.planned_date,
        (s.actual_started_at at time zone 'utc')::date,
        (s.created_at at time zone 'utc')::date
      ) >= v_since
  )
  select
    count(*) filter (where origin = 'planned')::integer,
    count(*) filter (where origin = 'spontaneous')::integer,
    count(*) filter (where origin = 'planned' and result_status = 'completed_as_planned')::integer,
    count(*) filter (
      where origin = 'planned' and result_status = 'completed_plus' and not used_plan_b
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and used_plan_b
        and result_status is distinct from 'completed_as_planned'
        and result_status is distinct from 'cancelled'
        and result_status is distinct from 'rest_decision'
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and result_status = 'completed_adapted'
        and not used_plan_b
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and result_status is null
        and not used_plan_b
        and was_rescheduled
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and result_status is null
        and not used_plan_b
        and not was_rescheduled
    )::integer,
    count(*) filter (where origin = 'planned' and result_status = 'cancelled')::integer,
    count(*) filter (where origin = 'planned' and result_status = 'rest_decision')::integer,
    count(*) filter (where counterfactual_saved)::integer
  into
    v_planned_total,
    v_spontaneous_total,
    v_as_planned,
    v_plus,
    v_plan_b,
    v_adapted,
    v_rescheduled,
    v_pending,
    v_cancelled,
    v_rest,
    v_saved_counterfactual
  from scoped;

  return jsonb_build_object(
    'window_days', p_days,
    'planned_total', v_planned_total,
    'spontaneous_total', v_spontaneous_total,
    'as_planned', v_as_planned,
    'plus', v_plus,
    'plan_b', v_plan_b,
    'adapted', v_adapted,
    'rescheduled', v_rescheduled,
    'pending', v_pending,
    'cancelled', v_cancelled,
    'rest', v_rest,
    'completed_total', v_as_planned + v_plus + v_plan_b + v_adapted + v_spontaneous_total,
    'saved_counterfactual', v_saved_counterfactual
  );
end;
$$;

-- 3. Trame hebdomadaire de l'administration : deux colonnes de plus (le type de retour change).
drop function public.admin_h1_weekly_metrics(date);
create function public.admin_h1_weekly_metrics(p_week_start date)
returns table(
  participant_code text,
  planned_count bigint,
  completed_as_planned_count bigint,
  completed_plus_count bigint,
  completed_adapted_count bigint,
  rest_decision_count bigint,
  cancelled_count bigint,
  spontaneous_count bigint,
  rescheduled_events_count bigint,
  weekly_review_completed boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  if extract(isodow from p_week_start)<>1 then
    raise exception 'week_start_must_be_monday' using errcode='23514';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,target_id,metadata
  ) values (
    auth.uid(),
    'research_h1_weekly_metrics_viewed',
    'study_cohort',
    p_week_start::text,
    jsonb_build_object('week_start',p_week_start)
  );

  return query
  select
    sp.participant_code,
    count(s.*) filter(where s.origin='planned'),
    count(s.*) filter(where s.result_status='completed_as_planned'),
    count(s.*) filter(where s.result_status='completed_plus'),
    count(s.*) filter(where s.result_status='completed_adapted'),
    count(s.*) filter(where s.result_status='rest_decision'),
    count(s.*) filter(where s.result_status='cancelled'),
    count(s.*) filter(where s.result_status='completed_spontaneous'),
    (
      select count(*)
      from public.session_planning_events e
      where e.user_id=sp.user_id
        and e.event_type<>'created'
        and (e.occurred_at at time zone coalesce(p.timezone,'Europe/Paris'))::date>=p_week_start
        and (e.occurred_at at time zone coalesce(p.timezone,'Europe/Paris'))::date<p_week_start+7
    ),
    exists(
      select 1
      from public.weekly_reviews wr
      where wr.user_id=sp.user_id
        and wr.week_start=p_week_start
    )
  from private.study_participants sp
  left join public.profiles p
    on p.user_id=sp.user_id
  left join public.sessions s
    on s.user_id=sp.user_id
   and (
     (
       s.origin='planned'
       and coalesce(s.planned_date,s.planned_week_start)>=p_week_start
       and coalesce(s.planned_date,s.planned_week_start)<p_week_start+7
     )
     or
     (
       s.origin='spontaneous'
       and (s.actual_started_at at time zone coalesce(p.timezone,'Europe/Paris'))::date>=p_week_start
       and (s.actual_started_at at time zone coalesce(p.timezone,'Europe/Paris'))::date<p_week_start+7
     )
   )
  where sp.research_data_allowed
    and sp.withdrawn_at is null
  group by sp.id,sp.participant_code,sp.user_id,p.timezone
  order by sp.participant_code;
end;
$$;
revoke all on function public.admin_h1_weekly_metrics(date) from public, anon, authenticated;
grant execute on function public.admin_h1_weekly_metrics(date) to authenticated;

-- 4. Constats : un repos est un écart au plan, une séance dépassée est une séance tenue.
create or replace function public.evaluate_trends(p_as_of date)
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
  v_algorithm_version constant text := 'rules-v2';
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
               when s.result_status in ('completed_as_planned','completed_plus')
                    and not exists (
                      select 1 from public.session_planning_events e2
                      where e2.session_id=s.id and e2.event_type <> 'created'
                    ) then 'as_planned'
               when s.result_status in ('completed_adapted','cancelled','rest_decision')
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
          when 'as_planned' then format('%s de vos %s séances prévues ce jour de la semaine ont été réalisées au moins comme prévu au cours des 6 dernières semaines.',v_context.numerator,v_context.denominator)
          else format('%s de vos %s séances prévues ce jour de la semaine ont été déplacées, adaptées, annulées ou remplacées par du repos au cours des 6 dernières semaines.',v_context.numerator,v_context.denominator)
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

-- 5. H1 : un repos choisi est un ajustement tracé (Livrable 2, Annexe E.2 : « état Adapté,
--    Décalé ou Repos choisi, Plan B activé »). Il est aussi un imprévu tracé, comme une séance
--    adaptée ou annulée dans la version large du 18/12/2026.
create or replace function public.admin_h1_classification()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_result jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'research_h1_classification_viewed', 'study_cohort');

  with cohort as (
    select sp.id, sp.participant_code, sp.user_id, sp.enrolled_at,
           private.study_j1(sp.enrolled_at) as day0
    from private.study_participants sp
    where sp.research_data_allowed
  ),
  facts as (
    select c.id, c.participant_code, c.enrolled_at, c.day0,
      exists(select 1 from private.study_questionnaire_responses r
             where r.study_participant_id = c.id and r.kind = 'mid') as has_mid,
      f.id is not null as has_final,
      case when jsonb_typeof(f.answers->'c1') = 'number'
           then (f.answers->>'c1')::int end as c1,
      case when jsonb_typeof(f.answers->'c2a') = 'number'
           then (f.answers->>'c2a')::int end as c2a,
      case when jsonb_typeof(f.answers->'d1') = 'number'
           then (f.answers->>'d1')::int end as d1,
      f.answers->>'d2' as d2,
      case when jsonb_typeof(f.answers->'d3') = 'boolean'
           then (f.answers->>'d3')::boolean end as d3,
      (select coalesce(bool_or(
          s.result_status in ('cancelled', 'rest_decision', 'completed_adapted')
          or cardinality(s.day_conditions) > 0
          or s.used_plan_b
          or exists(select 1 from public.session_result_reasons rr
                    where rr.session_id = s.id)
          or exists(select 1 from public.session_planning_events e
                    where e.session_id = s.id and e.event_type <> 'created')
        ), false)
       from public.sessions s
       where s.user_id = c.user_id
         and coalesce(s.planned_date, s.actual_started_at::date) >= c.day0
         and coalesce(s.planned_date, s.actual_started_at::date) < c.day0 + 28
      ) as unforeseen_trace,
      (select coalesce(bool_or(
          s.result_status in ('completed_adapted', 'rest_decision')
          or s.used_plan_b
          or exists(select 1 from public.session_planning_events e
                    where e.session_id = s.id and e.event_type <> 'created')
        ), false)
       from public.sessions s
       where s.user_id = c.user_id
         and coalesce(s.planned_date, s.actual_started_at::date) >= c.day0
         and coalesce(s.planned_date, s.actual_started_at::date) < c.day0 + 28
      ) as adjust_trace,
      sp2.withdrawn_at is not null as withdrawn
    from cohort c
    join private.study_participants sp2 on sp2.id = c.id
    left join lateral (
      select r.answers, r.id from private.study_questionnaire_responses r
      where r.study_participant_id = c.id and r.kind = 'final'
      order by r.submitted_at desc limit 1
    ) f on true
  ),
  flags as (
    select *,
      (unforeseen_trace or coalesce(d2 in ('kept', 'adjusted', 'cancelled'), false))
        as unforeseen,
      (d2 = 'none' and adjust_trace) as divergence
    from facts
  ),
  classified as (
    select *,
      case
        when not has_final and not withdrawn
             and (now() at time zone 'Europe/Paris')::date < day0 + 28 then 'pending'
        when not has_mid and not has_final then 'not_evaluable'
        when has_final and not unforeseen then 'not_evaluable'
        when not has_final and has_mid and adjust_trace then 'mixed'
        when not has_final then 'not_evaluable'
        when divergence then 'mixed'
        when adjust_trace and (coalesce(c2a, 0) >= 4 or coalesce(d3, false))
             and coalesce(c1, 6) <= 3 then 'favorable'
        when (not adjust_trace and (coalesce(c2a, 6) <= 2 or coalesce(d1, 11) < 5))
             or (withdrawn and coalesce(c1, 0) >= 4) then 'unfavorable'
        else 'mixed'
      end as category
    from flags
  ),
  tally as (
    select
      count(*) filter (where category = 'favorable') as fav,
      count(*) filter (where category = 'unfavorable') as unfav,
      count(*) filter (where category = 'mixed') as mixed,
      count(*) filter (where category = 'not_evaluable') as not_eval,
      count(*) filter (where category = 'pending') as pending
    from classified
  )
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'favorable', t.fav, 'unfavorable', t.unfav, 'mixed', t.mixed,
      'not_evaluable', t.not_eval, 'pending', t.pending),
    'evaluable', t.fav + t.unfav + t.mixed,
    'verdict', case
      when t.fav + t.unfav + t.mixed < 5 then 'insufficient'
      when t.fav * 2 > t.fav + t.unfav + t.mixed then 'supported'
      else 'not_supported' end,
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'participant_code', c.participant_code,
        'category', c.category,
        'unforeseen', c.unforeseen,
        'adjustment_traced', c.adjust_trace,
        'c1', c.c1, 'c2a', c.c2a, 'd1', c.d1, 'd2', c.d2, 'd3', c.d3
      ) order by c.participant_code) from classified c), '[]'::jsonb)
  ) into v_result
  from tally t;

  return v_result;
end;
$$;

-- Droits inchangés, réécrits pour rester lisibles ici.
revoke all on function public.get_social_recent_activity(integer) from public, anon;
revoke all on function public.get_my_session_flow_summary(integer) from public, anon;
revoke all on function public.evaluate_trends(date) from public, anon, authenticated;
revoke all on function public.admin_h1_classification() from public, anon;

commit;
