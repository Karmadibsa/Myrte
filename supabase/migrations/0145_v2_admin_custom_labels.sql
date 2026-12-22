begin;

-- Étiquettes de séance et sports créés par les participants (CDC V2 §3 et §9.4), pour
-- observer les pratiques réelles et enrichir les choix par défaut.
-- Ces noms sont du texte libre : ils peuvent désigner un lieu ou une personne. Un nom n'est
-- renvoyé que si au moins 3 participants ont écrit le même (casse et espaces ignorés), sans
-- code participant. Les autres noms sont seulement comptés.
-- Seules les personnes consentantes et non retirées sont lues.
create or replace function public.admin_custom_labels()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  c_min_people constant integer := 3;
  v_result jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'research_custom_labels_viewed', 'study_cohort');

  with cohort as (
    select sp.user_id
    from private.study_participants sp
    where sp.research_data_allowed
      and sp.withdrawn_at is null
      and sp.consent_verified_at is not null
  ),
  entries as (
    select 'tags' as kind, t.user_id, t.label
    from cohort c join public.user_custom_tags t on t.user_id = c.user_id
    union all
    select 'sports', a.owner_user_id, a.label
    from cohort c join public.activity_types a on a.owner_user_id = c.user_id and not a.is_system
  ),
  grouped as (
    select kind, lower(regexp_replace(trim(label), '\s+', ' ', 'g')) as label,
      count(distinct user_id) as people
    from entries group by 1, 2
  )
  select jsonb_build_object(
    'min_people', c_min_people,
    'cohort_size', (select count(*) from cohort),
    'groups', (
      select jsonb_agg(jsonb_build_object(
        'kind', k.kind,
        'creators', (select count(distinct e.user_id) from entries e where e.kind = k.kind),
        'distinct_labels', (select count(*) from grouped g where g.kind = k.kind),
        'hidden_labels', (select count(*) from grouped g
                          where g.kind = k.kind and g.people < c_min_people),
        'labels', coalesce((
          select jsonb_agg(jsonb_build_object('label', g.label, 'people', g.people)
                           order by g.people desc, g.label)
          from grouped g where g.kind = k.kind and g.people >= c_min_people), '[]'::jsonb)
      ) order by k.ord)
      from (values ('tags', 1), ('sports', 2)) k(kind, ord))
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_custom_labels() from public, anon, authenticated;
grant execute on function public.admin_custom_labels() to authenticated;

commit;
