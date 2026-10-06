begin;

create or replace function private.validate_trend_evidence_ownership()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_trend_user_id uuid;
  v_session_user_id uuid;
  v_event_user_id uuid;
  v_event_session_id uuid;
begin
  select t.user_id into v_trend_user_id
  from public.trends t
  where t.id=new.trend_id;

  if v_trend_user_id is null then
    raise exception 'trend_not_found' using errcode='23503';
  end if;

  if new.session_id is not null then
    select s.user_id into v_session_user_id
    from public.sessions s
    where s.id=new.session_id;

    if v_session_user_id is null then
      raise exception 'trend_evidence_session_not_found' using errcode='23503';
    end if;

    if v_session_user_id<>v_trend_user_id then
      raise exception 'trend_evidence_owner_mismatch' using errcode='23514';
    end if;
  end if;

  if new.planning_event_id is not null then
    select e.user_id,e.session_id
    into v_event_user_id,v_event_session_id
    from public.session_planning_events e
    where e.id=new.planning_event_id;

    if v_event_user_id is null then
      raise exception 'trend_evidence_event_not_found' using errcode='23503';
    end if;

    if v_event_user_id<>v_trend_user_id then
      raise exception 'trend_evidence_owner_mismatch' using errcode='23514';
    end if;

    if new.session_id is not null and v_event_session_id<>new.session_id then
      raise exception 'trend_evidence_session_event_mismatch' using errcode='23514';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.validate_trend_evidence_ownership()
  from public, anon, authenticated;

drop trigger if exists trend_evidence_validate_ownership
  on public.trend_evidence;

create trigger trend_evidence_validate_ownership
before insert or update of trend_id,session_id,planning_event_id
on public.trend_evidence
for each row
execute function private.validate_trend_evidence_ownership();

commit;
