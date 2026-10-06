begin;

create or replace function public.record_technical_event(
  p_severity text,
  p_source text,
  p_error_code text,
  p_app_version text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_id uuid;
  v_key text;
begin
  if coalesce(auth.role(),'')<>'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;

  if p_severity not in ('info','warning','error','critical') then
    raise exception 'invalid_severity' using errcode='23514';
  end if;

  if length(trim(coalesce(p_source,''))) not between 1 and 80 then
    raise exception 'invalid_source' using errcode='23514';
  end if;

  if length(trim(coalesce(p_error_code,''))) not between 1 and 120 then
    raise exception 'invalid_error_code' using errcode='23514';
  end if;

  if p_app_version is not null and length(p_app_version)>80 then
    raise exception 'invalid_app_version' using errcode='23514';
  end if;

  if jsonb_typeof(coalesce(p_metadata,'{}'::jsonb))<>'object' then
    raise exception 'invalid_metadata' using errcode='23514';
  end if;

  for v_key in
    select jsonb_object_keys(coalesce(p_metadata,'{}'::jsonb))
  loop
    if v_key not in ('stage','count','status_code') then
      raise exception 'technical_metadata_key_not_allowed' using errcode='23514';
    end if;
  end loop;

  if length(coalesce(p_metadata,'{}'::jsonb)::text)>1000 then
    raise exception 'technical_metadata_too_large' using errcode='23514';
  end if;

  insert into private.technical_events(
    severity,source,error_code,user_id,app_version,metadata
  ) values (
    p_severity,
    trim(p_source),
    trim(p_error_code),
    null,
    nullif(trim(coalesce(p_app_version,'')),''),
    coalesce(p_metadata,'{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.record_technical_event(text,text,text,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.record_technical_event(text,text,text,text,jsonb)
  to service_role;

create or replace function public.admin_recent_technical_events(
  p_limit integer default 50
)
returns table(
  event_id uuid,
  severity text,
  source text,
  error_code text,
  app_version text,
  occurred_at timestamptz,
  resolved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('technical_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  if p_limit<1 or p_limit>100 then
    raise exception 'invalid_limit' using errcode='23514';
  end if;

  return query
  select
    te.id,
    te.severity,
    te.source,
    te.error_code,
    te.app_version,
    te.occurred_at,
    te.resolved_at
  from private.technical_events te
  order by
    (te.resolved_at is null) desc,
    te.occurred_at desc,
    te.id
  limit p_limit;
end;
$$;

revoke all on function public.admin_recent_technical_events(integer)
  from public, anon, authenticated;
grant execute on function public.admin_recent_technical_events(integer)
  to authenticated;

create or replace function public.admin_resolve_technical_event(
  p_event_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_updated boolean;
begin
  if not private.has_active_admin_role('technical_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  update private.technical_events
  set resolved_at=coalesce(resolved_at,now())
  where id=p_event_id;

  v_updated:=found;

  if not v_updated then
    raise exception 'technical_event_not_found' using errcode='P0002';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,target_id
  ) values (
    auth.uid(),
    'technical_event_resolved',
    'technical_event',
    p_event_id::text
  );

  return true;
end;
$$;

revoke all on function public.admin_resolve_technical_event(uuid)
  from public, anon, authenticated;
grant execute on function public.admin_resolve_technical_event(uuid)
  to authenticated;

commit;
