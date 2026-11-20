begin;

alter table public.notification_preferences
  add constraint notification_preferences_quiet_hours_pair
    check (
      (quiet_hours_start is null and quiet_hours_end is null)
      or
      (quiet_hours_start is not null and quiet_hours_end is not null)
    ),
  add constraint notification_preferences_quiet_hours_not_equal
    check (
      quiet_hours_start is null
      or quiet_hours_start <> quiet_hours_end
    );

grant select on public.notification_preferences to authenticated;
revoke insert, update, delete on public.notification_preferences from authenticated;

grant select on public.notification_person_preferences to authenticated;
revoke insert, update, delete on public.notification_person_preferences from authenticated;

-- Rebuild future session reminders only when their normal reminder instant is
-- still in the future. Re-enabling notifications never creates a catch-up Push.
create or replace function private.reconcile_session_reminders(
  p_user_id uuid,
  p_as_of timestamptz default now()
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_session record;
  v_created integer := 0;
  v_rows integer;
begin
  update private.notification_jobs
  set status='cancelled',
      cancelled_at=coalesce(cancelled_at,p_as_of),
      last_error_code='session_reminder_reconciled'
  where user_id=p_user_id
    and category='session_reminder'
    and status='pending';

  if not exists(
    select 1 from public.notification_preferences np
    where np.user_id=p_user_id
      and np.category='session_reminder'
      and np.enabled
  ) then
    return 0;
  end if;

  for v_session in
    select s.id
    from public.sessions s
    join public.profiles p on p.user_id=s.user_id
    where s.user_id=p_user_id
      and s.origin='planned'
      and s.result_status is null
      and s.planning_precision='datetime'
      and (
        ((s.planned_date+s.planned_time)
          at time zone coalesce(p.timezone,'Europe/Paris'))
        - interval '30 minutes'
      )>p_as_of
  loop
    insert into private.notification_jobs(
      user_id,category,session_id,due_at,idempotency_key
    ) values (
      p_user_id,
      'session_reminder',
      v_session.id,
      p_as_of,
      'session-reminder-reconcile:'||v_session.id::text||':'||gen_random_uuid()::text
    );
    get diagnostics v_rows=row_count;
    v_created:=v_created+v_rows;
  end loop;

  return v_created;
end;
$$;
revoke all on function private.reconcile_session_reminders(uuid,timestamptz)
  from public, anon, authenticated;

create or replace function public.set_notification_preference(
  p_category public.notification_category,
  p_enabled boolean,
  p_quiet_hours_start time default null,
  p_quiet_hours_end time default null
)
returns public.notification_preferences
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_preference public.notification_preferences;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if (p_quiet_hours_start is null) <> (p_quiet_hours_end is null) then
    raise exception 'quiet_hours_must_be_paired' using errcode='23514';
  end if;
  if p_quiet_hours_start is not null
     and p_quiet_hours_start=p_quiet_hours_end then
    raise exception 'quiet_hours_must_differ' using errcode='23514';
  end if;

  insert into public.notification_preferences(
    user_id,category,enabled,quiet_hours_start,quiet_hours_end
  ) values (
    v_user_id,p_category,p_enabled,p_quiet_hours_start,p_quiet_hours_end
  )
  on conflict(user_id,category) do update set
    enabled=excluded.enabled,
    quiet_hours_start=excluded.quiet_hours_start,
    quiet_hours_end=excluded.quiet_hours_end
  returning * into v_preference;

  if not p_enabled then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        last_error_code='preference_disabled'
    where user_id=v_user_id
      and category=p_category
      and status='pending';
  elsif p_category='weekly_review_reminder' then
    perform private.reconcile_weekly_review_reminders(v_user_id,now(),2);
  elsif p_category='session_reminder' then
    perform private.reconcile_session_reminders(v_user_id,now());
  end if;

  return v_preference;
end;
$$;
revoke all on function public.set_notification_preference(
  public.notification_category,boolean,time,time
) from public, anon, authenticated;
grant execute on function public.set_notification_preference(
  public.notification_category,boolean,time,time
) to authenticated;

create or replace function public.set_notification_quiet_hours(
  p_quiet_hours_start time,
  p_quiet_hours_end time
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_category public.notification_category;
  v_rows integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if (p_quiet_hours_start is null) <> (p_quiet_hours_end is null) then
    raise exception 'quiet_hours_must_be_paired' using errcode='23514';
  end if;
  if p_quiet_hours_start is not null
     and p_quiet_hours_start=p_quiet_hours_end then
    raise exception 'quiet_hours_must_differ' using errcode='23514';
  end if;

  foreach v_category in array enum_range(null::public.notification_category) loop
    insert into public.notification_preferences(
      user_id,category,enabled,quiet_hours_start,quiet_hours_end
    ) values (
      v_user_id,v_category,false,p_quiet_hours_start,p_quiet_hours_end
    )
    on conflict(user_id,category) do update set
      quiet_hours_start=excluded.quiet_hours_start,
      quiet_hours_end=excluded.quiet_hours_end;
  end loop;

  select count(*)::integer into v_rows
  from public.notification_preferences
  where user_id=v_user_id;

  return v_rows;
end;
$$;
revoke all on function public.set_notification_quiet_hours(time,time)
  from public, anon, authenticated;
grant execute on function public.set_notification_quiet_hours(time,time)
  to authenticated;

create or replace function public.set_person_notification_preference(
  p_source_user_id uuid,
  p_category public.notification_category,
  p_enabled boolean
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_source_user_id=v_user_id then
    raise exception 'cannot_configure_self' using errcode='23514';
  end if;
  if p_category not in ('encouragement_received','support_request_received') then
    raise exception 'invalid_person_notification_category' using errcode='23514';
  end if;
  if not exists(
    select 1 from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_source_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_source_user_id)
      and f.status='accepted'
  ) then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;
  if exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=p_source_user_id)
       or (b.blocker_user_id=p_source_user_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  insert into public.notification_person_preferences(
    user_id,source_user_id,category,enabled
  ) values (
    v_user_id,p_source_user_id,p_category,p_enabled
  )
  on conflict(user_id,source_user_id,category)
  do update set enabled=excluded.enabled;

  if not p_enabled then
    update private.notification_jobs
    set status='cancelled',
        cancelled_at=now(),
        last_error_code='person_notification_disabled'
    where user_id=v_user_id
      and source_user_id=p_source_user_id
      and category=p_category
      and status='pending';
  end if;

  return true;
end;
$$;
revoke all on function public.set_person_notification_preference(
  uuid,public.notification_category,boolean
) from public, anon, authenticated;
grant execute on function public.set_person_notification_preference(
  uuid,public.notification_category,boolean
) to authenticated;

create or replace function public.clear_person_notification_preference(
  p_source_user_id uuid,
  p_category public.notification_category
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_category not in ('encouragement_received','support_request_received') then
    raise exception 'invalid_person_notification_category' using errcode='23514';
  end if;

  delete from public.notification_person_preferences
  where user_id=v_user_id
    and source_user_id=p_source_user_id
    and category=p_category;

  return found;
end;
$$;
revoke all on function public.clear_person_notification_preference(
  uuid,public.notification_category
) from public, anon, authenticated;
grant execute on function public.clear_person_notification_preference(
  uuid,public.notification_category
) to authenticated;

commit;
