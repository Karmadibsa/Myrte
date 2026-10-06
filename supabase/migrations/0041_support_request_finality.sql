begin;

create or replace function public.respond_support_request(
  p_support_request_id uuid,
  p_reaction_key text
)
returns public.support_request_recipients
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_response public.support_request_recipients;
  v_existing public.support_request_recipients;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if not exists(
    select 1
    from public.social_reaction_catalog r
    where r.key=p_reaction_key and r.active
  ) then
    raise exception 'invalid_reaction' using errcode='23514';
  end if;

  select rr.* into v_existing
  from public.support_request_recipients rr
  join public.support_requests sr on sr.id=rr.support_request_id
  where rr.support_request_id=p_support_request_id
    and rr.recipient_user_id=v_user_id
  for update;

  if not found then
    raise exception 'support_request_not_found' using errcode='P0002';
  end if;

  if v_existing.responded_at is not null then
    if v_existing.response_reaction_key=p_reaction_key then
      return v_existing;
    end if;
    raise exception 'support_request_already_responded' using errcode='23514';
  end if;

  if exists(
    select 1
    from public.support_requests sr
    where sr.id=p_support_request_id
      and sr.closed_at is not null
  ) then
    raise exception 'support_request_closed' using errcode='23514';
  end if;

  update public.support_request_recipients
  set response_reaction_key=p_reaction_key,
      responded_at=now()
  where support_request_id=p_support_request_id
    and recipient_user_id=v_user_id
    and responded_at is null
  returning * into v_response;

  if not found then
    raise exception 'support_request_not_actionable' using errcode='P0002';
  end if;

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now(),
      last_error_code='support_request_responded'
  where user_id=v_user_id
    and category='support_request_received'
    and support_request_id=p_support_request_id
    and status='pending';

  return v_response;
end;
$$;

revoke all on function public.respond_support_request(uuid,text)
  from public, anon, authenticated;
grant execute on function public.respond_support_request(uuid,text)
  to authenticated;

create or replace function public.close_support_request(
  p_support_request_id uuid
)
returns public.support_requests
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_request public.support_requests;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  update public.support_requests
  set closed_at=coalesce(closed_at,now())
  where id=p_support_request_id
    and requester_user_id=v_user_id
  returning * into v_request;

  if not found then
    raise exception 'support_request_not_found' using errcode='P0002';
  end if;

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now(),
      last_error_code='support_request_closed'
  where category='support_request_received'
    and support_request_id=p_support_request_id
    and status='pending';

  return v_request;
end;
$$;

revoke all on function public.close_support_request(uuid)
  from public, anon, authenticated;
grant execute on function public.close_support_request(uuid)
  to authenticated;

commit;
