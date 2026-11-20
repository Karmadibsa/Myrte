begin;

alter table private.notification_jobs
  add column session_scheduled_for timestamptz;

create index notification_jobs_session_schedule_idx
  on private.notification_jobs(session_id,session_scheduled_for)
  where category='session_reminder';

-- Existing pending reminders are reconciled once when this migration lands.
update private.notification_jobs j
set status='cancelled',
    cancelled_at=now(),
    last_error_code='session_schedule_obsolete'
where j.category='session_reminder'
  and j.status='pending'
  and not exists(
    select 1
    from public.sessions s
    join public.profiles p on p.user_id=s.user_id
    where s.id=j.session_id
      and s.user_id=j.user_id
      and s.origin='planned'
      and s.result_status is null
      and s.planning_precision='datetime'
      and ((s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris'))>now()
  );

update private.notification_jobs j
set session_scheduled_for=((s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris')),
    due_at=((s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris'))-interval '30 minutes',
    last_error_code=null
from public.sessions s
join public.profiles p on p.user_id=s.user_id
where j.category='session_reminder'
  and j.status='pending'
  and j.session_id=s.id
  and s.user_id=j.user_id
  and s.origin='planned'
  and s.result_status is null
  and s.planning_precision='datetime'
  and ((s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris'))>now();

-- Centralize the reminder snapshot even though older RPCs still provide due_at.
-- A random suffix removes the old same-second reschedule collision risk.
create or replace function private.prepare_session_reminder_job()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_scheduled_for timestamptz;
begin
  if new.category<>'session_reminder' then return new; end if;
  if new.session_id is null then
    raise exception 'session_reminder_requires_session' using errcode='23502';
  end if;

  select (s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris')
  into v_scheduled_for
  from public.sessions s
  join public.profiles p on p.user_id=s.user_id
  where s.id=new.session_id
    and s.user_id=new.user_id
    and s.origin='planned'
    and s.result_status is null
    and s.planning_precision='datetime';

  -- A reminder after the session start is not useful and can feel punitive.
  if v_scheduled_for is null or v_scheduled_for<=now() then return null; end if;

  new.session_scheduled_for := v_scheduled_for;
  new.due_at := v_scheduled_for-interval '30 minutes';
  new.idempotency_key := 'session-reminder:'||new.session_id::text||':'||gen_random_uuid()::text;
  return new;
end;
$$;
revoke all on function private.prepare_session_reminder_job() from public, anon, authenticated;

drop trigger if exists notification_jobs_prepare_session_reminder on private.notification_jobs;
create trigger notification_jobs_prepare_session_reminder
before insert on private.notification_jobs
for each row execute function private.prepare_session_reminder_job();

-- A timezone change changes the absolute instant represented by a local planned
-- date/time. Keep pending reminder snapshots aligned automatically.
create or replace function private.reconcile_session_reminders_after_timezone_change()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if old.timezone is not distinct from new.timezone then return new; end if;

  update private.notification_jobs j
  set status='cancelled',
      cancelled_at=now(),
      last_error_code='session_schedule_obsolete'
  where j.user_id=new.user_id
    and j.category='session_reminder'
    and j.status='pending'
    and not exists(
      select 1 from public.sessions s
      where s.id=j.session_id
        and s.user_id=new.user_id
        and s.origin='planned'
        and s.result_status is null
        and s.planning_precision='datetime'
        and ((s.planned_date+s.planned_time) at time zone new.timezone)>now()
    );

  update private.notification_jobs j
  set session_scheduled_for=((s.planned_date+s.planned_time) at time zone new.timezone),
      due_at=((s.planned_date+s.planned_time) at time zone new.timezone)-interval '30 minutes',
      last_error_code='timezone_reconciled'
  from public.sessions s
  where j.user_id=new.user_id
    and j.category='session_reminder'
    and j.status='pending'
    and j.session_id=s.id
    and s.user_id=new.user_id
    and s.origin='planned'
    and s.result_status is null
    and s.planning_precision='datetime'
    and ((s.planned_date+s.planned_time) at time zone new.timezone)>now();

  return new;
end;
$$;
revoke all on function private.reconcile_session_reminders_after_timezone_change() from public, anon, authenticated;

drop trigger if exists profiles_reconcile_session_reminders on public.profiles;
create trigger profiles_reconcile_session_reminders
after update of timezone on public.profiles
for each row
when (old.timezone is distinct from new.timezone)
execute function private.reconcile_session_reminders_after_timezone_change();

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
  where id=p_job_id and status='processing' and claim_token=p_claim_token
  for update;

  if not found then return false; end if;

  if not exists(
    select 1 from public.notification_preferences p
    where p.user_id=v_job.user_id and p.category=v_job.category and p.enabled
  ) then
    update private.notification_jobs
    set status='cancelled',cancelled_at=now(),claim_token=null,claimed_at=null,
        last_error_code='preference_disabled_after_claim'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category='session_reminder' then
    select (s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris')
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
      set status='cancelled',cancelled_at=now(),claim_token=null,claimed_at=null,
          last_error_code='session_schedule_changed'
      where id=v_job.id and claim_token=p_claim_token;
      return false;
    end if;
  end if;

  if v_job.category='weekly_review_reminder'
     and v_job.weekly_review_week_start is not null
     and exists(
       select 1 from public.weekly_reviews wr
       where wr.user_id=v_job.user_id and wr.week_start=v_job.weekly_review_week_start
     ) then
    update private.notification_jobs
    set status='cancelled',cancelled_at=now(),claim_token=null,claimed_at=null,
        last_error_code='weekly_review_completed'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  v_allowed_at := private.next_notification_allowed_at(v_job.user_id,v_job.category,now());
  if v_allowed_at>now() then
    update private.notification_jobs
    set status='pending',due_at=v_allowed_at,claim_token=null,claimed_at=null,
        last_error_code='quiet_hours_rechecked'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  return true;
end;
$$;
revoke all on function public.notification_job_still_deliverable(uuid,uuid) from public, anon, authenticated;
grant execute on function public.notification_job_still_deliverable(uuid,uuid) to service_role;

create or replace function public.claim_due_notification_jobs(p_limit integer default 50)
returns table(
  job_id uuid,
  claim_token uuid,
  user_id uuid,
  category public.notification_category,
  due_at timestamptz
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if coalesce(auth.role(),'')<>'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;
  if p_limit<1 or p_limit>200 then
    raise exception 'invalid_limit' using errcode='23514';
  end if;

  update private.notification_jobs j
  set status='cancelled',cancelled_at=now(),last_error_code='session_schedule_changed'
  where j.status='pending'
    and j.category='session_reminder'
    and (
      j.session_scheduled_for is null
      or not exists(
        select 1
        from public.sessions s
        join public.profiles p on p.user_id=s.user_id
        where s.id=j.session_id
          and s.user_id=j.user_id
          and s.origin='planned'
          and s.result_status is null
          and s.planning_precision='datetime'
          and ((s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris'))=j.session_scheduled_for
          and ((s.planned_date+s.planned_time) at time zone coalesce(p.timezone,'Europe/Paris'))>now()
      )
    );

  update private.notification_jobs j
  set status='cancelled',cancelled_at=now(),last_error_code='weekly_review_completed'
  where j.status='pending'
    and j.category='weekly_review_reminder'
    and j.weekly_review_week_start is not null
    and exists(
      select 1 from public.weekly_reviews wr
      where wr.user_id=j.user_id and wr.week_start=j.weekly_review_week_start
    );

  update private.notification_jobs j
  set status='cancelled',cancelled_at=now(),last_error_code='preference_disabled'
  where j.status='pending' and j.due_at<=now()
    and not exists(
      select 1 from public.notification_preferences p
      where p.user_id=j.user_id and p.category=j.category and p.enabled
    );

  update private.notification_jobs j
  set due_at=private.next_notification_allowed_at(j.user_id,j.category,now())
  where j.status='pending' and j.due_at<=now()
    and exists(
      select 1 from public.notification_preferences p
      where p.user_id=j.user_id and p.category=j.category and p.enabled
    )
    and private.next_notification_allowed_at(j.user_id,j.category,now())>now();

  return query
  with candidates as (
    select j.id
    from private.notification_jobs j
    where j.status='pending' and j.due_at<=now()
    order by j.due_at,j.id
    for update skip locked
    limit p_limit
  ), claimed as (
    update private.notification_jobs j
    set status='processing',claimed_at=now(),claim_token=gen_random_uuid()
    from candidates c
    where j.id=c.id
    returning j.id,j.claim_token,j.user_id,j.category,j.due_at
  )
  select * from claimed;
end;
$$;
revoke all on function public.claim_due_notification_jobs(integer) from public, anon, authenticated;
grant execute on function public.claim_due_notification_jobs(integer) to service_role;

commit;
