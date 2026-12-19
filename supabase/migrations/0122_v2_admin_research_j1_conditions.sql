begin;

-- Adaptation des calculs de recherche aux règles validées (PR #80) :
--  * les fenêtres de 28 jours, les semaines S1 à S4 et les jalons partent de J1
--    (premier lundi du suivi, private.study_j1) et non plus du jour d'inscription ;
--  * les conditions du jour d'une séance sont multiples (sessions.day_conditions) :
--    « imprévu tracé » et contexte du Sankey en tiennent compte.
-- Les cinq fonctions sont redéfinies à l'identique, hors ces deux points.

create or replace function public.admin_study_funnel()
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
  values (auth.uid(), 'research_funnel_viewed', 'study_cohort');

  with cohort as (
    select sp.id, sp.user_id, private.study_j1(sp.enrolled_at) as day0
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  answered as (
    select c.id,
      bool_or(r.milestone = 'J0') as j0,
      bool_or(r.milestone ~ '^J(1[4-8])$') as j14,
      bool_or(r.milestone ~ '^J(2[89]|3[0-2])$') as j28,
      bool_or(r.kind = 'followup') as j42,
      bool_or(r.milestone like 'E-%') as volet_e
    from cohort c
    left join private.study_questionnaire_responses r on r.study_participant_id = c.id
    group by c.id
  ),
  weekly as (
    select c.id,
      bool_or(w = 1) as s1, bool_or(w = 2) as s2,
      bool_or(w = 3) as s3, bool_or(w = 4) as s4
    from cohort c
    left join lateral (
      select (floor((coalesce(s.actual_started_at::date, s.planned_date) - c.day0) / 7.0) + 1)::int as w
      from public.sessions s
      where s.user_id = c.user_id
        and s.result_status is not null
        and coalesce(s.actual_started_at::date, s.planned_date) >= c.day0
        and coalesce(s.actual_started_at::date, s.planned_date) < c.day0 + 28
    ) x(w) on true
    group by c.id
  )
  select jsonb_build_object(
    'enrolled', (select count(*) from cohort),
    'withdrawn', (select count(*) from private.study_participants
                  where research_data_allowed and withdrawn_at is not null),
    'steps', jsonb_build_array(
      jsonb_build_object('key', 'j0', 'label', 'Questionnaire J0',
        'count', (select count(*) filter (where j0) from answered)),
      jsonb_build_object('key', 's1', 'label', 'Actifs semaine 1',
        'count', (select count(*) filter (where s1) from weekly)),
      jsonb_build_object('key', 's2', 'label', 'Actifs semaine 2',
        'count', (select count(*) filter (where s2) from weekly)),
      jsonb_build_object('key', 's3', 'label', 'Actifs semaine 3',
        'count', (select count(*) filter (where s3) from weekly)),
      jsonb_build_object('key', 's4', 'label', 'Actifs semaine 4',
        'count', (select count(*) filter (where s4) from weekly)),
      jsonb_build_object('key', 'j14', 'label', 'Point J14–J18',
        'count', (select count(*) filter (where j14) from answered)),
      jsonb_build_object('key', 'j28', 'label', 'Bilan J28–J32',
        'count', (select count(*) filter (where j28) from answered)),
      jsonb_build_object('key', 'j42', 'label', 'Suivi J42 et au-delà',
        'count', (select count(*) filter (where j42) from answered))
    ),
    'volet_e_responses', (select count(*) filter (where volet_e) from answered)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_study_funnel() from public, anon;
grant execute on function public.admin_study_funnel() to authenticated;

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
          s.result_status in ('cancelled', 'completed_adapted')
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
          s.result_status = 'completed_adapted'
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
revoke all on function public.admin_h1_classification() from public, anon;
grant execute on function public.admin_h1_classification() to authenticated;

create or replace function public.admin_goal_trajectories()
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
  values (auth.uid(), 'research_goal_trajectories_viewed', 'study_cohort');

  with cohort as (
    select sp.participant_code, sp.user_id, private.study_j1(sp.enrolled_at) as day0,
           (sp.enrolled_at at time zone 'Europe/Paris')::date as enrolled_on
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  goals as (
    select c.participant_code, g.id, g.category, g.unit, g.start_value, c.day0, c.enrolled_on
    from cohort c
    join public.user_goals g on g.user_id = c.user_id
    where g.category in ('sport_cap', 'wellbeing')
  ),
  points as (
    select g.participant_code, g.id as goal_id, g.category, g.unit,
      (e.recorded_on - g.day0) as day, e.value
    from goals g
    join public.user_goal_entries e on e.goal_id = g.id
    where e.recorded_on >= g.enrolled_on and e.recorded_on < g.day0 + 43
  )
  select jsonb_build_object(
    'goals', (select count(*) from goals),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object(
        'participant_code', s.participant_code,
        'category', s.category,
        'unit', s.unit,
        'start_value', (select g.start_value from goals g where g.id = s.goal_id),
        'points', s.pts
      ) order by s.participant_code, s.category)
      from (
        select participant_code, goal_id, category, unit,
          jsonb_agg(jsonb_build_object('day', day, 'value', value) order by day) as pts
        from points group by participant_code, goal_id, category, unit
      ) s), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_goal_trajectories() from public, anon;
grant execute on function public.admin_goal_trajectories() to authenticated;

create or replace function public.admin_contract_adherence()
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
  values (auth.uid(), 'research_contract_adherence_viewed', 'study_cohort');

  with cohort as (
    select sp.participant_code, sp.user_id,
           private.study_j1(sp.enrolled_at) as first_monday
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  weeks as (
    select c.participant_code, c.user_id,
           (c.first_monday + 7 * n)::date as week_start, n + 1 as week_index
    from cohort c, generate_series(0, 3) n
    where c.first_monday + 7 * n + 7 <= current_date
  ),
  -- Une semaine sans contrat figé (personne n'a ouvert l'appli cette semaine-là) est
  -- gardée si des séances y étaient prévues : le contrat est alors estimé au nombre de
  -- séances prévues (flag estimated), pour ne pas écarter les semaines inactives.
  per_week as (
    select w.participant_code, w.week_index,
      coalesce(wc.initial_count, count(s.*)) as initial_count,
      coalesce(wc.revised_count, count(s.*)) as revised_count,
      coalesce(wc.paused, false) as paused,
      (wc.user_id is null) as estimated,
      count(s.*) filter (where s.result_status::text in
        ('completed_as_planned', 'completed_plus', 'completed_adapted')) as done,
      count(s.*) filter (where s.result_status::text = 'rest_decision') as rest
    from weeks w
    left join public.weekly_contracts wc
      on wc.user_id = w.user_id and wc.week_start = w.week_start
    left join public.sessions s
      on s.user_id = w.user_id and s.origin = 'planned'
     and private.session_week_start(s.origin, s.planned_date, s.planned_week_start) = w.week_start
    group by w.participant_code, w.week_index, wc.user_id, wc.initial_count, wc.revised_count, wc.paused
    having wc.user_id is not null or count(s.*) > 0
  ),
  rated as (
    select *, greatest(revised_count - rest, 0) as den_actif from per_week
  )
  select jsonb_build_object(
    'context_breakdown_available', false,
    'weeks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'week_index', t.week_index,
        'participants', t.n,
        'estimated_weeks', t.est,
        'done', t.done,
        'initial_contract', t.den_i,
        'active_contract', t.den_a,
        'a_initial', case when t.den_i > 0 then round(least(1, t.done::numeric / t.den_i), 4) end,
        'a_actif', case when t.den_a > 0 then round(least(1, t.done::numeric / t.den_a), 4) end
      ) order by t.week_index)
      from (select week_index, count(*) n, count(*) filter (where estimated) est, sum(done) done,
                   sum(initial_count) den_i, sum(den_actif) den_a
            from rated group by week_index) t), '[]'::jsonb),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'participant_code', r.participant_code,
        'week_index', r.week_index,
        'paused', r.paused,
        'estimated', r.estimated,
        'a_initial', case when r.initial_count > 0 then round(least(1, r.done::numeric / r.initial_count), 4) end,
        'a_actif', case when r.den_actif > 0 then round(least(1, r.done::numeric / r.den_actif), 4) end
      ) order by r.participant_code, r.week_index)
      from rated r), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_contract_adherence() from public, anon;
grant execute on function public.admin_contract_adherence() to authenticated;

create or replace function public.admin_group_sankey()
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
  values (auth.uid(), 'research_group_sankey_viewed', 'study_cohort');

  with cohort as (
    select sp.user_id, private.study_j1(sp.enrolled_at) as day0
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  base as (
    select s.id, s.origin::text as source, s.result_status::text as status,
      s.used_plan_b,
      (s.rescheduled_at is not null or exists(select 1 from public.session_planning_events e
        where e.session_id = s.id and e.event_type = 'rescheduled')) as moved,
      s.day_conditions,
      (select rc.key from public.session_result_reasons rr
         join public.reason_catalog rc on rc.id = rr.reason_id
         where rr.session_id = s.id and rr.priority = 'primary') as reason
    from cohort c
    join public.sessions s on s.user_id = c.user_id
    where s.result_status is not null
      and coalesce(s.planned_date, s.actual_started_at::date) >= c.day0
      and coalesce(s.planned_date, s.actual_started_at::date) < c.day0 + 28
  ),
  flow as (
    select source,
      case
        when source = 'spontaneous' then 'normal'
        when 'weather' = any(day_conditions) then 'weather'
        when 'late_work' = any(day_conditions) then 'late_work'
        when day_conditions && array['fatigue', 'low_motivation', 'mild_discomfort'] then 'fatigue'
        when reason = 'weather_conditions' then 'weather'
        when reason in ('schedule_time', 'unexpected_change', 'equipment_place_transport') then 'late_work'
        when reason in ('fatigue_energy', 'not_feeling_up_to_it') then 'fatigue'
        when reason is not null or cardinality(day_conditions) > 0 or used_plan_b or moved or status = 'completed_adapted'
          or status in ('cancelled', 'rest_decision') then 'other'
        else 'normal' end as context,
      case
        when status = 'cancelled' then 'cancelled'
        when status = 'rest_decision' then 'rest'
        when used_plan_b or moved then 'saved'
        when status = 'completed_adapted' then 'adapted'
        else 'maintained' end as outcome
    from base
  )
  select jsonb_build_object(
    'sessions', (select count(*) from flow),
    'rest_available', true,
    'source_to_context', coalesce((select jsonb_agg(jsonb_build_object(
        'source', source, 'context', context, 'count', n) order by source, context)
      from (select source, context, count(*) n from flow group by 1, 2) a), '[]'::jsonb),
    'context_to_outcome', coalesce((select jsonb_agg(jsonb_build_object(
        'context', context, 'outcome', outcome, 'count', n) order by context, outcome)
      from (select context, outcome, count(*) n from flow group by 1, 2) b), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_group_sankey() from public, anon;
grant execute on function public.admin_group_sankey() to authenticated;

commit;
