begin;

alter table public.push_subscriptions
  add constraint push_subscriptions_endpoint_shape
    check (
      length(endpoint) between 20 and 4096
      and endpoint like 'https://%'
      and endpoint !~ '[[:space:][:cntrl:]]'
    ),
  add constraint push_subscriptions_p256dh_length
    check (length(p256dh) between 10 and 512),
  add constraint push_subscriptions_auth_length
    check (length(auth) between 5 and 512),
  add constraint push_subscriptions_user_agent_summary_length
    check (
      user_agent_summary is null
      or length(user_agent_summary)<=200
    );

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
  v_user_id uuid:=auth.uid();
  v_endpoint text:=trim(coalesce(p_endpoint,''));
  v_p256dh text:=trim(coalesce(p_p256dh,''));
  v_auth text:=trim(coalesce(p_auth,''));
  v_row public.push_subscriptions;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if length(v_endpoint) not between 20 and 4096
     or v_endpoint not like 'https://%'
     or v_endpoint ~ '[[:space:][:cntrl:]]'
     or length(v_p256dh) not between 10 and 512
     or length(v_auth) not between 5 and 512 then
    raise exception 'invalid_push_subscription' using errcode='23514';
  end if;

  insert into public.push_subscriptions(
    user_id,endpoint,p256dh,auth,user_agent_summary,last_validated_at,revoked_at
  ) values (
    v_user_id,
    v_endpoint,
    v_p256dh,
    v_auth,
    left(nullif(trim(p_user_agent_summary),''),200),
    now(),
    null
  )
  on conflict(endpoint) do update set
    user_id=excluded.user_id,
    p256dh=excluded.p256dh,
    auth=excluded.auth,
    user_agent_summary=excluded.user_agent_summary,
    last_validated_at=now(),
    revoked_at=null
  where public.push_subscriptions.user_id=v_user_id
     or public.push_subscriptions.revoked_at is not null
  returning * into v_row;

  if v_row.id is null then
    raise exception 'push_endpoint_owned_by_another_user' using errcode='42501';
  end if;

  return v_row;
end;
$$;

revoke all on function public.register_push_subscription(text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.register_push_subscription(text,text,text,text)
  to authenticated;

commit;
