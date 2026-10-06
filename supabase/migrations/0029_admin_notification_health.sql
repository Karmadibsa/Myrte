begin;

create or replace function public.admin_notification_health()
returns table(
  pending_count bigint,
  processing_count bigint,
  retrying_pending_count bigint,
  stale_processing_count bigint,
  sent_last_24h_count bigint,
  failed_last_24h_count bigint,
  cancelled_last_24h_count bigint,
  active_push_subscriptions_count bigint,
  revoked_push_subscriptions_count bigint,
  oldest_pending_age_seconds bigint
)
language plpgsql
stable
security definer
set search_path = private, public
as $$
begin
  if not private.has_active_admin_role('technical_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  return query
  select
    (select count(*) from private.notification_jobs j where j.status='pending'),
    (select count(*) from private.notification_jobs j where j.status='processing'),
    (select count(*) from private.notification_jobs j where j.status='pending' and j.retry_count>0),
    (select count(*) from private.notification_jobs j
      where j.status='processing'
        and j.claimed_at<now()-interval '10 minutes'),
    (select count(*) from private.notification_jobs j
      where j.status='sent'
        and j.sent_at>=now()-interval '24 hours'),
    (select count(*) from private.notification_jobs j
      where j.status='failed'
        and coalesce(j.last_attempt_at,j.created_at)>=now()-interval '24 hours'),
    (select count(*) from private.notification_jobs j
      where j.status='cancelled'
        and coalesce(j.cancelled_at,j.created_at)>=now()-interval '24 hours'),
    (select count(*) from public.push_subscriptions ps where ps.revoked_at is null),
    (select count(*) from public.push_subscriptions ps where ps.revoked_at is not null),
    coalesce((
      select greatest(
        0,
        floor(extract(epoch from (now()-min(j.due_at))))::bigint
      )
      from private.notification_jobs j
      where j.status='pending'
        and j.due_at<=now()
    ),0);
end;
$$;

revoke all on function public.admin_notification_health()
  from public, anon, authenticated;
grant execute on function public.admin_notification_health()
  to authenticated;

commit;
