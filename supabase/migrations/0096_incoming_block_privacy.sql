begin;

create or replace function public.request_friendship_by_handle(p_social_handle text)
returns public.friendships
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_id uuid;
  v_friendship public.friendships;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select p.user_id into v_target_id
  from public.profiles p
  where lower(p.social_handle)=lower(trim(p_social_handle));

  if v_target_id is null then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;
  if v_target_id=v_user_id then
    raise exception 'cannot_friend_self' using errcode='23514';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(
      least(v_user_id,v_target_id)::text || ':' ||
      greatest(v_user_id,v_target_id)::text,
      13
    )
  );

  if exists(
    select 1
    from public.user_blocks b
    where b.blocker_user_id=v_user_id
      and b.blocked_user_id=v_target_id
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  if exists(
    select 1
    from public.user_blocks b
    where b.blocker_user_id=v_target_id
      and b.blocked_user_id=v_user_id
  ) then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;

  select * into v_friendship
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,v_target_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,v_target_id)
  for update;

  if found then
    if v_friendship.status='accepted' then
      return v_friendship;
    elsif v_friendship.status<>'pending' then
      update public.friendships
      set requester_user_id=v_user_id,
          addressee_user_id=v_target_id,
          status='pending',
          responded_at=null,
          ended_at=null
      where id=v_friendship.id
      returning * into v_friendship;
    end if;
  else
    insert into public.friendships(requester_user_id,addressee_user_id,status)
    values(v_user_id,v_target_id,'pending')
    returning * into v_friendship;
  end if;

  if v_friendship.status='pending'
     and v_friendship.requester_user_id=v_user_id
     and exists(
       select 1 from public.notification_preferences np
       where np.user_id=v_friendship.addressee_user_id
         and np.category='friendship_action'
         and np.enabled
     ) then
    insert into private.notification_jobs(
      user_id,category,source_user_id,friendship_id,due_at,idempotency_key
    ) values (
      v_friendship.addressee_user_id,
      'friendship_action',
      v_friendship.requester_user_id,
      v_friendship.id,
      now(),
      'friendship-action:'||v_friendship.id::text||':'||v_friendship.updated_at::text
    )
    on conflict(idempotency_key) do nothing;
  end if;

  return v_friendship;
end;
$$;

revoke all on function public.request_friendship_by_handle(text)
  from public, anon, authenticated;
grant execute on function public.request_friendship_by_handle(text)
  to authenticated;

create or replace function public.accept_friend_invite(p_token text)
returns public.friendships
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_invite private.invite_tokens;
  v_friendship public.friendships;
  v_hash text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if length(trim(coalesce(p_token,''))) < 32 then
    raise exception 'invalid_invite' using errcode='P0002';
  end if;

  v_hash := private.hash_invite_token(trim(p_token));

  select * into v_invite
  from private.invite_tokens
  where token_hash=v_hash
  for update;

  if not found
     or v_invite.revoked_at is not null
     or v_invite.expires_at <= now()
     or v_invite.used_count >= v_invite.max_uses then
    raise exception 'invite_unavailable' using errcode='P0002';
  end if;
  if v_invite.creator_user_id=v_user_id then
    raise exception 'cannot_accept_own_invite' using errcode='23514';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(
      least(v_user_id,v_invite.creator_user_id)::text || ':' ||
      greatest(v_user_id,v_invite.creator_user_id)::text,
      13
    )
  );

  if exists(
    select 1
    from public.user_blocks b
    where b.blocker_user_id=v_user_id
      and b.blocked_user_id=v_invite.creator_user_id
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  if exists(
    select 1
    from public.user_blocks b
    where b.blocker_user_id=v_invite.creator_user_id
      and b.blocked_user_id=v_user_id
  ) then
    raise exception 'invite_unavailable' using errcode='P0002';
  end if;

  select * into v_friendship
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(v_invite.creator_user_id,v_user_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_invite.creator_user_id,v_user_id)
  for update;

  if found then
    if v_friendship.status <> 'accepted' then
      update public.friendships
      set requester_user_id=v_invite.creator_user_id,
          addressee_user_id=v_user_id,
          status='accepted',
          responded_at=now(),
          ended_at=null
      where id=v_friendship.id
      returning * into v_friendship;
    end if;
  else
    insert into public.friendships(
      requester_user_id,addressee_user_id,status,responded_at
    )
    values(
      v_invite.creator_user_id,v_user_id,'accepted',now()
    )
    returning * into v_friendship;
  end if;

  update private.invite_tokens
  set used_count=used_count+1
  where id=v_invite.id;

  return v_friendship;
end;
$$;

revoke all on function public.accept_friend_invite(text)
  from public, anon, authenticated;
grant execute on function public.accept_friend_invite(text)
  to authenticated;

commit;
