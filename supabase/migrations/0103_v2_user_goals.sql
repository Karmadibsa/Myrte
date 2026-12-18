begin;

-- CDC V2 section 2: goals chosen by the person (regularity, sport cap,
-- wellbeing marker out of 10). Always private: no sharing path exists here.
-- Weight and body measurements are NOT stored by this migration: they need
-- their own explicit and revocable consent.
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('regularity','sport_cap','wellbeing')),
  title text not null check (char_length(trim(title)) between 3 and 120),
  unit text check (unit is null or char_length(trim(unit)) between 1 and 20),
  start_value numeric(10,2) check (start_value between 0 and 100000),
  current_value numeric(10,2) check (current_value between 0 and 100000),
  target_value numeric(10,2) check (target_value > 0 and target_value <= 100000),
  deadline_mode text not null default 'own_pace'
    check (deadline_mode in ('own_pace','flexible_period','fixed_date')),
  flexible_period text
    check (flexible_period in ('this_month','three_months','six_months','this_summer')),
  due_on date,
  status text not null default 'active' check (status in ('active','achieved','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_goals_deadline_shape check (
    (deadline_mode='own_pace' and flexible_period is null and due_on is null)
    or (deadline_mode='flexible_period' and flexible_period is not null and due_on is null)
    or (deadline_mode='fixed_date' and flexible_period is null and due_on is not null)
  ),
  constraint user_goals_wellbeing_scale check (
    category<>'wellbeing'
    or (
      (current_value is null or current_value between 1 and 10)
      and (start_value is null or start_value between 1 and 10)
      and (target_value is null or target_value between 1 and 10)
    )
  )
);
create index user_goals_owner_status_idx on public.user_goals(user_id,status,created_at);
create trigger user_goals_set_updated_at before update on public.user_goals
for each row execute function public.set_updated_at();

create table public.user_goal_entries (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.user_goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  value numeric(10,2) not null check (value between 0 and 100000),
  recorded_on date not null,
  created_at timestamptz not null default now(),
  unique(goal_id,recorded_on)
);
create index user_goal_entries_owner_idx on public.user_goal_entries(user_id,recorded_on);

alter table public.user_goals enable row level security;
alter table public.user_goals force row level security;
alter table public.user_goal_entries enable row level security;
alter table public.user_goal_entries force row level security;
revoke all on table public.user_goals from public, anon, authenticated;
revoke all on table public.user_goal_entries from public, anon, authenticated;

create or replace function private.goal_json(p_goal public.user_goals)
returns jsonb
language sql
stable
security definer
set search_path = public, private
as $$
  select jsonb_build_object(
    'id',p_goal.id,
    'category',p_goal.category,
    'title',p_goal.title,
    'unit',p_goal.unit,
    'start_value',p_goal.start_value,
    'current_value',p_goal.current_value,
    'target_value',p_goal.target_value,
    'deadline_mode',p_goal.deadline_mode,
    'flexible_period',p_goal.flexible_period,
    'due_on',p_goal.due_on,
    'status',p_goal.status,
    'created_at',p_goal.created_at,
    'entries',coalesce((
      select jsonb_agg(
        jsonb_build_object('value',e.value,'recorded_on',e.recorded_on)
        order by e.recorded_on
      )
      from public.user_goal_entries e
      where e.goal_id=p_goal.id
    ),'[]'::jsonb)
  );
$$;
revoke all on function private.goal_json(public.user_goals) from public, anon, authenticated;

-- Shared by the goal screen and the study questionnaires.
create or replace function private.record_goal_value(
  p_user_id uuid,
  p_goal_id uuid,
  p_value numeric
)
returns public.user_goals
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_goal public.user_goals;
begin
  select * into v_goal
  from public.user_goals g
  where g.id=p_goal_id and g.user_id=p_user_id
  for update;
  if not found then
    raise exception 'goal_not_found' using errcode='P0002';
  end if;
  if p_value is null or p_value<0 or p_value>100000
    or (v_goal.category='wellbeing' and p_value not between 1 and 10) then
    raise exception 'invalid_goal_value' using errcode='22023';
  end if;

  insert into public.user_goal_entries(goal_id,user_id,value,recorded_on)
  values(v_goal.id,p_user_id,p_value,(now() at time zone 'Europe/Paris')::date)
  on conflict(goal_id,recorded_on) do update set value=excluded.value;

  update public.user_goals
  set current_value=p_value,
      start_value=coalesce(start_value,p_value)
  where id=v_goal.id
  returning * into v_goal;
  return v_goal;
end;
$$;
revoke all on function private.record_goal_value(uuid,uuid,numeric)
  from public, anon, authenticated;

create or replace function public.create_my_goal(
  p_category text,
  p_title text,
  p_unit text default null,
  p_current_value numeric default null,
  p_target_value numeric default null,
  p_deadline_mode text default 'own_pace',
  p_flexible_period text default null,
  p_due_on date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_goal public.user_goals;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  -- Serialize creations of one person so the limit cannot be bypassed.
  perform pg_advisory_xact_lock(hashtextextended('user_goals:'||v_uid::text,0));
  if (select count(*) from public.user_goals g
      where g.user_id=v_uid and g.status='active')>=6 then
    raise exception 'goal_limit_reached' using errcode='22023';
  end if;

  insert into public.user_goals(
    user_id,category,title,unit,target_value,deadline_mode,flexible_period,due_on
  ) values(
    v_uid,p_category,trim(p_title),nullif(trim(coalesce(p_unit,'')),''),
    p_target_value,coalesce(p_deadline_mode,'own_pace'),p_flexible_period,p_due_on
  )
  returning * into v_goal;

  if p_current_value is not null then
    v_goal:=private.record_goal_value(v_uid,v_goal.id,p_current_value);
  end if;
  return private.goal_json(v_goal);
end;
$$;

create or replace function public.record_my_goal_progress(p_goal_id uuid,p_value numeric)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  return private.goal_json(private.record_goal_value(v_uid,p_goal_id,p_value));
end;
$$;

create or replace function public.set_my_goal_status(p_goal_id uuid,p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_goal public.user_goals;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_status is null or p_status not in ('active','achieved','archived') then
    raise exception 'invalid_goal_status' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('user_goals:'||v_uid::text,0));
  if p_status='active' and (
    select count(*) from public.user_goals g
    where g.user_id=v_uid and g.status='active' and g.id<>p_goal_id
  )>=6 then
    raise exception 'goal_limit_reached' using errcode='22023';
  end if;
  update public.user_goals set status=p_status
  where id=p_goal_id and user_id=v_uid
  returning * into v_goal;
  if not found then
    raise exception 'goal_not_found' using errcode='P0002';
  end if;
  return private.goal_json(v_goal);
end;
$$;

create or replace function public.delete_my_goal(p_goal_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_deleted uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  delete from public.user_goals
  where id=p_goal_id and user_id=v_uid
  returning id into v_deleted;
  if v_deleted is null then
    raise exception 'goal_not_found' using errcode='P0002';
  end if;
  return jsonb_build_object('deleted_id',v_deleted);
end;
$$;

create or replace function public.get_my_goals()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  return coalesce((
    select jsonb_agg(private.goal_json(g) order by g.created_at,g.id)
    from public.user_goals g
    where g.user_id=v_uid
  ),'[]'::jsonb);
end;
$$;

revoke all on function public.create_my_goal(text,text,text,numeric,numeric,text,text,date)
  from public, anon, authenticated;
grant execute on function public.create_my_goal(text,text,text,numeric,numeric,text,text,date)
  to authenticated;
revoke all on function public.record_my_goal_progress(uuid,numeric)
  from public, anon, authenticated;
grant execute on function public.record_my_goal_progress(uuid,numeric) to authenticated;
revoke all on function public.set_my_goal_status(uuid,text) from public, anon, authenticated;
grant execute on function public.set_my_goal_status(uuid,text) to authenticated;
revoke all on function public.delete_my_goal(uuid) from public, anon, authenticated;
grant execute on function public.delete_my_goal(uuid) to authenticated;
revoke all on function public.get_my_goals() from public, anon, authenticated;
grant execute on function public.get_my_goals() to authenticated;

commit;
