begin;

-- 1. Comptes du concepteur et de test hors statistiques (Livrable 2, critères d'exclusion et
-- Annexe E.2 ; protocole §2). Toutes les lectures de l'étude filtrent déjà sur
-- research_data_allowed, mais rien ne le retirait à ces comptes.
alter table private.study_participants
  add column exclusion_kind text check (exclusion_kind in ('creator', 'test'));

create or replace function private.apply_statistics_exclusion()
returns trigger
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
begin
  -- Un chercheur, même ancien, ne compte jamais dans sa propre étude.
  if exists(select 1 from private.admin_roles r
            where r.user_id = new.user_id and r.role = 'researcher_admin') then
    new.exclusion_kind := 'creator';
  end if;
  if new.exclusion_kind is not null then
    new.research_data_allowed := false;
  end if;
  return new;
end;
$$;
revoke all on function private.apply_statistics_exclusion() from public, anon, authenticated;

create trigger study_participants_statistics_exclusion
before insert or update of user_id, exclusion_kind, research_data_allowed
on private.study_participants
for each row execute function private.apply_statistics_exclusion();

create or replace function private.exclude_new_researcher()
returns trigger
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
begin
  if new.role = 'researcher_admin' then
    update private.study_participants set exclusion_kind = 'creator' where user_id = new.user_id;
  end if;
  return null;
end;
$$;
revoke all on function private.exclude_new_researcher() from public, anon, authenticated;

create trigger admin_roles_exclude_researcher
after insert or update of user_id, role on private.admin_roles
for each row execute function private.exclude_new_researcher();

update private.study_participants sp set exclusion_kind = 'creator'
where exists(select 1 from private.admin_roles r
             where r.user_id = sp.user_id and r.role = 'researcher_admin');

-- Compte personnel du concepteur (sans rôle) et comptes de test : le chercheur les marque.
create or replace function public.admin_statistics_exclusion(p_participant_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'kind', sp.exclusion_kind,
      'automatic', exists(select 1 from private.admin_roles r
                          where r.user_id = sp.user_id and r.role = 'researcher_admin'))
    from private.study_participants sp where sp.participant_code = p_participant_code);
end;
$$;
revoke all on function public.admin_statistics_exclusion(text) from public, anon, authenticated;
grant execute on function public.admin_statistics_exclusion(text) to authenticated;

-- p_kind null remet le compte dans les statistiques. Chaque changement est journalisé.
create or replace function public.admin_set_statistics_exclusion(
  p_participant_code text, p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare
  v_before text;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_kind is not null and p_kind not in ('creator', 'test') then
    raise exception 'invalid_exclusion_kind' using errcode = '22023';
  end if;
  select exclusion_kind into v_before from private.study_participants
  where participant_code = p_participant_code for update;
  if not found then
    raise exception 'participant_not_found' using errcode = 'P0002';
  end if;

  if v_before is distinct from p_kind then
    update private.study_participants
    set exclusion_kind = p_kind, research_data_allowed = (p_kind is null)
    where participant_code = p_participant_code;
    insert into private.admin_audit_log(admin_user_id, action_type, target_type, target_id, metadata)
    values (auth.uid(), 'research_statistics_exclusion_changed', 'study_participant',
      p_participant_code, jsonb_build_object('before', v_before, 'after', p_kind));
  end if;
  return public.admin_statistics_exclusion(p_participant_code);
end;
$$;
revoke all on function public.admin_set_statistics_exclusion(text, text) from public, anon, authenticated;
grant execute on function public.admin_set_statistics_exclusion(text, text) to authenticated;

-- 2. Classement H1 aligné sur l'Annexe E.2 du Livrable 2. Corrige la version 0122 :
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
--  9. les personnes retirées de l'étude sortent du classement et sont comptées à part ;
-- 10. donner un jour ou une heure pour la première fois n'est ni un imprévu ni un
--     ajustement : la « Banque de la semaine » (CDC V2 §3) est faite pour ça, et le Sankey
--     ne compte déjà que les vrais reports.
-- Inchangé : la définition large de l'imprévu (décision d'Axel du 18/12/2026).
-- Le motif E1 « ne convenait pas » avec un commentaire n'est pas interprété : le dossier
-- est signalé (needs_reading), car le Livrable 2 demande de lire ce commentaire.

create or replace function private.is_real_move(e public.session_planning_events)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select e.event_type = 'moved_to_unscheduled'
    or (e.event_type = 'rescheduled'
      and not (e.previous_time is null and e.new_date is not distinct from e.previous_date))
$$;
revoke all on function private.is_real_move(public.session_planning_events)
  from public, anon, authenticated;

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
                    where e.session_id = s.id and private.is_real_move(e)) as moved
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
    'withdrawn', (select count(*) from private.study_participants
      where withdrawn_at is not null and exclusion_kind is null),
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

-- La colonne « Reports » de la trame hebdomadaire suit la même définition. Seule cette
-- condition change dans la version de 0141.
do $patch$
declare
  v_old text := pg_get_functiondef('public.admin_h1_weekly_metrics(date)'::regprocedure);
  v_new text := replace(v_old, $a$e.event_type<>'created'$a$, 'private.is_real_move(e)');
begin
  if v_new = v_old then
    raise exception 'admin_h1_weekly_metrics : condition introuvable';
  end if;
  execute v_new;
end;
$patch$;

commit;
