begin;

alter table public.sessions
  drop constraint if exists sessions_planned_duration_minutes_check,
  drop constraint if exists sessions_planned_distance_meters_check,
  drop constraint if exists sessions_actual_duration_minutes_check,
  drop constraint if exists sessions_actual_distance_meters_check;

alter table public.sessions
  add constraint sessions_planned_duration_minutes_bounds
    check (
      planned_duration_minutes is null
      or planned_duration_minutes between 1 and 10080
    ),
  add constraint sessions_planned_distance_meters_bounds
    check (
      planned_distance_meters is null
      or planned_distance_meters between 1 and 10000000
    ),
  add constraint sessions_actual_duration_minutes_bounds
    check (
      actual_duration_minutes is null
      or actual_duration_minutes between 1 and 10080
    ),
  add constraint sessions_actual_distance_meters_bounds
    check (
      actual_distance_meters is null
      or actual_distance_meters between 1 and 10000000
    );

commit;
