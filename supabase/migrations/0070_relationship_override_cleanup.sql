begin;

create or replace function private.clear_relationship_overrides(
  p_user_a uuid,
  p_user_b uuid
)
returns void
language plpgsql
security definer
set search_path = public, private
as $$
begin
  delete from public.close_friend_flags
  where (owner_user_id=p_user_a and friend_user_id=p_user_b)
     or (owner_user_id=p_user_b and friend_user_id=p_user_a);

  delete from public.sharing_person_overrides
  where (owner_user_id=p_user_a and viewer_user_id=p_user_b)
     or (owner_user_id=p_user_b and viewer_user_id=p_user_a);

  delete from public.session_sharing_overrides
  where (owner_user_id=p_user_a and viewer_user_id=p_user_b)
     or (owner_user_id=p_user_b and viewer_user_id=p_user_a);

  delete from public.notification_person_preferences
  where (user_id=p_user_a and source_user_id=p_user_b)
     or (user_id=p_user_b and source_user_id=p_user_a);

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now(),
      last_error_code='relationship_ended'
  where status='pending'
    and source_user_id is not null
    and (
      (user_id=p_user_a and source_user_id=p_user_b)
      or
      (user_id=p_user_b and source_user_id=p_user_a)
    )
    and category in (
      'friendship_action',
      'encouragement_received',
      'support_request_received'
    );
end;
$$;

revoke all on function private.clear_relationship_overrides(uuid,uuid)
  from public, anon, authenticated;

-- Clean legacy relationship-specific settings that could otherwise reactivate
-- after a future re-friend.
delete from public.close_friend_flags cf
where not exists(
  select 1
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(cf.owner_user_id,cf.friend_user_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(cf.owner_user_id,cf.friend_user_id)
    and f.status='accepted'
);

delete from public.sharing_person_overrides spo
where not exists(
  select 1
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(spo.owner_user_id,spo.viewer_user_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(spo.owner_user_id,spo.viewer_user_id)
    and f.status='accepted'
);

delete from public.session_sharing_overrides sso
where not exists(
  select 1
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(sso.owner_user_id,sso.viewer_user_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(sso.owner_user_id,sso.viewer_user_id)
    and f.status='accepted'
);

delete from public.notification_person_preferences npp
where not exists(
  select 1
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(npp.user_id,npp.source_user_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(npp.user_id,npp.source_user_id)
    and f.status='accepted'
);

create or replace function public.remove_friendship(
  p_friendship_id uuid
)
returns public.friendships
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_friendship public.friendships;
  v_other_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select *
  into v_friendship
  from public.friendships
  where id=p_friendship_id
    and status in ('pending','accepted','declined')
    and v_user_id in(requester_user_id,addressee_user_id)
  for update;

  if not found then
    raise exception 'friendship_not_found' using errcode='P0002';
  end if;

  v_other_id:=case
    when v_friendship.requester_user_id=v_user_id
      then v_friendship.addressee_user_id
    else v_friendship.requester_user_id
  end;

  update public.friendships
  set status='removed',
      ended_at=now()
  where id=p_friendship_id
  returning * into v_friendship;

  perform private.clear_relationship_overrides(v_user_id,v_other_id);

  return v_friendship;
end;
$$;

revoke all on function public.remove_friendship(uuid)
  from public, anon, authenticated;
grant execute on function public.remove_friendship(uuid)
  to authenticated;

create or replace function public.block_user(
  p_target_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_target_user_id=v_user_id then
    raise exception 'cannot_block_self' using errcode='23514';
  end if;

  insert into public.user_blocks(blocker_user_id,blocked_user_id)
  values(v_user_id,p_target_user_id)
  on conflict do nothing;

  update public.friendships
  set status='removed',
      ended_at=now()
  where least(requester_user_id,addressee_user_id)=least(v_user_id,p_target_user_id)
    and greatest(requester_user_id,addressee_user_id)=greatest(v_user_id,p_target_user_id)
    and status<>'removed';

  perform private.clear_relationship_overrides(v_user_id,p_target_user_id);

  return true;
end;
$$;

revoke all on function public.block_user(uuid)
  from public, anon, authenticated;
grant execute on function public.block_user(uuid)
  to authenticated;

commit;
