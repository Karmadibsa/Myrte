begin;

-- Per-person notification overrides only make sense for social events with a
-- sender. Keep the table from accumulating meaningless overrides for reminders.
alter table public.notification_person_preferences
  add constraint notification_person_preferences_social_category
  check (category in ('encouragement_received','support_request_received')),
  add constraint notification_person_preferences_not_self
  check (user_id <> source_user_id);

-- Social notification jobs keep server-side references only. The Push payload
-- remains category + internal route; names, reactions and free text never leave
-- the database as notification content.
alter table private.notification_jobs
  add column source_user_id uuid references auth.users(id) on delete cascade,
  add column friendship_id uuid references public.friendships(id) on delete cascade,
  add column encouragement_id uuid references public.encouragements(id) on delete cascade,
  add column support_request_id uuid references public.support_requests(id) on delete cascade,
  add constraint notification_jobs_source_not_self
    check (source_user_id is null or source_user_id <> user_id),
  add constraint notification_jobs_social_shape check (
    (category <> 'friendship_action'
      or (source_user_id is not null and friendship_id is not null))
    and
    (category <> 'encouragement_received'
      or (source_user_id is not null and encouragement_id is not null))
    and
    (category <> 'support_request_received'
      or (source_user_id is not null and support_request_id is not null))
  );

create index notification_jobs_social_source_idx
  on private.notification_jobs(user_id,source_user_id,category)
  where source_user_id is not null;
create index notification_jobs_friendship_idx
  on private.notification_jobs(friendship_id)
  where friendship_id is not null;
create index notification_jobs_encouragement_idx
  on private.notification_jobs(encouragement_id)
  where encouragement_id is not null;
create index notification_jobs_support_request_idx
  on private.notification_jobs(support_request_id)
  where support_request_id is not null;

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
  if exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=v_target_id)
       or (b.blocker_user_id=v_target_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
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

  -- Only the requester creates the actionable Push. A reverse lookup of an
  -- already-pending request must not manufacture a notification to oneself.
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
revoke all on function public.request_friendship_by_handle(text) from public, anon, authenticated;
grant execute on function public.request_friendship_by_handle(text) to authenticated;

create or replace function public.send_encouragement(
  p_recipient_user_id uuid,
  p_reaction_key text,
  p_session_id uuid default null
)
returns public.encouragements
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_item public.encouragements;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if not exists(
    select 1 from public.social_reaction_catalog r
    where r.key=p_reaction_key and r.active
  ) then
    raise exception 'invalid_reaction' using errcode='23514';
  end if;
  if not exists(
    select 1 from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_recipient_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_recipient_user_id)
      and f.status='accepted'
  ) then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;
  if exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=p_recipient_user_id)
       or (b.blocker_user_id=p_recipient_user_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;
  if p_session_id is not null
     and not public.resolve_social_permission(
       p_recipient_user_id,v_user_id,p_session_id,'completed_activity'
     ) then
    raise exception 'session_not_visible' using errcode='42501';
  end if;

  insert into public.encouragements(
    sender_user_id,recipient_user_id,session_id,quick_reaction_key
  ) values (
    v_user_id,p_recipient_user_id,p_session_id,p_reaction_key
  )
  returning * into v_item;

  if exists(
       select 1 from public.notification_preferences np
       where np.user_id=p_recipient_user_id
         and np.category='encouragement_received'
         and np.enabled
     )
     and not exists(
       select 1 from public.notification_person_preferences npp
       where npp.user_id=p_recipient_user_id
         and npp.source_user_id=v_user_id
         and npp.category='encouragement_received'
         and not npp.enabled
     ) then
    insert into private.notification_jobs(
      user_id,category,source_user_id,encouragement_id,due_at,idempotency_key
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
revoke all on function public.send_encouragement(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.send_encouragement(uuid,text,uuid) to authenticated;

create or replace function public.create_support_request(p_recipient_user_ids uuid[])
returns public.support_requests
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_recipient uuid;
  v_request public.support_requests;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if coalesce(array_length(p_recipient_user_ids,1),0)=0 then
    raise exception 'at_least_one_recipient_required' using errcode='23514';
  end if;
  if array_length(p_recipient_user_ids,1)
     <> (select count(distinct x) from unnest(p_recipient_user_ids) x) then
    raise exception 'duplicate_recipient' using errcode='23514';
  end if;

  foreach v_recipient in array p_recipient_user_ids loop
    if v_recipient=v_user_id then
      raise exception 'cannot_request_self' using errcode='23514';
    end if;
    if not exists(
      select 1 from public.friendships f
      where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,v_recipient)
        and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,v_recipient)
        and f.status='accepted'
    ) then
      raise exception 'accepted_friendship_required' using errcode='23514';
    end if;
    if not exists(
      select 1 from public.close_friend_flags c
      where c.owner_user_id=v_user_id
        and c.friend_user_id=v_recipient
        and c.enabled
    ) then
      raise exception 'close_friend_required' using errcode='23514';
    end if;
    if exists(
      select 1 from public.user_blocks b
      where (b.blocker_user_id=v_user_id and b.blocked_user_id=v_recipient)
         or (b.blocker_user_id=v_recipient and b.blocked_user_id=v_user_id)
    ) then
      raise exception 'relationship_blocked' using errcode='42501';
    end if;
    if not exists(
      select 1 from public.notification_preferences n
      where n.user_id=v_recipient
        and n.category='support_request_received'
        and n.enabled
    ) then
      raise exception 'recipient_support_notifications_disabled' using errcode='42501';
    end if;
    if exists(
      select 1 from public.notification_person_preferences n
      where n.user_id=v_recipient
        and n.source_user_id=v_user_id
        and n.category='support_request_received'
        and not n.enabled
    ) then
      raise exception 'recipient_disabled_support_from_sender' using errcode='42501';
    end if;
  end loop;

  insert into public.support_requests(requester_user_id)
  values(v_user_id)
  returning * into v_request;

  insert into public.support_request_recipients(
    support_request_id,recipient_user_id
  )
  select v_request.id,x
  from unnest(p_recipient_user_ids) x;

  insert into private.notification_jobs(
    user_id,category,source_user_id,support_request_id,due_at,idempotency_key
  )
  select
    x,
    'support_request_received',
    v_user_id,
    v_request.id,
    now(),
    'support-request:'||v_request.id::text||':'||x::text
  from unnest(p_recipient_user_ids) x
  on conflict(idempotency_key) do nothing;

  return v_request;
end;
$$;
revoke all on function public.create_support_request(uuid[]) from public, anon, authenticated;
grant execute on function public.create_support_request(uuid[]) to authenticated;

create or replace function public.notification_job_still_deliverable(
  p_job_id uuid,
  p_claim_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_job private.notification_jobs;
  v_allowed_at timestamptz;
  v_current_session_at timestamptz;
begin
  if coalesce(auth.role(),'')<>'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;

  select * into v_job
  from private.notification_jobs
  where id=p_job_id
    and status='processing'
    and claim_token=p_claim_token
  for update;

  if not found then return false; end if;

  if not exists(
    select 1 from public.notification_preferences p
    where p.user_id=v_job.user_id
      and p.category=v_job.category
      and p.enabled
  ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='preference_disabled_after_claim'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.source_user_id is not null and exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=v_job.user_id and b.blocked_user_id=v_job.source_user_id)
       or (b.blocker_user_id=v_job.source_user_id and b.blocked_user_id=v_job.user_id)
  ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='social_relationship_blocked'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category in ('encouragement_received','support_request_received')
     and exists(
       select 1 from public.notification_person_preferences npp
       where npp.user_id=v_job.user_id
         and npp.source_user_id=v_job.source_user_id
         and npp.category=v_job.category
         and not npp.enabled
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='person_notification_disabled_after_claim'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='friendship_action'
     and not exists(
       select 1 from public.friendships f
       where f.id=v_job.friendship_id
         and f.requester_user_id=v_job.source_user_id
         and f.addressee_user_id=v_job.user_id
         and f.status='pending'
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='friendship_action_no_longer_pending'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='encouragement_received'
     and (
       not exists(
         select 1 from public.encouragements e
         where e.id=v_job.encouragement_id
           and e.sender_user_id=v_job.source_user_id
           and e.recipient_user_id=v_job.user_id
       )
       or not exists(
         select 1 from public.friendships f
         where least(f.requester_user_id,f.addressee_user_id)
                 =least(v_job.source_user_id,v_job.user_id)
           and greatest(f.requester_user_id,f.addressee_user_id)
                 =greatest(v_job.source_user_id,v_job.user_id)
           and f.status='accepted'
       )
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='encouragement_relationship_changed'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='support_request_received'
     and (
       not exists(
         select 1
         from public.support_requests sr
         join public.support_request_recipients rr
           on rr.support_request_id=sr.id
         where sr.id=v_job.support_request_id
           and sr.requester_user_id=v_job.source_user_id
           and rr.recipient_user_id=v_job.user_id
           and sr.closed_at is null
           and rr.responded_at is null
       )
       or not exists(
         select 1 from public.friendships f
         where least(f.requester_user_id,f.addressee_user_id)
                 =least(v_job.source_user_id,v_job.user_id)
           and greatest(f.requester_user_id,f.addressee_user_id)
                 =greatest(v_job.source_user_id,v_job.user_id)
           and f.status='accepted'
       )
       or not exists(
         select 1 from public.close_friend_flags cf
         where cf.owner_user_id=v_job.source_user_id
           and cf.friend_user_id=v_job.user_id
           and cf.enabled
       )
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='support_request_no_longer_actionable'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='session_reminder' then
    select (s.planned_date+s.planned_time)
             at time zone coalesce(p.timezone,'Europe/Paris')
    into v_current_session_at
    from public.sessions s
    join public.profiles p on p.user_id=s.user_id
    where s.id=v_job.session_id
      and s.user_id=v_job.user_id
      and s.origin='planned'
      and s.result_status is null
      and s.planning_precision='datetime';

    if v_current_session_at is null
       or v_current_session_at<=now()
       or v_job.session_scheduled_for is distinct from v_current_session_at then
      update private.notification_jobs
      set status='cancelled',
          cancelled_at=now(),
          claim_token=null,
          claimed_at=null,
          last_error_code='session_schedule_changed'
      where id=v_job.id and claim_token=p_claim_token;
      return false;
    end if;
  end if;

  if v_job.category='weekly_review_reminder'
     and v_job.weekly_review_week_start is not null
     and exists(
       select 1 from public.weekly_reviews wr
       where wr.user_id=v_job.user_id
         and wr.week_start=v_job.weekly_review_week_start
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='weekly_review_completed'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  v_allowed_at:=private.next_notification_allowed_at(
    v_job.user_id,v_job.category,now()
  );
  if v_allowed_at>now() then
    update private.notification_jobs
    set status='pending',
        due_at=v_allowed_at,
        claim_token=null,
        claimed_at=null,
        last_error_code='quiet_hours_rechecked'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  return true;
end;
$$;
revoke all on function public.notification_job_still_deliverable(uuid,uuid)
  from public, anon, authenticated;
grant execute on function public.notification_job_still_deliverable(uuid,uuid)
  to service_role;

commit;
