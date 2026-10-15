begin;

-- Schema validation only: no product-level quotas or cooldowns are introduced.
-- Expiry bounds already existed; NULL must not bypass them.
create or replace function public.create_friend_invite(
  p_expires_hours integer default 168
)
returns table(token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public, private, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_token text;
  v_expires_at timestamptz;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if p_expires_hours is null or p_expires_hours < 1 or p_expires_hours > 168 then
    raise exception 'invalid_invite_expiry' using errcode='23514';
  end if;

  v_token := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  v_expires_at := now() + make_interval(hours => p_expires_hours);

  insert into private.invite_tokens(creator_user_id,token_hash,expires_at,max_uses)
  values(v_user_id,private.hash_invite_token(v_token),v_expires_at,1);

  return query select v_token,v_expires_at;
end;
$$;
revoke all on function public.create_friend_invite(integer) from public;
grant execute on function public.create_friend_invite(integer) to authenticated;


-- Keep the latest privacy and pair-lock semantics from 0096 unchanged,
-- adding only input validation before hashing an untrusted token.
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
  -- Exactly match the 64-character lowercase hex token issued by create_friend_invite.
  -- Reject oversized or malformed input *before* running SHA-256.
  if not coalesce(trim(p_token) ~ '^[0-9a-f]{64}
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
, false) then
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
