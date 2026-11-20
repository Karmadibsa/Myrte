begin;

create unique index session_planning_events_one_created_per_session
  on public.session_planning_events(session_id)
  where event_type='created';

create or replace function private.validate_planning_event_integrity()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_session_user_id uuid;
  v_session_created_at timestamptz;
  v_previous_valid boolean;
  v_new_valid boolean;
begin
  select s.user_id,s.created_at
  into v_session_user_id,v_session_created_at
  from public.sessions s
  where s.id=new.session_id;

  if v_session_user_id is null then
    raise exception 'planning_event_session_not_found' using errcode='23503';
  end if;

  if new.user_id<>v_session_user_id then
    raise exception 'planning_event_owner_mismatch' using errcode='23514';
  end if;

  if new.occurred_at<v_session_created_at then
    raise exception 'planning_event_before_session' using errcode='23514';
  end if;

  v_previous_valid :=
    (new.previous_precision='datetime'
      and new.previous_date is not null
      and new.previous_time is not null
      and new.previous_week_start is null)
    or
    (new.previous_precision='date'
      and new.previous_date is not null
      and new.previous_time is null
      and new.previous_week_start is null)
    or
    (new.previous_precision='week'
      and new.previous_date is null
      and new.previous_time is null
      and new.previous_week_start is not null
      and extract(isodow from new.previous_week_start)=1);

  v_new_valid :=
    (new.new_precision='datetime'
      and new.new_date is not null
      and new.new_time is not null
      and new.new_week_start is null)
    or
    (new.new_precision='date'
      and new.new_date is not null
      and new.new_time is null
      and new.new_week_start is null)
    or
    (new.new_precision='week'
      and new.new_date is null
      and new.new_time is null
      and new.new_week_start is not null
      and extract(isodow from new.new_week_start)=1);

  if new.event_type='created' then
    if new.previous_precision is not null
       or new.previous_date is not null
       or new.previous_time is not null
       or new.previous_week_start is not null
       or not v_new_valid then
      raise exception 'invalid_created_planning_event' using errcode='23514';
    end if;
  else
    if not v_previous_valid or not v_new_valid then
      raise exception 'invalid_planning_event_shape' using errcode='23514';
    end if;

    if new.event_type='moved_to_unscheduled'
       and not (
         new.previous_precision<>'week'
         and new.new_precision='week'
       ) then
      raise exception 'invalid_move_to_unscheduled_transition' using errcode='23514';
    end if;

    if new.event_type='scheduled_from_unscheduled'
       and not (
         new.previous_precision='week'
         and new.new_precision<>'week'
       ) then
      raise exception 'invalid_schedule_from_unscheduled_transition' using errcode='23514';
    end if;

    if new.event_type='rescheduled'
       and new.previous_precision is not distinct from new.new_precision
       and new.previous_date is not distinct from new.new_date
       and new.previous_time is not distinct from new.new_time
       and new.previous_week_start is not distinct from new.new_week_start then
      raise exception 'planning_event_has_no_change' using errcode='23514';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.validate_planning_event_integrity()
  from public, anon, authenticated;

drop trigger if exists session_planning_events_validate_integrity
  on public.session_planning_events;

create trigger session_planning_events_validate_integrity
before insert or update
on public.session_planning_events
for each row
execute function private.validate_planning_event_integrity();

commit;
