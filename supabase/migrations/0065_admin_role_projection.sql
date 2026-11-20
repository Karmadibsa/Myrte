begin;

create or replace function public.get_my_admin_roles()
returns setof text
language sql
stable
security definer
set search_path = public, private
as $$
  select ar.role::text
  from private.admin_roles ar
  where ar.user_id=auth.uid()
    and ar.active
    and ar.revoked_at is null
    and (auth.jwt()->>'aal')='aal2';
$$;

revoke all on function public.get_my_admin_roles()
  from public, anon, authenticated;
grant execute on function public.get_my_admin_roles()
  to authenticated;

commit;
