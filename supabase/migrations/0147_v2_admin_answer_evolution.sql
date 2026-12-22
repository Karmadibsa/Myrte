begin;

-- KPI 5 du CDC V2 §7.2 : évolution des réponses J0, J14, J28 et J42+ (volets A et B, scores
-- C et D). Seules les notes chiffrées sortent : aucun texte libre, aucun intitulé d'objectif,
-- aucune valeur d'objectif (le poids n'est pas dans les questionnaires et n'y entre pas).
create or replace function public.admin_answer_evolution()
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
  values (auth.uid(), 'research_answer_evolution_viewed', 'study_cohort');

  with latest as (
    -- J42, J56… : le dernier point de suivi de chaque personne.
    select distinct on (sp.id, r.kind) sp.participant_code,
      case r.kind when 'initial' then 'J0' when 'mid' then 'J14'
        when 'final' then 'J28' else 'J42' end as milestone,
      r.answers
    from private.study_participants sp
    join private.study_questionnaire_responses r on r.study_participant_id = sp.id
    where sp.research_data_allowed and sp.withdrawn_at is null
      and r.kind in ('initial', 'mid', 'final', 'followup')
    order by sp.id, r.kind, r.study_day desc, r.submitted_at desc
  ),
  notes as (
    select l.participant_code, l.milestone, a.key as item, (a.value #>> '{}')::numeric as value
    from latest l cross join lateral jsonb_each(l.answers) a
    where jsonb_typeof(a.value) = 'number'
      and a.key in ('a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'c1', 'c2a', 'c2b', 'c4', 'd1')
    union all
    -- Une note par personne : la moyenne de ses objectifs, puis de ses mécanismes utilisés.
    select l.participant_code, l.milestone, k.item, avg((v.value #>> '{}')::numeric)
    from latest l
    cross join (values ('goal_scores', 'b_goals'), ('c3', 'c3')) k(key, item)
    cross join lateral jsonb_each(
      case when jsonb_typeof(l.answers->k.key) = 'object' then l.answers->k.key else '{}' end) v
    where jsonb_typeof(v.value) = 'number'
    group by l.participant_code, l.milestone, k.item
  )
  select jsonb_build_object('answers', coalesce(jsonb_agg(jsonb_build_object(
    'participant_code', participant_code, 'milestone', milestone,
    'item', item, 'value', round(value, 2)
  ) order by item, participant_code, milestone), '[]'::jsonb))
  into v_result from notes;

  return v_result;
end;
$$;
revoke all on function public.admin_answer_evolution() from public, anon, authenticated;
grant execute on function public.admin_answer_evolution() to authenticated;

commit;
