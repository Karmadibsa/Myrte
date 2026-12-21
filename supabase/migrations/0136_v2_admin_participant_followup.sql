begin;

-- Suivi des questionnaires par participant (admin chercheur) : quel questionnaire est
-- reçu, ouvert, manqué ou à venir, pour savoir qui suivre. Fenêtres reprises à
-- l'identique de private.study_due_questionnaire (migration 0121), jalons comptés
-- depuis J1 (premier lundi du suivi). Aucune réponse, aucune trace d'activité et aucune
-- date de passage n'est renvoyée. Seules les personnes dont le consentement est vérifié,
-- dont les données de recherche sont autorisées et qui ne se sont pas retirées figurent.
-- J42 est le premier point du suivi à 14 jours, celui que montre déjà l'entonnoir.

create or replace function public.admin_participant_followup()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_result jsonb;
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_collection_end date;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'research_participant_followup_viewed', 'study_cohort');

  select s.collection_ends_on into v_collection_end from private.study_settings s;

  with cohort as (
    select sp.id, sp.participant_code, sp.pause_started_on, sp.pause_returned_on,
           (sp.enrolled_at at time zone 'Europe/Paris')::date as enrolled_on,
           private.study_j1(sp.enrolled_at) as j1
    from private.study_participants sp
    where sp.research_data_allowed
      and sp.withdrawn_at is null
      and sp.consent_verified_at is not null
  ),
  slots(key, slot) as (values ('J0', 0), ('J14', 14), ('J28', 28), ('J42', 42)),
  windows as (
    select c.*, s.key, s.slot,
      case when s.slot = 0 then c.enrolled_on else c.j1 + s.slot - 1 end as opens_on,
      case when s.slot = 0 then c.j1 + 12 else c.j1 + s.slot + 3 end as base_until
    from cohort c cross join slots s
  ),
  extended as (
    select w.*,
      least(
        -- Une pause non répondue prolonge le jalon qu'elle recouvre, sans déborder
        -- sur le jalon suivant.
        case when w.pause_started_on is not null
              and w.pause_returned_on <= w.base_until
              and w.pause_returned_on + 4 > w.base_until
          then least(w.pause_returned_on + 4, w.j1 + w.slot + 12)
          else w.base_until end,
        v_collection_end) as closes_on
    from windows w
  ),
  stated as (
    select e.participant_code, e.j1, e.slot, e.key, e.opens_on, e.closes_on,
      case
        when exists(select 1 from private.study_questionnaire_responses r
                    where r.study_participant_id = e.id and r.milestone = e.key) then 'received'
        when e.opens_on > v_collection_end then 'not_planned'
        when v_today < e.opens_on then 'upcoming'
        when v_today <= e.closes_on then 'open'
        else 'missed'
      end as state
    from extended e
  )
  select jsonb_build_object(
    'as_of', v_today,
    'participants', coalesce(jsonb_agg(p.item order by p.participant_code), '[]'::jsonb)
  ) into v_result
  from (
    select s.participant_code,
      jsonb_build_object(
        'participant_code', s.participant_code,
        'j1', s.j1,
        -- Numéro du jour de suivi : 1 le jour de J1, 0 ou moins avant.
        'study_day', v_today - s.j1 + 1,
        'milestones', jsonb_agg(jsonb_build_object(
          'key', s.key, 'state', s.state,
          'opens_on', s.opens_on, 'closes_on', s.closes_on) order by s.slot)
      ) as item
    from stated s
    group by s.participant_code, s.j1
  ) p;

  return v_result;
end;
$$;
revoke all on function public.admin_participant_followup() from public, anon, authenticated;
grant execute on function public.admin_participant_followup() to authenticated;

commit;
