begin;

-- Conservation de la liste d'attente (TR-07, durée à valider par Axel) : une adresse
-- est supprimée N jours après l'e-mail d'ouverture (notified_at). N est un
-- paramètre (30 par défaut). La purge est appelée par un worker serveur
-- (service_role), jamais par un utilisateur.

alter table private.platform_settings
  add column waitlist_retention_days integer not null default 30
    check (waitlist_retention_days between 1 and 365);

create or replace function public.purge_waitlist()
returns integer
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_days integer;
  v_deleted integer;
begin
  select waitlist_retention_days into v_days from private.platform_settings;
  v_days := coalesce(v_days, 30);
  delete from private.waitlist_entries
   where notified_at is not null
     and notified_at < now() - make_interval(days => v_days);
  get diagnostics v_deleted = row_count;
  if v_deleted > 0 then
    insert into private.admin_audit_log(admin_user_id, action_type, target_type, metadata)
    values (null, 'waitlist_purged', 'waitlist',
            jsonb_build_object('deleted', v_deleted, 'retention_days', v_days));
  end if;
  return v_deleted;
end;
$$;
revoke all on function public.purge_waitlist() from public, anon, authenticated;
grant execute on function public.purge_waitlist() to service_role;

create or replace function public.admin_set_waitlist_retention(p_days integer)
returns integer
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_days is null or p_days not between 1 and 365 then
    raise exception 'invalid_retention_days' using errcode = '22023';
  end if;
  update private.platform_settings set waitlist_retention_days = p_days, updated_at = now();
  insert into private.admin_audit_log(admin_user_id, action_type, target_type, metadata)
  values (auth.uid(), 'waitlist_retention_changed', 'platform_settings',
          jsonb_build_object('days', p_days));
  return p_days;
end;
$$;
revoke all on function public.admin_set_waitlist_retention(integer) from public, anon;
grant execute on function public.admin_set_waitlist_retention(integer) to authenticated;

commit;
