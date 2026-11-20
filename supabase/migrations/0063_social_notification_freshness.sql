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
  v_user_id uuid := auth.uid();
  v_friendship public.friendships;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  update public.friendships
  set
    status=case
      when p_accept then 'accepted'::public.friendship_status
      else 'declined'::public.friendship_status
    end,
    responded_at=now(),
    ended_at=case when p_accept then null else now() end
  where id=p_friendship_id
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

  if not found then
    return false;
  end if;

  if not exists(
    select 1
    from public.notification_preferences p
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
    where id=v_job.id
      and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category in ('encouragement_received','support_request_received')
     and exists(
       select 1
       from public.notification_person_preferences npp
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
        last_error_code='person_preference_disabled_after_claim'
    where id=v_job.id
      and claim_token=p_claim_token;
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
      where id=v_job.id
        and claim_token=p_claim_token;
      return false;
    end if;
  end if;

  if v_job.category='weekly_review_reminder'
     and v_job.weekly_review_week_start is not null
     and exists(
       select 1
       from public.weekly_reviews wr
       where wr.user_id=v_job.user_id
         and wr.week_start=v_job.weekly_review_week_start
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='weekly_review_completed'
    where id=v_job.id
      and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='friendship_action'
     and not exists(
       select 1
       from public.friendships f
       where f.id=v_job.friendship_id
         and f.requester_user_id=v_job.source_user_id
         and f.addressee_user_id=v_job.user_id
         and f.status='pending'
         and not exists(
           select 1
           from public.user_blocks b
           where (b.blocker_user_id=v_job.user_id and b.blocked_user_id=v_job.source_user_id)
              or (b.blocker_user_id=v_job.source_user_id and b.blocked_user_id=v_job.user_id)
         )
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='friendship_not_actionable'
    where id=v_job.id
      and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='encouragement_received'
     and not exists(
       select 1
       from public.encouragements e
       where e.id=v_job.encouragement_id
         and e.sender_user_id=v_job.source_user_id
         and e.recipient_user_id=v_job.user_id
         and exists(
           select 1
           from public.friendships f
           where least(f.requester_user_id,f.addressee_user_id)=least(v_job.user_id,v_job.source_user_id)
             and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_job.user_id,v_job.source_user_id)
             and f.status='accepted'
         )
         and not exists(
           select 1
           from public.user_blocks b
           where (b.blocker_user_id=v_job.user_id and b.blocked_user_id=v_job.source_user_id)
              or (b.blocker_user_id=v_job.source_user_id and b.blocked_user_id=v_job.user_id)
         )
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='encouragement_relationship_ended'
    where id=v_job.id
      and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='support_request_received'
     and not exists(
       select 1
       from public.support_requests sr
       join public.support_request_recipients rr
         on rr.support_request_id=sr.id
       where sr.id=v_job.support_request_id
         and sr.requester_user_id=v_job.source_user_id
         and rr.recipient_user_id=v_job.user_id
         and sr.closed_at is null
         and rr.responded_at is null
         and exists(
           select 1
           from public.friendships f
           where least(f.requester_user_id,f.addressee_user_id)=least(v_job.user_id,v_job.source_user_id)
             and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_job.user_id,v_job.source_user_id)
             and f.status='accepted'
         )
         and not exists(
           select 1
           from public.user_blocks b
           where (b.blocker_user_id=v_job.user_id and b.blocked_user_id=v_job.source_user_id)
              or (b.blocker_user_id=v_job.source_user_id and b.blocked_user_id=v_job.user_id)
         )
     ) then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code='support_request_not_actionable'
    where id=v_job.id
      and claim_token=p_claim_token;
    return false;
  end if;

  v_allowed_at:=private.next_notification_allowed_at(
    v_job.user_id,
    v_job.category,
    now()
  );

  if v_allowed_at>now() then
    update private.notification_jobs
    set status='pending',
        due_at=v_allowed_at,
        claim_token=null,
        claimed_at=null,
        last_error_code='quiet_hours_rechecked'
    where id=v_job.id
      and claim_token=p_claim_token;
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
