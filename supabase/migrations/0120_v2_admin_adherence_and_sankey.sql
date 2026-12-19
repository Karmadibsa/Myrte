begin;

-- 1. A_initial et A_actif par semaine d'étude (CDC V2 §7.2, KPI 1), à partir des
--    contrats hebdomadaires figés (0110). Semaines terminées uniquement (lundi
--    à dimanche), S1 = semaine d'inscription. Agrégé par semaine + valeurs par
--    participant pseudonymisé. La ventilation solo / à deux / en groupe n'est pas
--    disponible : la table des séances n'a pas encore de mode social.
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
           date_trunc('week', sp.enrolled_at)::date as first_monday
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

-- 2. Sankey de groupe : « Décalé » via rescheduled_at (0110), « Fait + » compté
--    comme maintenue, « Repos choisi » en sortie propre.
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
    select sp.user_id, sp.enrolled_at::date as day0
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  base as (
    select s.id, s.origin::text as source, s.result_status::text as status,
      s.used_plan_b,
      (s.rescheduled_at is not null or exists(select 1 from public.session_planning_events e
        where e.session_id = s.id and e.event_type = 'rescheduled')) as moved,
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
        when reason = 'weather_conditions' then 'weather'
        when reason in ('schedule_time', 'unexpected_change', 'equipment_place_transport') then 'late_work'
        when reason in ('fatigue_energy', 'not_feeling_up_to_it') then 'fatigue'
        when reason is not null or used_plan_b or moved or status = 'completed_adapted'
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
