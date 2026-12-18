begin;

-- Courbes d'évolution des objectifs J0 -> J28 (CDC V2 §7.2 KPI 5, §13.2).
-- Pseudonymisé (code participant), sans titre libre d'objectif (texte saisi par
-- la personne, donc potentiellement identifiant). Le suivi privé du poids (kg) et
-- des mensurations (cm) n'est jamais exposé à l'admin.
-- A_initial / A_actif par contexte : à ajouter après la fusion des
-- weekly_contracts (PR #67), car ils reposent sur le contrat initial du lundi.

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
    select sp.participant_code, sp.user_id, sp.enrolled_at::date as day0
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  goals as (
    select c.participant_code, g.id, g.category, g.unit, g.start_value, c.day0
    from cohort c
    join public.user_goals g on g.user_id = c.user_id
    where g.category in ('sport_cap', 'wellbeing')
  ),
  points as (
    select g.participant_code, g.id as goal_id, g.category, g.unit,
      (e.recorded_on - g.day0) as day, e.value
    from goals g
    join public.user_goal_entries e on e.goal_id = g.id
    where e.recorded_on >= g.day0 and e.recorded_on < g.day0 + 43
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

commit;
