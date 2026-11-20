begin;

create or replace function public.get_my_session_sharing_overrides(
  p_session_id uuid
)
returns table(
  viewer_user_id uuid,
  viewer_display_name text,
  permission_key public.sharing_permission_key,
  allowed boolean,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if not exists(
    select 1
    from public.sessions s
    where s.id=p_session_id
      and s.user_id=v_user_id
  ) then
    raise exception 'session_not_found' using errcode='P0002';
  end if;

  return query
  select
    x.viewer_user_id,
    p.display_name,
    x.permission_key,
    x.allowed,
    x.updated_at
  from public.session_sharing_overrides x
  join public.profiles p
    on p.user_id=x.viewer_user_id
  where x.session_id=p_session_id
    and x.owner_user_id=v_user_id
  order by p.display_name, x.permission_key;
end;
$$;

revoke all on function public.get_my_session_sharing_overrides(uuid)
  from public, anon, authenticated;
grant execute on function public.get_my_session_sharing_overrides(uuid)
  to authenticated;

commit;
