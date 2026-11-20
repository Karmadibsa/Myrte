begin;

revoke select on public.push_subscriptions from authenticated;

create or replace function public.get_my_push_subscriptions()
returns table(
  subscription_id uuid,
  endpoint text,
  user_agent_summary text,
  created_at timestamptz,
  last_validated_at timestamptz,
  revoked_at timestamptz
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
  select
    ps.id,
    ps.endpoint,
    ps.user_agent_summary,
    ps.created_at,
    ps.last_validated_at,
    ps.revoked_at
  from public.push_subscriptions ps
  where ps.user_id=v_user_id
  order by ps.created_at desc,ps.id;
end;
$$;

revoke all on function public.get_my_push_subscriptions()
  from public, anon, authenticated;
grant execute on function public.get_my_push_subscriptions()
  to authenticated;

commit;
