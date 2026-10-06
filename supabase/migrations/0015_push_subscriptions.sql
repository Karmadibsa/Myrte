begin;

-- Push subscriptions are mutated through RPCs so a client cannot attach an endpoint
-- to another account or silently reactivate a revoked endpoint by direct table writes.
revoke insert, update, delete on public.push_subscriptions from authenticated;
grant select on public.push_subscriptions to authenticated;

create or replace function public.register_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent_summary text default null
)
returns public.push_subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.push_subscriptions;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if length(trim(coalesce(p_endpoint,''))) < 20
     or length(trim(coalesce(p_p256dh,''))) < 10
     or length(trim(coalesce(p_auth,''))) < 5 then
    raise exception 'invalid_push_subscription' using errcode='23514';
  end if;

  insert into public.push_subscriptions(
    user_id,endpoint,p256dh,auth,user_agent_summary,last_validated_at,revoked_at
  ) values (
    v_user_id,trim(p_endpoint),trim(p_p256dh),trim(p_auth),left(nullif(trim(p_user_agent_summary),''),200),now(),null
  )
  on conflict(endpoint) do update set
    user_id=excluded.user_id,
    p256dh=excluded.p256dh,
    auth=excluded.auth,
    user_agent_summary=excluded.user_agent_summary,
    last_validated_at=now(),
    revoked_at=null
  where public.push_subscriptions.user_id=v_user_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'push_endpoint_owned_by_another_user' using errcode='42501';
  end if;
  return v_row;
end;
$$;
revoke all on function public.register_push_subscription(text,text,text,text) from public;
grant execute on function public.register_push_subscription(text,text,text,text) to authenticated;

create or replace function public.revoke_push_subscription(p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  update public.push_subscriptions
  set revoked_at=now()
  where user_id=v_user_id and endpoint=p_endpoint and revoked_at is null;
  return found;
end;
$$;
revoke all on function public.revoke_push_subscription(text) from public;
grant execute on function public.revoke_push_subscription(text) to authenticated;

create or replace function public.revoke_all_push_subscriptions()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  update public.push_subscriptions set revoked_at=now()
  where user_id=v_user_id and revoked_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.revoke_all_push_subscriptions() from public;
grant execute on function public.revoke_all_push_subscriptions() to authenticated;

commit;
