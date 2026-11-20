begin;

create or replace function private.enforce_session_adaptation_consistency()
returns trigger
language plpgsql
set search_path = public, private
as $$
declare
  v_result_status public.session_result_status;
  v_planned_activity_type_id uuid;
  v_actual_activity_type_id uuid;
begin
  select s.result_status,s.activity_type_id,s.actual_activity_type_id
  into v_result_status,v_planned_activity_type_id,v_actual_activity_type_id
  from public.sessions s
  where s.id=new.session_id;

  if not found then
    raise exception 'session_not_found' using errcode='23503';
  end if;

  if v_result_status<>'completed_adapted' then
    raise exception 'adaptation_requires_completed_adapted' using errcode='23514';
  end if;

  if new.changed_activity
     and v_actual_activity_type_id is not distinct from v_planned_activity_type_id then
    raise exception 'changed_activity_requires_different_actual_activity' using errcode='23514';
  end if;

  if not new.changed_activity
     and v_actual_activity_type_id is distinct from v_planned_activity_type_id then
    raise exception 'different_actual_activity_requires_changed_activity' using errcode='23514';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_session_adaptation_consistency()
  from public, anon, authenticated;

drop trigger if exists session_adaptations_consistency_guard
  on public.session_adaptations;
create trigger session_adaptations_consistency_guard
before insert or update on public.session_adaptations
for each row execute function private.enforce_session_adaptation_consistency();

commit;
