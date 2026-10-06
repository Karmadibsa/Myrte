begin;

-- Weekly review reminders are derived server-side from the user's chosen
-- weekday/timezone and notification preference. The browser never owns the schedule.
create or replace function private.reconcile_weekly_review_reminders(
  p_user_id uuid,
  p_as_of timestamptz default now(),
  p_weeks_ahead integer default 2
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_timezone text;
  v_review_day smallint;
  v_review_time time;
  v_enabled boolean := false;
  v_local_date date;
  v_current_week_start date;
  v_week_start date;
  v_due_at timestamptz;
  v_offset integer;
  v_rows integer;
  v_scheduled integer := 0;
begin
  if p_user_id is null then
    raise exception 'user_id_required' using errcode='23502';
  end if;
  if p_weeks_ahead < 0 or p_weeks_ahead > 8 then
    raise exception 'invalid_weeks_ahead' using errcode='23514';
  end if;

  select coalesce(p.timezone,'Europe/Paris'),p.review_day_of_week,p.review_time_local
  into v_timezone,v_review_day,v_review_time
  from public.profiles p
  where p.user_id=p_user_id;

  -- Any previously pending weekly reminder is recalculated from the latest settings.
  update private.notification_jobs
  set status='cancelled',
      cancelled_at=coalesce(cancelled_at,p_as_of),
      last_error_code='weekly_review_schedule_reconciled'
  where user_id=p_user_id
    and category='weekly_review_reminder'
    and status='pending';

  if not found then
    -- FOUND refers only to the UPDATE above and is intentionally ignored here.
    null;
  end if;

  if v_timezone is null then return 0; end if;

  select np.enabled into v_enabled
  from public.notification_preferences np
  where np.user_id=p_user_id and np.category='weekly_review_reminder';
  v_enabled := coalesce(v_enabled,false);

  if not v_enabled or v_review_day is null or v_review_time is null then return 0; end if;

  v_local_date := (p_as_of at time zone v_timezone)::date;
  v_current_week_start := v_local_date-(extract(isodow from v_local_date)::int-1);

  for v_offset in 0..p_weeks_ahead loop
    v_week_start := v_current_week_start+(v_offset*7);
    v_due_at := ((v_week_start+(v_review_day::int-1))::date+v_review_time) at time zone v_timezone;

    -- Do not create catch-up reminders after the chosen moment has passed.
    if v_due_at <= p_as_of then continue; end if;

    -- A completed review makes the reminder obsolete, even if it was completed early.
    if exists(
      select 1 from public.weekly_reviews wr
      where wr.user_id=p_user_id and wr.week_start=v_week_start
    ) then
      continue;
    end if;

    insert into private.notification_jobs as existing(
      user_id,category,weekly_review_week_start,due_at,status,idempotency_key
    ) values (
      p_user_id,'weekly_review_reminder',v_week_start,v_due_at,'pending',
      'weekly-review:'||p_user_id::text||':'||v_week_start::text
    )
    on conflict(idempotency_key) do update set
      due_at=excluded.due_at,
      weekly_review_week_start=excluded.weekly_review_week_start,
      status='pending',
      cancelled_at=null,
      last_error_code=null
    where existing.status='cancelled';

    get diagnostics v_rows=row_count;
    v_scheduled := v_scheduled+v_rows;
  end loop;

  return v_scheduled;
end;
$$;
revoke all on function private.reconcile_weekly_review_reminders(uuid,timestamptz,integer) from public, anon, authenticated;

create or replace function public.schedule_weekly_review_reminders(
  p_weeks_ahead integer default 2,
  p_as_of timestamptz default now()
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid;
  v_total integer := 0;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;
  if p_weeks_ahead < 0 or p_weeks_ahead > 8 then
    raise exception 'invalid_weeks_ahead' using errcode='23514';
  end if;

  for v_user_id in
    select p.user_id
    from public.profiles p
    where (p.review_day_of_week is not null and p.review_time_local is not null)
       or exists(
         select 1 from private.notification_jobs j
         where j.user_id=p.user_id
           and j.category='weekly_review_reminder'
           and j.status='pending'
       )
  loop
    v_total := v_total+private.reconcile_weekly_review_reminders(
      v_user_id,p_as_of,p_weeks_ahead
    );
  end loop;

  return v_total;
end;
$$;
revoke all on function public.schedule_weekly_review_reminders(integer,timestamptz) from public, anon, authenticated;
grant execute on function public.schedule_weekly_review_reminders(integer,timestamptz) to service_role;

-- Final pre-delivery guard. It closes the race where preferences, quiet hours,
-- or weekly-review completion change after claim but before the Push is sent.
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
begin
  if coalesce(auth.role(),'') <> 'service_role' then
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

  if v_job.category='weekly_review_reminder'
     and v_job.weekly_review_week_start is not null
     and exists(
       select 1 from public.weekly_reviews wr
       where wr.user_id=v_job.user_id
         and wr.week_start=v_job.weekly_review_week_start
     ) then
    update private.notification_jobs
    set status='cancelled',cancelled_at=now(),claim_token=null,claimed_at=null,
        last_error_code='weekly_review_completed'
    where id=v_job.id and claim_token=p_claim_token;
    return false;
  end if;

  v_allowed_at := private.next_notification_allowed_at(v_job.user_id,v_job.category,now());
  if v_allowed_at > now() then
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

-- A completed weekly review immediately cancels its reminder and prepares the
-- following weeks from the same server-side source of truth.
create or replace function public.submit_weekly_review(
  p_week_start date,
  p_helped_or_complicated_text text,
  p_wants_change public.weekly_change_answer
)
returns public.weekly_reviews
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_review public.weekly_reviews;
  v_snapshot jsonb;
  v_week_end date := p_week_start + 7;
  v_timezone text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start_must_be_monday' using errcode='23514';
  end if;
  if length(coalesce(p_helped_or_complicated_text,'')) > 2000 then
    raise exception 'weekly_text_too_long' using errcode='22001';
  end if;

  select coalesce(p.timezone,'Europe/Paris') into v_timezone
  from public.profiles p where p.user_id=v_user_id;
  v_timezone := coalesce(v_timezone,'Europe/Paris');

  select jsonb_build_object(
    'week_start',p_week_start,
    'week_end_exclusive',v_week_end,
    'planned_count',count(*) filter(where s.origin='planned'),
    'completed_as_planned_count',count(*) filter(where s.result_status='completed_as_planned'),
    'completed_adapted_count',count(*) filter(where s.result_status='completed_adapted'),
    'cancelled_count',count(*) filter(where s.result_status='cancelled'),
    'spontaneous_count',count(*) filter(where s.result_status='completed_spontaneous'),
    'unresolved_planned_count',count(*) filter(where s.origin='planned' and s.result_status is null),
    'rescheduled_events_count',(
      select count(*)
      from public.session_planning_events e
      where e.user_id=v_user_id
        and e.event_type<>'created'
        and (e.occurred_at at time zone v_timezone)::date>=p_week_start
        and (e.occurred_at at time zone v_timezone)::date<v_week_end
    )
  ) into v_snapshot
  from public.sessions s
  where s.user_id=v_user_id
    and (
      (s.origin='planned'
       and coalesce(s.planned_date,s.planned_week_start)>=p_week_start
       and coalesce(s.planned_date,s.planned_week_start)<v_week_end)
      or
      (s.origin='spontaneous'
       and (s.actual_started_at at time zone v_timezone)::date>=p_week_start
       and (s.actual_started_at at time zone v_timezone)::date<v_week_end)
    );

  insert into public.weekly_reviews(
    user_id,week_start,completed_at,factual_snapshot,helped_or_complicated_text,wants_change
  ) values (
    v_user_id,p_week_start,now(),coalesce(v_snapshot,'{}'::jsonb),
    nullif(trim(p_helped_or_complicated_text),''),p_wants_change
  )
  on conflict(user_id,week_start) do update set
    completed_at=excluded.completed_at,
    factual_snapshot=excluded.factual_snapshot,
    helped_or_complicated_text=excluded.helped_or_complicated_text,
    wants_change=excluded.wants_change
  returning * into v_review;

  update private.notification_jobs
  set status='cancelled',cancelled_at=now(),last_error_code='weekly_review_completed'
  where user_id=v_user_id
    and category='weekly_review_reminder'
    and weekly_review_week_start=p_week_start
    and status='pending';

  perform private.reconcile_weekly_review_reminders(v_user_id,now(),2);
  return v_review;
end;
$$;
revoke all on function public.submit_weekly_review(date,text,public.weekly_change_answer) from public;
grant execute on function public.submit_weekly_review(date,text,public.weekly_change_answer) to authenticated;

-- Defense in depth: never claim an obsolete weekly-review reminder.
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
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;
  if p_limit < 1 or p_limit > 200 then
    raise exception 'invalid_limit' using errcode='23514';
  end if;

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
