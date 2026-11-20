begin;

alter table private.notification_jobs drop constraint if exists notification_jobs_status_check;
alter table private.notification_jobs
  add constraint notification_jobs_status_check check (status in ('pending','processing','sent','cancelled','failed'));
alter table private.notification_jobs
  add column claimed_at timestamptz,
  add column claim_token uuid;
create index notification_jobs_processing_claim_idx on private.notification_jobs(claim_token) where status='processing';

create or replace function private.next_notification_allowed_at(
  p_user_id uuid,
  p_category public.notification_category,
  p_at timestamptz
)
returns timestamptz
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_timezone text := coalesce((select timezone from public.profiles where user_id=p_user_id),'Europe/Paris');
  v_start time;
  v_end time;
  v_local timestamp;
  v_local_time time;
  v_target_local timestamp;
begin
  select quiet_hours_start,quiet_hours_end into v_start,v_end
  from public.notification_preferences
  where user_id=p_user_id and category=p_category and enabled;

  if not found or v_start is null or v_end is null or v_start=v_end then return p_at; end if;
  v_local := p_at at time zone v_timezone;
  v_local_time := v_local::time;

  if v_start < v_end then
    if v_local_time >= v_start and v_local_time < v_end then
      v_target_local := v_local::date + v_end;
      return v_target_local at time zone v_timezone;
    end if;
  else
    if v_local_time >= v_start then
      v_target_local := (v_local::date + 1) + v_end;
      return v_target_local at time zone v_timezone;
    elsif v_local_time < v_end then
      v_target_local := v_local::date + v_end;
      return v_target_local at time zone v_timezone;
    end if;
  end if;
  return p_at;
end;
$$;
revoke all on function private.next_notification_allowed_at(uuid,public.notification_category,timestamptz) from public, anon, authenticated;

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
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  if p_limit < 1 or p_limit > 200 then raise exception 'invalid_limit' using errcode='23514'; end if;

  -- A job with a disabled category must never be delivered later by accident.
  update private.notification_jobs j
  set status='cancelled',cancelled_at=now(),last_error_code='preference_disabled'
  where j.status='pending' and j.due_at <= now()
    and not exists(
      select 1 from public.notification_preferences p
      where p.user_id=j.user_id and p.category=j.category and p.enabled
    );

  -- Quiet hours are enforced server-side. Move the job to the end of the quiet window.
  update private.notification_jobs j
  set due_at=private.next_notification_allowed_at(j.user_id,j.category,now())
  where j.status='pending' and j.due_at <= now()
    and exists(select 1 from public.notification_preferences p where p.user_id=j.user_id and p.category=j.category and p.enabled)
    and private.next_notification_allowed_at(j.user_id,j.category,now()) > now();

  return query
  with candidates as (
    select j.id
    from private.notification_jobs j
    where j.status='pending' and j.due_at <= now()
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

create or replace function public.complete_notification_job(
  p_job_id uuid,
  p_claim_token uuid,
  p_success boolean,
  p_error_code text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  update private.notification_jobs
  set status=case when p_success then 'sent' else 'failed' end,
      sent_at=case when p_success then now() else sent_at end,
      last_error_code=case when p_success then null else left(coalesce(p_error_code,'delivery_failed'),120) end,
      claim_token=null
  where id=p_job_id and status='processing' and claim_token=p_claim_token;
  return found;
end;
$$;
revoke all on function public.complete_notification_job(uuid,uuid,boolean,text) from public, anon, authenticated;
grant execute on function public.complete_notification_job(uuid,uuid,boolean,text) to service_role;

create or replace function public.release_stale_notification_jobs(p_older_than_minutes integer default 10)
returns integer
language plpgsql
security definer
set search_path = private
as $$
declare v_count integer;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  update private.notification_jobs
  set status='pending',claim_token=null,claimed_at=null,last_error_code='stale_claim_released'
  where status='processing' and claimed_at < now() - make_interval(mins=>p_older_than_minutes);
  get diagnostics v_count=row_count;
  return v_count;
end;
$$;
revoke all on function public.release_stale_notification_jobs(integer) from public, anon, authenticated;
grant execute on function public.release_stale_notification_jobs(integer) to service_role;

commit;
