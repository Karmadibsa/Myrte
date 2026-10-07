begin;

create or replace function public.get_my_blocked_users()
returns table(
  blocked_user_id uuid,
  display_name text,
  blocked_at timestamptz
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

  return query
  select
    b.blocked_user_id,
    p.display_name,
    b.created_at
  from public.user_blocks b
  join public.profiles p
    on p.user_id=b.blocked_user_id
  where b.blocker_user_id=v_user_id
  order by b.created_at desc, b.blocked_user_id;
end;
$$;

revoke all on function public.get_my_blocked_users()
  from public, anon, authenticated;
grant execute on function public.get_my_blocked_users()
  to authenticated;

commit;
