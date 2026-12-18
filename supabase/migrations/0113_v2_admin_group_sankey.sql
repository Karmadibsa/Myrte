begin;

-- Sankey de groupe (CDC V2 §13.1, vue chercheur) : séances de la cohorte
-- pendant les 28 premiers jours de chaque participant.
-- Colonne 1 : prévue ou spontanée. Colonne 2 : créneau normal ou imprévu
-- (météo, retard/organisation, fatigue ou gêne, autre). Colonne 3 : maintenue
-- (« Fait comme prévu » et « Fait + »), sauvée (plan de secours ou report),
-- adaptée, repos choisi, annulée. Les états sont lus en texte : « completed_plus »
-- et « rest_decision » (PR #67) sont pris en compte dès que l'enum les contient ;
-- rest_available indique si « Repos choisi » existe déjà en base.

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
      exists(select 1 from public.session_planning_events e
             where e.session_id = s.id and e.event_type = 'rescheduled') as moved,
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
          or status = 'cancelled' then 'other'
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
    'rest_available', exists(select 1 from pg_enum e
      join pg_type t on t.oid = e.enumtypid
      where t.typname = 'session_result_status' and e.enumlabel = 'rest_decision'),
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
