begin;

-- Une séance à venir dont la personne a précisé les étiquettes ou le dénivelé (0152) est une
-- séance modifiée : changer son créneau de semaine-type ne la remplace plus. Seule la condition
-- sur `session_details` s'ajoute à la version de 0143.
create or replace function private.release_routine_slot(p_user uuid, p_slot uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_from date := private.routine_first_week(p_user);
  v_ids uuid[];
begin
  select coalesce(array_agg(s.id), '{}') into v_ids
  from private.routine_slot_weeks l
  join public.sessions s on s.id = l.session_id
  where l.slot_id = p_slot and l.week_start >= v_from
    and s.user_id = p_user and s.result_status is null
    and s.updated_at = l.session_updated_at
    and not exists (
      select 1 from public.session_details d where d.session_id = s.id and not d.from_routine);
  delete from private.routine_slot_weeks l where l.slot_id = p_slot and l.session_id = any(v_ids);
  delete from public.sessions s where s.id = any(v_ids);
  -- Semaine d'inscription : préparer sa Semaine-Type ne doit pas figer le contrat.
  delete from public.weekly_contracts c
  where c.user_id = p_user and c.week_start = v_from and c.frozen_at = now()
    and not c.revised_manual;
end;
$$;
revoke all on function private.release_routine_slot(uuid,uuid) from public, anon, authenticated;

commit;
