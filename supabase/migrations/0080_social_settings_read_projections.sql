begin;

-- Browser clients only need the user's effective configuration values.
-- Keep owner/source UUIDs behind SECURITY DEFINER projections so future schema
-- additions cannot silently become browser-readable through select('*').

revoke select on public.sharing_presets from authenticated;
revoke select on public.sharing_person_overrides from authenticated;
revoke select on public.notification_person_preferences from authenticated;

create or replace function public.get_my_sharing_presets()
returns table(
  audience public.sharing_audience,
  permission_key public.sharing_permission_key,
  allowed boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  return query
  select sp.audience,sp.permission_key,sp.allowed
  from public.sharing_presets sp
  where sp.owner_user_id=v_user_id
  order by sp.permission_key,sp.audience;
end;
$$;

revoke all on function public.get_my_sharing_presets()
  from public, anon, authenticated;
grant execute on function public.get_my_sharing_presets()
  to authenticated;

create or replace function public.get_my_person_sharing_overrides(
  p_viewer_user_id uuid
)
returns table(
  permission_key public.sharing_permission_key,
  allowed boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_viewer_user_id=v_user_id then
    raise exception 'cannot_configure_self' using errcode='23514';
  end if;

  return query
  select spo.permission_key,spo.allowed
  from public.sharing_person_overrides spo
  where spo.owner_user_id=v_user_id
    and spo.viewer_user_id=p_viewer_user_id
  order by spo.permission_key;
end;
$$;

revoke all on function public.get_my_person_sharing_overrides(uuid)
  from public, anon, authenticated;
grant execute on function public.get_my_person_sharing_overrides(uuid)
  to authenticated;

create or replace function public.get_my_person_notification_preferences(
  p_source_user_id uuid
)
returns table(
  category public.notification_category,
  enabled boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_source_user_id=v_user_id then
    raise exception 'cannot_configure_self' using errcode='23514';
  end if;

  return query
  select npp.category,npp.enabled
  from public.notification_person_preferences npp
  where npp.user_id=v_user_id
    and npp.source_user_id=p_source_user_id
  order by npp.category;
end;
$$;

revoke all on function public.get_my_person_notification_preferences(uuid)
  from public, anon, authenticated;
grant execute on function public.get_my_person_notification_preferences(uuid)
  to authenticated;

commit;
