begin;

create or replace function public.create_support_request(p_recipient_user_ids uuid[])
returns public.support_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_recipient uuid;
  v_request public.support_requests;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if coalesce(array_length(p_recipient_user_ids,1),0)=0 then
    raise exception 'at_least_one_recipient_required' using errcode='23514';
  end if;
  if array_length(p_recipient_user_ids,1) <> (select count(distinct x) from unnest(p_recipient_user_ids) x) then
    raise exception 'duplicate_recipient' using errcode='23514';
  end if;

  foreach v_recipient in array p_recipient_user_ids loop
    if v_recipient=v_user_id then raise exception 'cannot_request_self' using errcode='23514'; end if;
    if not exists(select 1 from public.friendships f where
        least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,v_recipient)
        and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,v_recipient)
        and f.status='accepted') then
      raise exception 'accepted_friendship_required' using errcode='23514';
    end if;
    if exists(select 1 from public.user_blocks b where
        (b.blocker_user_id=v_user_id and b.blocked_user_id=v_recipient)
        or (b.blocker_user_id=v_recipient and b.blocked_user_id=v_user_id)) then
      raise exception 'relationship_blocked' using errcode='42501';
    end if;
    if not exists(select 1 from public.notification_preferences n
      where n.user_id=v_recipient and n.category='support_request_received' and n.enabled) then
      raise exception 'recipient_support_notifications_disabled' using errcode='42501';
    end if;
    if exists(select 1 from public.notification_person_preferences n
      where n.user_id=v_recipient and n.source_user_id=v_user_id
        and n.category='support_request_received' and not n.enabled) then
      raise exception 'recipient_disabled_support_from_sender' using errcode='42501';
    end if;
  end loop;

  insert into public.support_requests(requester_user_id)
  values(v_user_id) returning * into v_request;

  insert into public.support_request_recipients(support_request_id,recipient_user_id)
  select v_request.id, x from unnest(p_recipient_user_ids) x;

  return v_request;
end;
$$;
revoke all on function public.create_support_request(uuid[]) from public;
grant execute on function public.create_support_request(uuid[]) to authenticated;

create or replace function public.respond_support_request(
  p_support_request_id uuid,
  p_reaction_key text
)
returns public.support_request_recipients
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_response public.support_request_recipients;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if not exists(select 1 from public.social_reaction_catalog r where r.key=p_reaction_key and r.active) then
    raise exception 'invalid_reaction' using errcode='23514';
  end if;
  update public.support_request_recipients
  set response_reaction_key=p_reaction_key, responded_at=now()
  where support_request_id=p_support_request_id and recipient_user_id=v_user_id
  returning * into v_response;
  if not found then raise exception 'support_request_not_found' using errcode='P0002'; end if;
  return v_response;
end;
$$;
revoke all on function public.respond_support_request(uuid,text) from public;
grant execute on function public.respond_support_request(uuid,text) to authenticated;

create or replace function public.close_support_request(p_support_request_id uuid)
returns public.support_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_request public.support_requests;
begin
  update public.support_requests set closed_at=coalesce(closed_at,now())
  where id=p_support_request_id and requester_user_id=v_user_id
  returning * into v_request;
  if not found then raise exception 'support_request_not_found' using errcode='P0002'; end if;
  return v_request;
end;
$$;
revoke all on function public.close_support_request(uuid) from public;
grant execute on function public.close_support_request(uuid) to authenticated;

commit;
