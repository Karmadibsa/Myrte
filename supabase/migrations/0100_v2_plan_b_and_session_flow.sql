begin;

alter table public.sessions
  add column if not exists plan_b_description text,
  add column if not exists used_plan_b boolean not null default false,
  add column if not exists day_condition text,
  add column if not exists counterfactual_saved boolean not null default false;

alter table public.sessions
  drop constraint if exists sessions_plan_b_description_len,
  add constraint sessions_plan_b_description_len check (
    plan_b_description is null
    or char_length(trim(plan_b_description)) between 1 and 200
  );

alter table public.sessions
  drop constraint if exists sessions_day_condition_check,
  add constraint sessions_day_condition_check check (
    day_condition is null
    or day_condition in ('tired', 'rain', 'busy', 'low_mood', 'pain', 'other')
  );

create or replace function public.set_session_plan_b(
  p_session_id uuid,
  p_plan_b_description text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_desc text;
  v_row public.sessions%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_session_id is null then
    raise exception 'session_id_required' using errcode = '22023';
  end if;

  if p_plan_b_description is not null then
    v_desc := trim(p_plan_b_description);
    if char_length(v_desc) = 0 then
      raise exception 'invalid_plan_b_description' using errcode = '22023';
    end if;
    if char_length(v_desc) > 200 then
      raise exception 'plan_b_description_too_long' using errcode = '22023';
    end if;
  else
    v_desc := null;
  end if;

  update public.sessions
     set plan_b_description = v_desc,
         updated_at = now()
   where id = p_session_id
     and user_id = v_uid
  returning * into v_row;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'plan_b_description', v_row.plan_b_description,
    'used_plan_b', v_row.used_plan_b,
    'day_condition', v_row.day_condition,
    'counterfactual_saved', v_row.counterfactual_saved,
    'result_status', v_row.result_status
  );
end;
$$;

revoke all on function public.set_session_plan_b(uuid, text) from public, anon, authenticated;
grant execute on function public.set_session_plan_b(uuid, text) to authenticated;

create or replace function public.activate_session_plan_b(
  p_session_id uuid,
  p_day_condition text default null,
  p_mark_completed boolean default false,
  p_counterfactual_saved boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.sessions%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_session_id is null then
    raise exception 'session_id_required' using errcode = '22023';
  end if;

  if p_day_condition is not null
     and p_day_condition not in ('tired', 'rain', 'busy', 'low_mood', 'pain', 'other') then
    raise exception 'invalid_day_condition' using errcode = '22023';
  end if;

  select *
    into v_row
    from public.sessions
   where id = p_session_id
     and user_id = v_uid
   for update;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  if v_row.origin <> 'planned' then
    raise exception 'session_not_planned' using errcode = '22023';
  end if;

  if v_row.result_status = 'cancelled' then
    raise exception 'session_already_cancelled' using errcode = '22023';
  end if;

  update public.sessions
     set used_plan_b = true,
         day_condition = coalesce(p_day_condition, day_condition),
         counterfactual_saved = case
           when coalesce(p_mark_completed, false) then coalesce(p_counterfactual_saved, counterfactual_saved)
           else counterfactual_saved
         end,
         result_status = case
           when coalesce(p_mark_completed, false) then 'completed_adapted'::public.session_result_status
           else result_status
         end,
         result_recorded_at = case
           when coalesce(p_mark_completed, false) and result_recorded_at is null then now()
           else result_recorded_at
         end,
         updated_at = now()
   where id = v_row.id
     and user_id = v_uid
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'plan_b_description', v_row.plan_b_description,
    'used_plan_b', v_row.used_plan_b,
    'day_condition', v_row.day_condition,
    'counterfactual_saved', v_row.counterfactual_saved,
    'result_status', v_row.result_status
  );
end;
$$;

revoke all on function public.activate_session_plan_b(uuid, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.activate_session_plan_b(uuid, text, boolean, boolean) to authenticated;

create or replace function public.get_my_session_flow_summary(
  p_days integer default 28
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_since date;
  v_planned_total integer := 0;
  v_spontaneous_total integer := 0;
  v_as_planned integer := 0;
  v_plan_b integer := 0;
  v_adapted integer := 0;
  v_rescheduled integer := 0;
  v_pending integer := 0;
  v_cancelled integer := 0;
  v_saved_counterfactual integer := 0;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'invalid_window_days' using errcode = '22023';
  end if;

  v_since := (current_date - (p_days - 1))::date;

  with scoped as (
    select
      s.id,
      s.origin,
      s.result_status,
      s.used_plan_b,
      s.counterfactual_saved,
      exists (
        select 1
          from public.session_planning_events e
         where e.session_id = s.id
           and e.event_type = 'rescheduled'
      ) as was_rescheduled
    from public.sessions s
    where s.user_id = v_uid
      and coalesce(
        s.planned_date,
        (s.actual_started_at at time zone 'utc')::date,
        (s.created_at at time zone 'utc')::date
      ) >= v_since
  )
  select
    count(*) filter (where origin = 'planned')::integer,
    count(*) filter (where origin = 'spontaneous')::integer,
    count(*) filter (where origin = 'planned' and result_status = 'completed_as_planned')::integer,
    count(*) filter (
      where origin = 'planned'
        and used_plan_b
        and result_status is distinct from 'completed_as_planned'
        and result_status is distinct from 'cancelled'
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and result_status = 'completed_adapted'
        and not used_plan_b
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and result_status is null
        and not used_plan_b
        and was_rescheduled
    )::integer,
    count(*) filter (
      where origin = 'planned'
        and result_status is null
        and not used_plan_b
        and not was_rescheduled
    )::integer,
    count(*) filter (where origin = 'planned' and result_status = 'cancelled')::integer,
    count(*) filter (where counterfactual_saved)::integer
  into
    v_planned_total,
    v_spontaneous_total,
    v_as_planned,
    v_plan_b,
    v_adapted,
    v_rescheduled,
    v_pending,
    v_cancelled,
    v_saved_counterfactual
  from scoped;

  return jsonb_build_object(
    'window_days', p_days,
    'planned_total', v_planned_total,
    'spontaneous_total', v_spontaneous_total,
    'as_planned', v_as_planned,
    'plan_b', v_plan_b,
    'adapted', v_adapted,
    'rescheduled', v_rescheduled,
    'pending', v_pending,
    'cancelled', v_cancelled,
    'completed_total', v_as_planned + v_plan_b + v_adapted + v_spontaneous_total,
    'saved_counterfactual', v_saved_counterfactual
  );
end;
$$;

revoke all on function public.get_my_session_flow_summary(integer) from public, anon, authenticated;
grant execute on function public.get_my_session_flow_summary(integer) to authenticated;

commit;
