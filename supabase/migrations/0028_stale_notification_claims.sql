begin;

create or replace function public.release_stale_notification_jobs(
  p_older_than_minutes integer default 10
)
returns integer
language plpgsql
security definer
set search_path = private
as $$
declare
  v_count integer;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;

  if p_older_than_minutes < 1 or p_older_than_minutes > 120 then
    raise exception 'invalid_stale_window' using errcode='23514';
  end if;

  update private.notification_jobs
  set retry_count=least(retry_count+1,3),
      last_attempt_at=now(),
      status=case
        when retry_count+1>=3 then 'failed'
        else 'pending'
      end,
      due_at=case
        when retry_count+1>=3 then due_at
        when retry_count+1=1 then now()+interval '30 seconds'
        when retry_count+1=2 then now()+interval '2 minutes'
        else due_at
      end,
      claim_token=null,
      claimed_at=null,
      last_error_code=case
        when retry_count+1>=3 then 'stale_claim_retry_exhausted'
        else 'stale_claim_released'
      end
  where status='processing'
    and claimed_at < now()-make_interval(mins=>p_older_than_minutes);

  get diagnostics v_count=row_count;
  return v_count;
end;
$$;

revoke all on function public.release_stale_notification_jobs(integer)
  from public, anon, authenticated;
grant execute on function public.release_stale_notification_jobs(integer)
  to service_role;

commit;
