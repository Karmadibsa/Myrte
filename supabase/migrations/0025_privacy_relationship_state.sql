begin;

grant select on public.sharing_person_overrides to authenticated;
revoke insert, update, delete on public.sharing_person_overrides from authenticated;

grant select on public.session_sharing_overrides to authenticated;
revoke insert, update, delete on public.session_sharing_overrides from authenticated;

create or replace function public.set_person_sharing_override(
  p_viewer_user_id uuid,
  p_permission_key public.sharing_permission_key,
  p_allowed boolean
)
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
  if p_viewer_user_id=v_user_id then
    raise exception 'cannot_override_self' using errcode='23514';
  end if;
  if not exists(
    select 1 from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_viewer_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_viewer_user_id)
      and f.status='accepted'
  ) then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;
  if exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=p_viewer_user_id)
       or (b.blocker_user_id=p_viewer_user_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  insert into public.sharing_person_overrides(
    owner_user_id,viewer_user_id,permission_key,allowed
  ) values (
    v_user_id,p_viewer_user_id,p_permission_key,p_allowed
  )
  on conflict(owner_user_id,viewer_user_id,permission_key)
  do update set allowed=excluded.allowed;

  return true;
end;
$$;
revoke all on function public.set_person_sharing_override(uuid,public.sharing_permission_key,boolean)
  from public, anon, authenticated;
grant execute on function public.set_person_sharing_override(uuid,public.sharing_permission_key,boolean)
  to authenticated;

create or replace function public.clear_person_sharing_override(
  p_viewer_user_id uuid,
  p_permission_key public.sharing_permission_key
)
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

  delete from public.sharing_person_overrides
  where owner_user_id=v_user_id
    and viewer_user_id=p_viewer_user_id
    and permission_key=p_permission_key;

  return found;
end;
$$;
revoke all on function public.clear_person_sharing_override(uuid,public.sharing_permission_key)
  from public, anon, authenticated;
grant execute on function public.clear_person_sharing_override(uuid,public.sharing_permission_key)
  to authenticated;

create or replace function public.set_session_sharing_override(
  p_session_id uuid,
  p_viewer_user_id uuid,
  p_permission_key public.sharing_permission_key,
  p_allowed boolean
)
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
  if p_viewer_user_id=v_user_id then
    raise exception 'cannot_override_self' using errcode='23514';
  end if;
  if not exists(
    select 1 from public.sessions s
    where s.id=p_session_id and s.user_id=v_user_id
  ) then
    raise exception 'session_not_found' using errcode='P0002';
  end if;
  if not exists(
    select 1 from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_viewer_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_viewer_user_id)
      and f.status='accepted'
  ) then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;
  if exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=p_viewer_user_id)
       or (b.blocker_user_id=p_viewer_user_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  insert into public.session_sharing_overrides(
    session_id,owner_user_id,viewer_user_id,permission_key,allowed
  ) values (
    p_session_id,v_user_id,p_viewer_user_id,p_permission_key,p_allowed
  )
  on conflict(session_id,viewer_user_id,permission_key)
  do update set allowed=excluded.allowed;

  return true;
end;
$$;
revoke all on function public.set_session_sharing_override(uuid,uuid,public.sharing_permission_key,boolean)
  from public, anon, authenticated;
grant execute on function public.set_session_sharing_override(uuid,uuid,public.sharing_permission_key,boolean)
  to authenticated;

create or replace function public.clear_session_sharing_override(
  p_session_id uuid,
  p_viewer_user_id uuid,
  p_permission_key public.sharing_permission_key
)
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

  delete from public.session_sharing_overrides
  where session_id=p_session_id
    and owner_user_id=v_user_id
    and viewer_user_id=p_viewer_user_id
    and permission_key=p_permission_key;

  return found;
end;
$$;
revoke all on function public.clear_session_sharing_override(uuid,uuid,public.sharing_permission_key)
  from public, anon, authenticated;
grant execute on function public.clear_session_sharing_override(uuid,uuid,public.sharing_permission_key)
  to authenticated;

create or replace function private.clear_relationship_scoped_state(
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
      or (user_id=p_user_b and source_user_id=p_user_a)
    );
end;
$$;
revoke all on function private.clear_relationship_scoped_state(uuid,uuid)
  from public, anon, authenticated;

create or replace function public.remove_friendship(p_friendship_id uuid)
returns public.friendships
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_friendship public.friendships;
  v_other_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select * into v_friendship
  from public.friendships
  where id=p_friendship_id
    and status in ('pending','accepted','declined')
    and v_user_id in (requester_user_id,addressee_user_id)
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

  perform private.clear_relationship_scoped_state(v_user_id,v_other_id);
  return v_friendship;
end;
$$;
revoke all on function public.remove_friendship(uuid) from public, anon, authenticated;
grant execute on function public.remove_friendship(uuid) to authenticated;

create or replace function public.block_user(p_target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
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

  perform private.clear_relationship_scoped_state(v_user_id,p_target_user_id);
  return true;
end;
$$;
revoke all on function public.block_user(uuid) from public, anon, authenticated;
grant execute on function public.block_user(uuid) to authenticated;

commit;
