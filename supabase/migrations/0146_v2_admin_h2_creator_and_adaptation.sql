begin;

-- H2 lue avec et sans le concepteur, et KPI 2 du CDC V2 §7.2 (adaptation, volume adapté,
-- replanification). Lecture seule, réservée au rôle researcher_admin, journalisée.

-- Comptes du concepteur : rôle chercheur, ou marqué depuis l'admin (0144).
create or replace function private.creator_accounts()
returns table (user_id uuid)
language sql
stable
security definer
set search_path = private, pg_catalog
as $$
  select r.user_id from private.admin_roles r where r.role = 'researcher_admin'
  union
  select sp.user_id from private.study_participants sp
  where sp.exclusion_kind = 'creator' and sp.user_id is not null
$$;
revoke all on function private.creator_accounts() from public, anon, authenticated;

-- Livrable 2 §3.3 : au moins 3 utilisateurs qui ont donné un avis, plus de la moitié aidés,
-- et aucune pression signalée.
create or replace function private.h2_reading(p_users bigint, p_helped bigint, p_pressure bigint)
returns text
language sql
immutable
set search_path = pg_catalog
as $$
  select case
    when p_users < 3 then 'too_few'
    when p_helped * 2 > p_users and p_pressure = 0 then 'encouraging'
    else 'not_encouraging' end
$$;
revoke all on function private.h2_reading(bigint, bigint, bigint) from public, anon, authenticated;

create or replace function public.admin_h2_mechanisms()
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
  values (auth.uid(), 'research_h2_mechanisms_viewed', 'study_cohort');

  with cohort as (
    select sp.id, sp.user_id
    from private.study_participants sp
    where sp.research_data_allowed and sp.withdrawn_at is null
  ),
  finals as (
    select c.id, r.answers
    from cohort c
    join private.study_questionnaire_responses r
      on r.study_participant_id = c.id and r.kind = 'final'
  ),
  mech(key, label) as (
    values ('circle', 'Cercle d’amis'), ('support', 'Coup de mou'),
           ('outings', 'Sorties locales'), ('challenges', 'Défis'),
           ('community', 'Défi coopératif global')
  ),
  creators as (select user_id from private.creator_accounts()),
  friends as (
    select c.id, bool_or(k.user_id is null) as without_creator
    from cohort c
    join public.friendships f
      on f.status = 'accepted'
     and c.user_id in (f.requester_user_id, f.addressee_user_id)
    left join creators k on k.user_id in (f.requester_user_id, f.addressee_user_id)
    group by c.id
  ),
  -- Une ligne par personne et par mécanisme utilisé. without_creator : l'usage existe encore
  -- si l'on retire ce que le concepteur a émis. Le défi coopératif est toujours ouvert depuis
  -- l'admin : il n'est pas retiré.
  uses as (
    select id, 'circle' as key, without_creator from friends
    union all
    select c.id, 'support', bool_or(exists(
        select 1 from public.support_request_recipients rr
        where rr.support_request_id = sr.id
          and rr.recipient_user_id not in (select user_id from creators)))
    from cohort c join public.support_requests sr on sr.requester_user_id = c.user_id
    group by c.id
    union all
    select c.id, 'outings', bool_or(o.organizer_user_id not in (select user_id from creators))
    from cohort c
    join public.outing_participants op on op.user_id = c.user_id
    join public.outings o on o.id = op.outing_id
    group by c.id
    union all
    select c.id, case when ch.format = 'community' then 'community' else 'challenges' end,
      bool_or(ch.format = 'community' or ch.creator_user_id is null
        or ch.creator_user_id not in (select user_id from creators))
    from cohort c
    join public.challenge_participants cp on cp.user_id = c.user_id and cp.status = 'accepted'
    join public.challenges ch on ch.id = cp.challenge_id
    group by c.id, 2
  ),
  exposure as (
    select m.key, f.id, f.without_creator
    from friends f, unnest(array['circle', 'support', 'challenges']) m(key)
    union all
    select key, id, without_creator from uses where key = 'challenges'
  ),
  exposed as (
    select key, count(distinct id) as n,
      count(distinct id) filter (where without_creator) as n_without
    from exposure group by key
  ),
  -- Lecture du Livrable 2 (§3.3), personne par personne, sur les bilans finaux.
  opinions as (
    select m.key, f.id, u.id is not null as used, coalesce(u.without_creator, false) as used_without,
      f.answers->'d4a'->>m.key as a, f.answers->'d4b'->>m.key as b,
      coalesce(f.answers->'d4_pressure' ? m.key, false) as pressure
    from mech m cross join finals f
    left join uses u on u.key = m.key and u.id = f.id
  ),
  readings as (
    select key,
      private.h2_reading(
        count(*) filter (where used and answered),
        count(*) filter (where used and helped),
        count(*) filter (where pressure)) as reading,
      private.h2_reading(
        count(*) filter (where used_without and answered),
        count(*) filter (where used_without and helped),
        count(*) filter (where pressure and (used_without or not used))) as reading_without
    from (select *,
        coalesce(a, 'unused') <> 'unused' or coalesce(b, 'unused') <> 'unused' as answered,
        coalesce(a = 'favorable' and b is distinct from 'unfavorable'
          or b = 'favorable' and a is distinct from 'unfavorable', false) as helped
      from opinions) o
    group by key
  ),
  sos as (
    select c.id, sr.id as request_id, sr.created_at,
      (select s.result_status::text
       from public.sessions s
       where s.user_id = c.user_id
         and s.origin = 'planned'
         and coalesce(s.planned_date::timestamptz, s.result_recorded_at)
             >= date_trunc('day', sr.created_at)
         and coalesce(s.planned_date::timestamptz, s.result_recorded_at)
             <  sr.created_at + interval '24 hours'
       order by coalesce(s.planned_date::timestamptz, s.result_recorded_at)
       limit 1) as final_state,
      exists(select 1 from public.sessions s
             where s.user_id = c.user_id and s.origin = 'planned'
               and coalesce(s.planned_date::timestamptz, s.result_recorded_at)
                   >= date_trunc('day', sr.created_at)
               and coalesce(s.planned_date::timestamptz, s.result_recorded_at)
                   < sr.created_at + interval '24 hours') as has_session
    from cohort c
    join public.support_requests sr on sr.requester_user_id = c.user_id
  )
  select jsonb_build_object(
    'cohort_size', (select count(*) from cohort),
    'final_questionnaires', (select count(*) from finals),
    'mechanisms', (
      select jsonb_agg(jsonb_build_object(
        'key', m.key,
        'label', m.label,
        'trace_available', true,
        'exposed', case when m.key in ('circle', 'support', 'challenges')
          then coalesce((select n from exposed e where e.key = m.key), 0) end,
        'exposed_without_creator', case when m.key in ('circle', 'support', 'challenges')
          then coalesce((select n_without from exposed e where e.key = m.key), 0) end,
        'effective', (select count(*) from uses u where u.key = m.key),
        'effective_without_creator',
          (select count(*) from uses u where u.key = m.key and u.without_creator),
        'reading', coalesce((select reading from readings r where r.key = m.key), 'too_few'),
        'reading_without_creator',
          coalesce((select reading_without from readings r where r.key = m.key), 'too_few'),
        'motivation', (select jsonb_object_agg(e, n) from (
          select e, count(*) filter (where f.answers->'d4a'->>m.key = e) as n
          from finals f, unnest(array['favorable','neutral','unfavorable','unused']) e
          group by e) x),
        'maintenance', (select jsonb_object_agg(e, n) from (
          select e, count(*) filter (where f.answers->'d4b'->>m.key = e) as n
          from finals f, unnest(array['favorable','neutral','unfavorable','unused']) e
          group by e) x),
        'pressure_reported', (select count(*) from finals f
          where f.answers->'d4_pressure' ? m.key)
      ) order by array_position(array['circle','support','outings','challenges','community'], m.key))
      from mech m
    ),
    'support_24h_link', jsonb_build_object(
      'requests', (select count(*) from sos),
      'no_session_in_window', (select count(*) from sos where not has_session),
      'by_final_state', coalesce((
        select jsonb_object_agg(coalesce(final_state, 'no_result'), n)
        from (select final_state, count(*) as n from sos
              where has_session group by final_state) q), '{}'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_h2_mechanisms() from public, anon, authenticated;
grant execute on function public.admin_h2_mechanisms() to authenticated;

-- KPI 2, sur les semaines terminées des 4 semaines de suivi. Même contrat actif que
-- admin_contract_adherence (0120). Donner un premier jour ou une première heure n'est pas
-- un report (private.is_real_move, 0144).
create or replace function public.admin_adaptation_metrics()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_result jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'research_adaptation_metrics_viewed', 'study_cohort');

  with weeks as (
    select sp.participant_code, sp.user_id, n + 1 as week_index,
      (private.study_j1(sp.enrolled_at) + 7 * n)::date as week_start
    from private.study_participants sp
    cross join generate_series(0, 3) n
    where sp.research_data_allowed and sp.withdrawn_at is null
      and private.study_j1(sp.enrolled_at) + 7 * n + 7 <= v_today
  ),
  planned as (
    select w.participant_code, w.week_index, s.result_status::text as status,
      s.actual_duration_minutes as minutes, s.actual_distance_meters as meters
    from weeks w
    join public.sessions s on s.user_id = w.user_id and s.origin = 'planned'
     and private.session_week_start(s.origin, s.planned_date, s.planned_week_start) = w.week_start
  ),
  -- R compte chaque séance dans sa semaine d'origine : un report de S4 vers S5 reste au
  -- dénominateur, sans être une réussite.
  replanned as (
    select w.participant_code, w.week_index, s.used_plan_b, m.moved_from is not null as moved,
      coalesce(s.result_status::text in
          ('completed_as_planned', 'completed_plus', 'completed_adapted')
        and s.result_recorded_at < ((w.week_start + 7)::timestamp at time zone 'Europe/Paris')
        and not private.left_its_week(s.id), false)
        as done_in_week
    from weeks w
    join public.sessions s on s.user_id = w.user_id and s.origin = 'planned'
    cross join lateral (select private.first_moved_from(s.id) as moved_from) m
    where w.week_start = coalesce(date_trunc('week', m.moved_from)::date,
      private.session_week_start(s.origin, s.planned_date, s.planned_week_start))
  ),
  per_week as (
    select w.participant_code, w.week_index,
      greatest(coalesce(wc.revised_count, x.planned) - x.rest, 0) as active_contract, x.*, r.*
    from weeks w
    left join public.weekly_contracts wc on wc.user_id = w.user_id and wc.week_start = w.week_start
    cross join lateral (
      select count(*) as planned,
        count(*) filter (where status = 'rest_decision') as rest,
        count(*) filter (where status = 'completed_adapted') as adapted,
        coalesce(sum(minutes) filter (where status = 'completed_adapted'), 0) as adapted_minutes,
        coalesce(sum(meters) filter (where status = 'completed_adapted'), 0) as adapted_meters
      from planned p
      where p.participant_code = w.participant_code and p.week_index = w.week_index
    ) x
    cross join lateral (
      select count(*) filter (where moved) as moved,
        count(*) filter (where moved and done_in_week) as moved_done,
        count(*) filter (where used_plan_b) as plan_b,
        count(*) filter (where used_plan_b and done_in_week) as plan_b_done
      from replanned p
      where p.participant_code = w.participant_code and p.week_index = w.week_index
    ) r
    where wc.user_id is not null or x.planned > 0 or r.moved > 0
  ),
  -- Une ligne par personne, puis la ligne de la cohorte (code absent).
  summed as (
    select participant_code, count(*) as weeks,
      sum(active_contract) as active_contract, sum(adapted) as adapted,
      sum(least(adapted, active_contract)) as adapted_capped,
      sum(adapted_minutes) as adapted_minutes, sum(adapted_meters) as adapted_meters,
      sum(moved) as moved, sum(moved_done) as moved_done,
      sum(plan_b) as plan_b, sum(plan_b_done) as plan_b_done
    from per_week group by grouping sets ((participant_code), ())
  ),
  shaped as (
    select participant_code, jsonb_build_object(
      'participant_code', participant_code, 'weeks', weeks,
      'active_contract', coalesce(active_contract, 0), 'adapted', coalesce(adapted, 0),
      'adapted_minutes', coalesce(adapted_minutes, 0),
      'adapted_meters', coalesce(adapted_meters, 0),
      'moved', coalesce(moved, 0), 'moved_done', coalesce(moved_done, 0),
      'plan_b', coalesce(plan_b, 0), 'plan_b_done', coalesce(plan_b_done, 0),
      'd_adapt', case when active_contract > 0
        then round(adapted_capped::numeric / active_contract, 4) end,
      'r_replan', case when moved > 0 then round(moved_done::numeric / moved, 4) end) as item
    from summed
  )
  select jsonb_build_object(
    'total', (select item - 'participant_code' from shaped where participant_code is null),
    'participants', coalesce((
      select jsonb_agg(item order by participant_code)
      from shaped where participant_code is not null), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_adaptation_metrics() from public, anon, authenticated;
grant execute on function public.admin_adaptation_metrics() to authenticated;

-- KPI 1 par contexte (CDC V2 §7.2) : « Avec qui ? » entre dans l'étude, décision d'Axel par
-- carte le 22/12/2026. Le contrat hebdomadaire est un nombre global : ici, le dénominateur est
-- le nombre de séances prévues dans chaque contexte, sans les repos choisis. Une séance sans
-- réponse compte à part (unknown), jamais comme « seul ». Aucun nom de proche n'est lu.
create or replace function public.admin_company_adherence()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_result jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'research_company_adherence_viewed', 'study_cohort');

  with weeks as (
    select sp.user_id, (private.study_j1(sp.enrolled_at) + 7 * n)::date as week_start
    from private.study_participants sp cross join generate_series(0, 3) n
    where sp.research_data_allowed and sp.withdrawn_at is null
      and private.study_j1(sp.enrolled_at) + 7 * n + 7 <= v_today
  ),
  planned as (
    select s.user_id, coalesce(s.company::text, 'unknown') as company,
      s.result_status::text as status
    from weeks w
    join public.sessions s on s.user_id = w.user_id and s.origin = 'planned'
     and private.session_week_start(s.origin, s.planned_date, s.planned_week_start) = w.week_start
    where s.result_status is distinct from 'rest_decision'
  )
  select jsonb_build_object('contexts', jsonb_agg(jsonb_build_object(
    'key', k.key, 'people', t.people, 'planned', t.planned, 'done', t.done,
    'rate', case when t.planned > 0 then round(t.done::numeric / t.planned, 4) end
  ) order by k.ord))
  into v_result
  from (values ('solo', 1), ('duo', 2), ('group', 3), ('unknown', 4)) k(key, ord)
  cross join lateral (
    select count(distinct user_id) as people, count(*) as planned,
      count(*) filter (where status in
        ('completed_as_planned', 'completed_plus', 'completed_adapted')) as done
    from planned p where p.company = k.key
  ) t;

  return v_result;
end;
$$;
revoke all on function public.admin_company_adherence() from public, anon, authenticated;
grant execute on function public.admin_company_adherence() to authenticated;

-- Livrable 2 §4 : « les interactions émises par ce compte restent marquées dans l'export ».
-- Des nombres seulement, jamais l'identité du compte.
create or replace function private.creator_interactions(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  with k as (select user_id from private.creator_accounts())
  select jsonb_build_object(
    'accepted_friendships_count', (select count(*) from public.friendships f
      where f.status = 'accepted' and p_user in (f.requester_user_id, f.addressee_user_id)
        and exists(select 1 from k where k.user_id <> p_user
                   and k.user_id in (f.requester_user_id, f.addressee_user_id))),
    'encouragements_received_count', (select count(*) from public.encouragements e
      where e.recipient_user_id = p_user and e.sender_user_id in (select user_id from k)),
    'support_requests_received_count', (select count(*)
      from public.support_request_recipients rr
      join public.support_requests sr on sr.id = rr.support_request_id
      where rr.recipient_user_id = p_user and sr.requester_user_id in (select user_id from k)),
    'support_responses_received_count', (select count(*)
      from public.support_requests sr
      join public.support_request_recipients rr on rr.support_request_id = sr.id
      where sr.requester_user_id = p_user and rr.responded_at is not null
        and rr.recipient_user_id in (select user_id from k)),
    'outings_joined_count', (select count(*) from public.outing_participants op
      join public.outings o on o.id = op.outing_id
      where op.user_id = p_user and o.organizer_user_id in (select user_id from k)),
    'challenges_joined_count', (select count(*) from public.challenge_participants cp
      join public.challenges ch on ch.id = cp.challenge_id
      where cp.user_id = p_user and cp.status = 'accepted' and ch.format <> 'community'
        and ch.creator_user_id in (select user_id from k)))
$$;
revoke all on function private.creator_interactions(uuid) from public, anon, authenticated;

do $patch$
declare
  v_anchor text := $a$'h2',jsonb_build_object($a$;
  v_old text := pg_get_functiondef('public.admin_export_research()'::regprocedure);
  v_new text := replace(v_old, v_anchor, v_anchor || $b$
          'from_creator',private.creator_interactions(sp.user_id),$b$);
begin
  if v_new = v_old then
    raise exception 'admin_export_research : point d''insertion introuvable (h2)';
  end if;
  v_old := v_new;
  v_new := replace(v_old, $a$'has_plan_b',s.plan_b_description is not null,$a$,
    $b$'company',s.company,
              'has_plan_b',s.plan_b_description is not null,$b$);
  if v_new = v_old then
    raise exception 'admin_export_research : point d''insertion introuvable (company)';
  end if;
  execute v_new;
end;
$patch$;

commit;
