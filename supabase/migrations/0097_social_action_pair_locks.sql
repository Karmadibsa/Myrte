begin;

-- Encouragement and support creation used to inspect friendship state and block
-- state without taking the relationship-pair lock. A concurrent block could
-- therefore land between those checks, leaking relationship_blocked or letting
-- a social action cross the block boundary. Serialize them with block_user and
-- the other relationship-scoped mutations.

create or replace function public.send_encouragement_idempotent(
  p_recipient_user_id uuid,
  p_reaction_key text,
  p_session_id uuid,
  p_client_request_id uuid
)
returns public.encouragements
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_item public.encouragements;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_client_request_id is null then
    raise exception 'client_request_id_required' using errcode='23502';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_user_id::text||':'||p_client_request_id::text,6)
  );

  select *
  into v_item
  from public.encouragements e
  where e.sender_user_id=v_user_id
    and e.client_request_id=p_client_request_id;

  if found then
    if v_item.recipient_user_id is distinct from p_recipient_user_id
       or v_item.quick_reaction_key is distinct from p_reaction_key
       or v_item.session_id is distinct from p_session_id then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;
    return v_item;
  end if;

  if not exists(
    select 1
    from public.social_reaction_catalog r
    where r.key=p_reaction_key
      and r.active
  ) then
    raise exception 'invalid_reaction' using errcode='23514';
  end if;

  if p_recipient_user_id<>v_user_id then
    perform private.lock_relationship_pair(v_user_id,p_recipient_user_id);
  end if;

  if not exists(
    select 1
    from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_recipient_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_recipient_user_id)
      and f.status='accepted'
  ) then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;

  if exists(
    select 1
    from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=p_recipient_user_id)
       or (b.blocker_user_id=p_recipient_user_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  if p_session_id is not null
     and not public.resolve_social_permission(
       p_recipient_user_id,
       v_user_id,
       p_session_id,
       'completed_activity'
     ) then
    raise exception 'session_not_visible' using errcode='42501';
  end if;

  insert into public.encouragements(
    sender_user_id,
    recipient_user_id,
    session_id,
    quick_reaction_key,
    client_request_id
  ) values (
    v_user_id,
    p_recipient_user_id,
    p_session_id,
    p_reaction_key,
    p_client_request_id
  )
  returning * into v_item;

  if exists(
       select 1
       from public.notification_preferences np
       where np.user_id=p_recipient_user_id
         and np.category='encouragement_received'
         and np.enabled
     )
     and not exists(
       select 1
       from public.notification_person_preferences npp
       where npp.user_id=p_recipient_user_id
         and npp.source_user_id=v_user_id
         and npp.category='encouragement_received'
         and not npp.enabled
     ) then
    insert into private.notification_jobs(
      user_id,
      category,
      source_user_id,
      encouragement_id,
      due_at,
      idempotency_key
    ) values (
      p_recipient_user_id,
      'encouragement_received',
      v_user_id,
      v_item.id,
      now(),
      'encouragement:'||v_item.id::text
    )
    on conflict(idempotency_key) do nothing;
  end if;

  return v_item;
end;
$$;

revoke all on function public.send_encouragement_idempotent(uuid,text,uuid,uuid)
  from public, anon, authenticated;
grant execute on function public.send_encouragement_idempotent(uuid,text,uuid,uuid)
  to authenticated;

create or replace function public.create_support_request_idempotent(
  p_recipient_user_ids uuid[],
  p_client_request_id uuid
)
returns public.support_requests
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_recipient uuid;
  v_recipients uuid[];
  v_request public.support_requests;
  v_fingerprint text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_client_request_id is null then
    raise exception 'client_request_id_required' using errcode='23502';
  end if;

  if coalesce(array_length(p_recipient_user_ids,1),0)=0 then
    raise exception 'at_least_one_recipient_required' using errcode='23514';
  end if;

  if array_length(p_recipient_user_ids,1)
     <> (
       select count(distinct x)
       from unnest(p_recipient_user_ids) x
     ) then
    raise exception 'duplicate_recipient' using errcode='23514';
  end if;

  select array_agg(x order by x)
  into v_recipients
  from unnest(p_recipient_user_ids) x;

  v_fingerprint:=md5(array_to_string(v_recipients,','));

  perform pg_advisory_xact_lock(
    hashtextextended(v_user_id::text||':'||p_client_request_id::text,7)
  );

  select *
  into v_request
  from public.support_requests sr
  where sr.requester_user_id=v_user_id
    and sr.client_request_id=p_client_request_id;

  if found then
    if v_request.request_fingerprint is distinct from v_fingerprint then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;
    return v_request;
  end if;

  -- v_recipients is sorted, so multi-recipient requests acquire pair locks in a
  -- deterministic order and do not introduce lock-order inversions.
  foreach v_recipient in array v_recipients loop
    if v_recipient=v_user_id then
      raise exception 'cannot_request_self' using errcode='23514';
    end if;

    perform private.lock_relationship_pair(v_user_id,v_recipient);

    if not exists(
      select 1
      from public.friendships f
      where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,v_recipient)
        and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,v_recipient)
        and f.status='accepted'
    ) then
      raise exception 'accepted_friendship_required' using errcode='23514';
    end if;

    if not exists(
      select 1
      from public.close_friend_flags c
      where c.owner_user_id=v_user_id
        and c.friend_user_id=v_recipient
        and c.enabled
    ) then
      raise exception 'close_friend_required' using errcode='23514';
    end if;

    if exists(
      select 1
      from public.user_blocks b
      where (b.blocker_user_id=v_user_id and b.blocked_user_id=v_recipient)
         or (b.blocker_user_id=v_recipient and b.blocked_user_id=v_user_id)
    ) then
      raise exception 'relationship_blocked' using errcode='42501';
    end if;

    if not exists(
      select 1
      from public.notification_preferences n
      where n.user_id=v_recipient
        and n.category='support_request_received'
        and n.enabled
    ) then
      raise exception 'recipient_support_notifications_disabled' using errcode='42501';
    end if;

    if exists(
      select 1
      from public.notification_person_preferences n
      where n.user_id=v_recipient
        and n.source_user_id=v_user_id
        and n.category='support_request_received'
        and not n.enabled
    ) then
      raise exception 'recipient_disabled_support_from_sender' using errcode='42501';
    end if;
  end loop;

  insert into public.support_requests(
    requester_user_id,
    client_request_id,
    request_fingerprint
  ) values (
    v_user_id,
    p_client_request_id,
    v_fingerprint
  )
  returning * into v_request;

  insert into public.support_request_recipients(
    support_request_id,
    recipient_user_id
  )
  select v_request.id,x
  from unnest(v_recipients) x;

  insert into private.notification_jobs(
    user_id,
    category,
    source_user_id,
    support_request_id,
    due_at,
    idempotency_key
  )
  select
    x,
    'support_request_received',
    v_user_id,
    v_request.id,
    now(),
    'support-request:'||v_request.id::text||':'||x::text
  from unnest(v_recipients) x
  on conflict(idempotency_key) do nothing;

  return v_request;
end;
$$;

revoke all on function public.create_support_request_idempotent(uuid[],uuid)
  from public, anon, authenticated;
grant execute on function public.create_support_request_idempotent(uuid[],uuid)
  to authenticated;

commit;
