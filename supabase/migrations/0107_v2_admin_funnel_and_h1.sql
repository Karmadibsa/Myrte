begin;

-- Entonnoir de la Bêta (CDC V2 §7.2, KPI 4) et classement H1 à J28 (KPI 2,
-- Annexe E.2). Lecture seule, réservée au rôle researcher_admin, journalisée.
-- Cohorte : participants avec research_data_allowed, hors retrait de l'étude
-- (le compte du créateur est exclu en retirant research_data_allowed).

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
    select sp.id, sp.user_id, sp.enrolled_at::date as day0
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
           sp.enrolled_at::date as day0
    from private.study_participants sp
    where sp.research_data_allowed
  ),
  facts as (
    select c.id, c.participant_code, c.enrolled_at,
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
             and now() < enrolled_at + interval '28 days' then 'pending'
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

commit;
