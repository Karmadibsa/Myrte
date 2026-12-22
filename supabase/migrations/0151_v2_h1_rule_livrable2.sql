begin;

-- Classement H1 aligné sur l'Annexe E.2 du Livrable 2. Corrige la version 0122 :
--  1. verdict « non tranchée » (undecided) à partir de 5 cas évaluables ;
--  2. « Repos choisi » compte comme ajustement tracé ;
--  3. un retour négatif (C2a <= 2 ou D1 < 5) empêche un cas favorable ;
--  4. D2 « adaptée, décalée ou plan de secours » compte comme retour positif ;
--  5. l'arrêt lié à la charge se lit dans C1 au dernier point rempli ou dans E1 ;
--  6. un bilan J28 manquant malgré une activité au-delà de J14 donne un cas mixte ;
--  7. un cas défavorable demande un imprévu non maintenu, sans ajustement, et aucun
--     retour positif ;
--  8. une modification de semaine-type (0143) entre l'imprévu et la fin de la semaine
--     suivante compte comme ajustement ;
--  9. les personnes retirées de l'étude sortent du classement et sont comptées à part.
-- Inchangé : la définition large de l'imprévu (décision d'Axel du 18/12/2026).
-- Le motif E1 « ne convenait pas » avec un commentaire n'est pas interprété : le dossier
-- est signalé (needs_reading), car le Livrable 2 demande de lire ce commentaire.

-- Règle de verdict, isolée pour être testée seule.
create or replace function private.h1_verdict(p_fav bigint, p_unfav bigint, p_mixed bigint)
returns text
language sql
immutable
set search_path = pg_catalog
as $$
  select case
    when p_fav + p_unfav + p_mixed < 5 then 'insufficient'
    when p_fav * 2 > p_fav + p_unfav + p_mixed then 'supported'
    when p_unfav >= 1 and p_unfav >= p_fav then 'not_supported'
    else 'undecided' end
$$;
revoke all on function private.h1_verdict(bigint, bigint, bigint) from public, anon, authenticated;

create or replace function public.admin_h1_classification()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_result jsonb;
  v_today date := (now() at time zone 'Europe/Paris')::date;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'research_h1_classification_viewed', 'study_cohort');

  with cohort as (
    select sp.id, sp.participant_code, sp.user_id, private.study_j1(sp.enrolled_at) as day0
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  traces as (
    select c.id, c.user_id,
      s.result_status::text as status,
      coalesce(s.planned_date, (s.actual_started_at at time zone 'Europe/Paris')::date) as day,
      c.day0,
      (s.result_status in ('cancelled', 'completed_adapted')
        or cardinality(s.day_conditions) > 0
        or s.used_plan_b
        or exists(select 1 from public.session_result_reasons rr where rr.session_id = s.id)
        or m.moved) as unforeseen,
      coalesce(s.result_status::text in ('completed_adapted', 'rest_decision'), false)
        or s.used_plan_b or m.moved as adjusted
    from cohort c
    join public.sessions s on s.user_id = c.user_id
    cross join lateral (
      select exists(select 1 from public.session_planning_events e
                    where e.session_id = s.id and e.event_type <> 'created') as moved
    ) m
  ),
  -- Changer seulement « avec qui » n'est pas un ajustement de créneau, de plan de secours
  -- ou de type de séance (question D3 du Livrable 2).
  handled as (
    select t.*,
      t.adjusted or (t.unforeseen and exists(
        select 1 from public.routine_events e
        where e.user_id = t.user_id and not e.is_initial
          and (e.change_type <> 'updated' or e.changed_fields <> array['company']::text[])
          and (e.changed_at at time zone 'Europe/Paris')::date
              between t.day and date_trunc('week', t.day)::date + 13
      )) as handled
    from traces t
  ),
  trace_facts as (
    select id,
      coalesce(bool_or(unforeseen) filter (where day < day0 + 28), false) as unforeseen_trace,
      coalesce(bool_or(handled) filter (where day < day0 + 28), false) as adjust_trace,
      coalesce(bool_or(status = 'cancelled' and not handled)
        filter (where day < day0 + 28), false) as unmanaged_trace,
      coalesce(bool_or(status is not null and day >= day0 + 14), false) as active_after_j14
    from handled
    where day >= day0
    group by id
  ),
  facts as (
    select c.id, c.participant_code, c.day0,
      f.answers is not null as has_final,
      m.answers is not null as has_mid,
      coalesce(t.unforeseen_trace, false) as unforeseen_trace,
      coalesce(t.adjust_trace, false) as adjust_trace,
      coalesce(t.unmanaged_trace, false) as unmanaged_trace,
      m.answers is not null or coalesce(t.active_after_j14, false) as active_after_j14,
      -- Au bilan J28 s'il existe, sinon au dernier point rempli (J14).
      case when jsonb_typeof(l.answers->'c1') = 'number' then (l.answers->>'c1')::int end as c1,
      case when jsonb_typeof(l.answers->'c2a') = 'number' then (l.answers->>'c2a')::int end as c2a,
      case when jsonb_typeof(f.answers->'d1') = 'number' then (f.answers->>'d1')::int end as d1,
      f.answers->>'d2' as d2,
      case when jsonb_typeof(f.answers->'d3') = 'boolean' then (f.answers->>'d3')::boolean end as d3,
      coalesce(e.answers->'e1' ? 'too_long', false) as e1_too_long,
      coalesce(e.answers->'e1' ? 'not_suitable' and e.answers ? 'e1_text', false) as e1_to_read
    from cohort c
    left join trace_facts t on t.id = c.id
    left join private.study_questionnaire_responses f
      on f.study_participant_id = c.id and f.milestone = 'J28'
    left join private.study_questionnaire_responses m
      on m.study_participant_id = c.id and m.milestone = 'J14'
    cross join lateral (select coalesce(f.answers, m.answers) as answers) l
    -- Dernière pause commencée pendant les 4 semaines.
    left join lateral (
      select r.answers from private.study_questionnaire_responses r
      where r.study_participant_id = c.id and r.kind = 'pause'
        and substr(r.milestone, 3)::date < c.day0 + 28
      order by r.milestone desc limit 1
    ) e on true
  ),
  flags as (
    select *,
      unforeseen_trace or coalesce(d2 <> 'none', false) as unforeseen,
      coalesce(c2a >= 4, false) or coalesce(d2 = 'adjusted', false) or coalesce(d3, false) as positive,
      coalesce(c2a <= 2, false) or coalesce(d1 < 5, false) as negative,
      not has_final and (coalesce(c1 >= 4, false) or e1_too_long) as load_stop
    from facts
  ),
  -- Ordre strict de l'Annexe E.2 : non évaluable, favorable, défavorable, mixte.
  classified as (
    select *,
      case
        -- Le bilan J28 reste ouvert jusqu'à J1 + 31 jours : avant, rien n'est « manquant ».
        when not has_final and v_today <= day0 + 31 then 'pending'
        when not load_stop and not has_final and not active_after_j14 then 'stopped_early'
        when not load_stop and not unforeseen then 'no_unforeseen'
        when has_final and adjust_trace and positive and not negative
             and d2 is distinct from 'none' and coalesce(c1 <= 3, false) then 'favorable'
        when load_stop and not positive then 'load_stop'
        when has_final and (unmanaged_trace or d2 = 'cancelled')
             and negative and not positive then 'unmanaged'
        when not has_final then 'final_missing'
        when d2 = 'none' then 'divergence'
        when positive and negative then 'conflicting'
        else 'partial'
      end as reason
    from flags
  ),
  labelled as (
    select *,
      case reason
        when 'pending' then 'pending'
        when 'stopped_early' then 'not_evaluable'
        when 'no_unforeseen' then 'not_evaluable'
        when 'favorable' then 'favorable'
        when 'load_stop' then 'unfavorable'
        when 'unmanaged' then 'unfavorable'
        else 'mixed' end as category
    from classified
  ),
  tally as (
    select
      count(*) filter (where category = 'favorable') as fav,
      count(*) filter (where category = 'unfavorable') as unfav,
      count(*) filter (where category = 'mixed') as mixed,
      count(*) filter (where category = 'not_evaluable') as not_eval,
      count(*) filter (where category = 'pending') as pending
    from labelled
  )
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'favorable', t.fav, 'unfavorable', t.unfav, 'mixed', t.mixed,
      'not_evaluable', t.not_eval, 'pending', t.pending),
    'withdrawn', (select count(*) from private.study_participants where withdrawn_at is not null),
    'evaluable', t.fav + t.unfav + t.mixed,
    'verdict', private.h1_verdict(t.fav, t.unfav, t.mixed),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'participant_code', c.participant_code,
        'category', c.category,
        'reason', c.reason,
        'needs_reading', c.e1_to_read and not c.has_final and not c.load_stop,
        'unforeseen', c.unforeseen,
        'adjustment_traced', c.adjust_trace,
        'c1', c.c1, 'c2a', c.c2a, 'd1', c.d1, 'd2', c.d2, 'd3', c.d3
      ) order by c.participant_code) from labelled c), '[]'::jsonb)
  ) into v_result
  from tally t;

  return v_result;
end;
$$;
revoke all on function public.admin_h1_classification() from public, anon, authenticated;
grant execute on function public.admin_h1_classification() to authenticated;

commit;
