begin;

create or replace function public.respond_friendship(
  p_friendship_id uuid,
  p_accept boolean
)
returns public.friendships
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_friendship public.friendships;
  v_requester_user_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select f.requester_user_id
  into v_requester_user_id
  from public.friendships f
  where f.id=p_friendship_id
    and f.addressee_user_id=v_user_id
    and f.status='pending';

  if not found then
    raise exception 'friendship_not_actionable' using errcode='P0002';
  end if;

  perform private.lock_relationship_pair(v_user_id,v_requester_user_id);

  update public.friendships
  set status=case
        when p_accept then 'accepted'::public.friendship_status
        else 'declined'::public.friendship_status
      end,
      responded_at=now(),
      ended_at=case when p_accept then null else now() end
  where id=p_friendship_id
    and requester_user_id=v_requester_user_id
    and addressee_user_id=v_user_id
    and status='pending'
  returning * into v_friendship;

  if not found then
    raise exception 'friendship_not_actionable' using errcode='P0002';
  end if;

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now(),
      last_error_code='friendship_responded'
  where friendship_id=p_friendship_id
    and category='friendship_action'
    and user_id=v_user_id
    and status='pending';

  return v_friendship;
end;
$$;

revoke all on function public.respond_friendship(uuid,boolean)
  from public, anon, authenticated;
grant execute on function public.respond_friendship(uuid,boolean)
  to authenticated;

create or replace function public.unblock_user(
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
    raise exception 'cannot_unblock_self' using errcode='23514';
  end if;

  perform private.lock_relationship_pair(v_user_id,p_target_user_id);

  delete from public.user_blocks
  where blocker_user_id=v_user_id
    and blocked_user_id=p_target_user_id;

  return found;
end;
$$;

revoke all on function public.unblock_user(uuid)
  from public, anon, authenticated;
grant execute on function public.unblock_user(uuid)
  to authenticated;

commit;
