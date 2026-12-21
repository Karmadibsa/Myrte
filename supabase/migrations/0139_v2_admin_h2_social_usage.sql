begin;

-- H2 : compte l'usage réel des sorties locales, des défis et du défi coopératif
-- (CDC V2 §7.2, KPI 3 ; décision d'Axel du 21/12/2026). La 0108 les renvoyait avec
-- trace_available = false parce que leurs tables n'existaient pas encore (0125-0130).
-- Utilisateur effectif : la personne a créé ou rejoint la sortie ou le défi et ne l'a
-- pas quitté. Une invitation sans réponse ou refusée ne compte pas.
-- Exposés : pour les défis entre amis, au moins un ami accepté (ou un défi accepté, qui
-- le suppose). Pour les sorties et le défi coopératif, être exposé veut dire avoir vu
-- l'onglet : rien ne l'enregistre, exposed reste donc null. Aucune donnée nouvelle n'est
-- collectée. Le reste de la fonction est repris de la 0108 sans changement.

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
  friends as (
    select distinct c.id
    from cohort c
    join public.friendships f
      on f.status = 'accepted'
     and c.user_id in (f.requester_user_id, f.addressee_user_id)
  ),
  outing_users as (
    select distinct c.id
    from cohort c join public.outing_participants op on op.user_id = c.user_id
  ),
  challenge_users as (
    select distinct c.id, ch.format = 'community' as is_community
    from cohort c
    join public.challenge_participants cp on cp.user_id = c.user_id and cp.status = 'accepted'
    join public.challenges ch on ch.id = cp.challenge_id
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
        'exposed', case m.key
          when 'circle' then (select count(*) from friends)
          when 'support' then (select count(*) from friends)
          when 'challenges' then (select count(*) from (
            select id from friends
            union select id from challenge_users where not is_community) e) end,
        'effective', case m.key
          when 'circle' then (select count(*) from friends)
          when 'support' then (select count(distinct id) from sos)
          when 'outings' then (select count(*) from outing_users)
          when 'challenges' then (select count(*) from challenge_users where not is_community)
          when 'community' then (select count(*) from challenge_users where is_community) end,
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

commit;
