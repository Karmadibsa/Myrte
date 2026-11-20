begin;

alter table private.notification_jobs
  add column retry_count integer not null default 0,
  add column last_attempt_at timestamptz,
  add constraint notification_jobs_retry_count_range
    check (retry_count between 0 and 3);

create index notification_jobs_retry_pending_idx
  on private.notification_jobs(due_at,retry_count)
  where status='pending';

create or replace function public.retry_notification_job(
  p_job_id uuid,
  p_claim_token uuid,
  p_error_code text
)
returns text
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_job private.notification_jobs;
  v_next_retry_count integer;
  v_delay interval;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;

  select * into v_job
  from private.notification_jobs
  where id=p_job_id
    and status='processing'
    and claim_token=p_claim_token
  for update;

  if not found then
    return 'not_claimed';
  end if;

  v_next_retry_count := v_job.retry_count + 1;

  if v_next_retry_count >= 3 then
    update private.notification_jobs
    set status='failed',
        retry_count=v_next_retry_count,
        last_attempt_at=now(),
        last_error_code=left(coalesce(nullif(trim(p_error_code),''),'delivery_retry_exhausted'),120),
        claim_token=null,
        claimed_at=null
    where id=v_job.id and claim_token=p_claim_token;
    return 'failed';
  end if;

  v_delay := case v_next_retry_count
    when 1 then interval '30 seconds'
    when 2 then interval '2 minutes'
    else interval '5 minutes'
  end;

  update private.notification_jobs
  set status='pending',
      retry_count=v_next_retry_count,
      last_attempt_at=now(),
      due_at=now()+v_delay,
      last_error_code=left(coalesce(nullif(trim(p_error_code),''),'delivery_retry_scheduled'),120),
      claim_token=null,
      claimed_at=null
  where id=v_job.id and claim_token=p_claim_token;

  return 'pending';
end;
$$;
revoke all on function public.retry_notification_job(uuid,uuid,text)
  from public, anon, authenticated;
grant execute on function public.retry_notification_job(uuid,uuid,text)
  to service_role;

create or replace function public.cancel_notification_job(
  p_job_id uuid,
  p_claim_token uuid,
  p_error_code text
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now(),
      last_attempt_at=now(),
      last_error_code=left(coalesce(nullif(trim(p_error_code),''),'delivery_cancelled'),120),
      claim_token=null,
      claimed_at=null
  where id=p_job_id
    and status='processing'
    and claim_token=p_claim_token;

  return found;
end;
$$;
revoke all on function public.cancel_notification_job(uuid,uuid,text)
  from public, anon, authenticated;
grant execute on function public.cancel_notification_job(uuid,uuid,text)
  to service_role;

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
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;

  update private.notification_jobs
  set status=case when p_success then 'sent' else 'failed' end,
      sent_at=case when p_success then now() else sent_at end,
      last_attempt_at=now(),
      last_error_code=case
        when p_success then null
        else left(coalesce(nullif(trim(p_error_code),''),'delivery_failed'),120)
      end,
      claim_token=null,
      claimed_at=null
  where id=p_job_id
    and status='processing'
    and claim_token=p_claim_token;

  return found;
end;
$$;
revoke all on function public.complete_notification_job(uuid,uuid,boolean,text)
  from public, anon, authenticated;
grant execute on function public.complete_notification_job(uuid,uuid,boolean,text)
  to service_role;

commit;
