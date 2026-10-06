begin;

-- Sharing defaults are mutated through one RPC so the group-level invariant
-- "close friends see at least what friends see" cannot be bypassed by a modified client.
revoke insert, update, delete on public.sharing_presets from authenticated;

create or replace function public.set_sharing_preset(
  p_audience public.sharing_audience,
  p_permission_key public.sharing_permission_key,
  p_allowed boolean
)
returns public.sharing_presets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.sharing_presets;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;

  if p_audience='close_friend' and not p_allowed and exists(
    select 1 from public.sharing_presets p
    where p.owner_user_id=v_user_id and p.audience='friend'
      and p.permission_key=p_permission_key and p.allowed
  ) then
    raise exception 'close_friend_preset_cannot_be_less_than_friend' using errcode='23514';
  end if;

  insert into public.sharing_presets(owner_user_id,audience,permission_key,allowed)
  values(v_user_id,p_audience,p_permission_key,p_allowed)
  on conflict(owner_user_id,audience,permission_key)
  do update set allowed=excluded.allowed
  returning * into v_row;

  if p_audience='friend' and p_allowed then
    insert into public.sharing_presets(owner_user_id,audience,permission_key,allowed)
    values(v_user_id,'close_friend',p_permission_key,true)
    on conflict(owner_user_id,audience,permission_key)
    do update set allowed=true;
  end if;

  return v_row;
end;
$$;
revoke all on function public.set_sharing_preset(public.sharing_audience,public.sharing_permission_key,boolean) from public;
grant execute on function public.set_sharing_preset(public.sharing_audience,public.sharing_permission_key,boolean) to authenticated;

-- A neutral Circle read model. It exposes only the current user's relationship
-- and whether *they* classified the other person as close friend.
create or replace function public.get_circle_relationships()
returns table(
  friendship_id uuid,
  other_user_id uuid,
  display_name text,
  social_handle text,
  relationship_status text,
  request_direction text,
  is_close_friend boolean,
  can_request_support boolean,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    f.id,
    case when f.requester_user_id=auth.uid() then f.addressee_user_id else f.requester_user_id end,
    p.display_name,
    p.social_handle,
    f.status::text,
    case
      when f.status='pending' and f.requester_user_id=auth.uid() then 'outgoing'
      when f.status='pending' and f.addressee_user_id=auth.uid() then 'incoming'
      else 'none'
    end,
    coalesce(cf.enabled,false),
    f.status='accepted'
      and coalesce(cf.enabled,false)
      and coalesce(np.enabled,false)
      and coalesce(npp.enabled,true)
      and not exists(
        select 1 from public.user_blocks b
        where (b.blocker_user_id=auth.uid() and b.blocked_user_id=p.user_id)
           or (b.blocker_user_id=p.user_id and b.blocked_user_id=auth.uid())
      ),
    f.updated_at
  from public.friendships f
  join public.profiles p on p.user_id=(case when f.requester_user_id=auth.uid() then f.addressee_user_id else f.requester_user_id end)
  left join public.close_friend_flags cf on cf.owner_user_id=auth.uid() and cf.friend_user_id=p.user_id
  left join public.notification_preferences np on np.user_id=p.user_id and np.category='support_request_received'
  left join public.notification_person_preferences npp on npp.user_id=p.user_id and npp.source_user_id=auth.uid() and npp.category='support_request_received'
  where auth.uid() is not null
    and auth.uid() in(f.requester_user_id,f.addressee_user_id)
    and f.status in('pending','accepted')
    and not exists(
      select 1 from public.user_blocks b
      where (b.blocker_user_id=auth.uid() and b.blocked_user_id=p.user_id)
         or (b.blocker_user_id=p.user_id and b.blocked_user_id=auth.uid())
    )
  order by case f.status when 'pending' then 0 else 1 end, f.updated_at desc;
$$;
revoke all on function public.get_circle_relationships() from public;
grant execute on function public.get_circle_relationships() to authenticated;


create or replace function public.get_effective_sharing_for_person(p_viewer_user_id uuid)
returns table(permission_key text, allowed boolean)
language sql
stable
security definer
set search_path = public
as $$
  select e::text, public.resolve_social_permission(auth.uid(),p_viewer_user_id,null,e)
  from unnest(enum_range(null::public.sharing_permission_key)) e
  where auth.uid() is not null
    and exists(
      select 1 from public.friendships f
      where least(f.requester_user_id,f.addressee_user_id)=least(auth.uid(),p_viewer_user_id)
        and greatest(f.requester_user_id,f.addressee_user_id)=greatest(auth.uid(),p_viewer_user_id)
        and f.status='accepted'
    )
    and not exists(
      select 1 from public.user_blocks b
      where (b.blocker_user_id=auth.uid() and b.blocked_user_id=p_viewer_user_id)
         or (b.blocker_user_id=p_viewer_user_id and b.blocked_user_id=auth.uid())
    );
$$;
revoke all on function public.get_effective_sharing_for_person(uuid) from public;
grant execute on function public.get_effective_sharing_for_person(uuid) to authenticated;

-- Support requests are reserved for people the requester explicitly classified
-- as close friends. Recipient notification consent remains an independent gate.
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
    if not exists(select 1 from public.close_friend_flags c
      where c.owner_user_id=v_user_id and c.friend_user_id=v_recipient and c.enabled) then
      raise exception 'close_friend_required' using errcode='23514';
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

create or replace function public.get_support_request_inbox(p_limit integer default 20)
returns table(
  support_request_id uuid,
  requester_user_id uuid,
  requester_display_name text,
  created_at timestamptz,
  closed_at timestamptz,
  response_reaction_key text,
  responded_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select sr.id,sr.requester_user_id,p.display_name,sr.created_at,sr.closed_at,
         rr.response_reaction_key,rr.responded_at
  from public.support_request_recipients rr
  join public.support_requests sr on sr.id=rr.support_request_id
  join public.profiles p on p.user_id=sr.requester_user_id
  where rr.recipient_user_id=auth.uid()
    and not exists(
      select 1 from public.user_blocks b
      where (b.blocker_user_id=auth.uid() and b.blocked_user_id=sr.requester_user_id)
         or (b.blocker_user_id=sr.requester_user_id and b.blocked_user_id=auth.uid())
    )
  order by sr.created_at desc
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;
revoke all on function public.get_support_request_inbox(integer) from public;
grant execute on function public.get_support_request_inbox(integer) to authenticated;

create or replace function public.get_encouragement_inbox(p_limit integer default 20)
returns table(
  encouragement_id uuid,
  sender_user_id uuid,
  sender_display_name text,
  session_id uuid,
  reaction_key text,
  created_at timestamptz,
  read_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select e.id,e.sender_user_id,p.display_name,e.session_id,e.quick_reaction_key,e.created_at,e.read_at
  from public.encouragements e
  join public.profiles p on p.user_id=e.sender_user_id
  where e.recipient_user_id=auth.uid()
    and not exists(
      select 1 from public.user_blocks b
      where (b.blocker_user_id=auth.uid() and b.blocked_user_id=e.sender_user_id)
         or (b.blocker_user_id=e.sender_user_id and b.blocked_user_id=auth.uid())
    )
  order by e.created_at desc
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;
revoke all on function public.get_encouragement_inbox(integer) from public;
grant execute on function public.get_encouragement_inbox(integer) to authenticated;

-- Participant-facing study projection. No admin notes, no other participants.
create or replace function public.get_my_study_context()
returns table(
  participant_code text,
  study_version text,
  app_version_at_entry text,
  enrolled_at timestamptz,
  consent_verified_at timestamptz,
  research_data_allowed boolean,
  withdrawn_at timestamptz,
  study_completed_at timestamptz
)
language sql
stable
security definer
set search_path = private, public
as $$
  select sp.participant_code,sp.study_version,sp.app_version_at_entry,sp.enrolled_at,
         sp.consent_verified_at,sp.research_data_allowed,sp.withdrawn_at,sp.study_completed_at
  from private.study_participants sp
  where sp.user_id=auth.uid() and auth.uid() is not null;
$$;
revoke all on function public.get_my_study_context() from public;
grant execute on function public.get_my_study_context() to authenticated;

create or replace function public.get_my_study_actions()
returns table(
  action_id uuid,
  action_type text,
  due_at timestamptz,
  status text,
  external_url text,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = private, public
as $$
  select sa.id,sa.action_type::text,sa.due_at,sa.status::text,sa.external_url,sa.completed_at
  from private.study_actions sa
  join private.study_participants sp on sp.id=sa.study_participant_id
  where sp.user_id=auth.uid() and auth.uid() is not null
  order by case sa.status when 'available' then 0 when 'upcoming' then 1 else 2 end,
           sa.due_at nulls last,sa.created_at;
$$;
revoke all on function public.get_my_study_actions() from public;
grant execute on function public.get_my_study_actions() to authenticated;


create or replace function public.admin_participant_list()
returns table(
  participant_code text,
  study_version text,
  enrolled_at timestamptz,
  consent_verified_at timestamptz,
  withdrawn_at timestamptz,
  study_completed_at timestamptz,
  research_data_allowed boolean
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;
  return query
  select sp.participant_code,sp.study_version,sp.enrolled_at,sp.consent_verified_at,
         sp.withdrawn_at,sp.study_completed_at,sp.research_data_allowed
  from private.study_participants sp
  order by sp.participant_code;
end;
$$;
revoke all on function public.admin_participant_list() from public;
grant execute on function public.admin_participant_list() to authenticated;

commit;
