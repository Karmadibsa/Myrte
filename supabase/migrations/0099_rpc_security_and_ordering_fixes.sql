begin;

-- 1. Ensure no function in schema public remains executable by anon or PUBLIC
--    due to Supabase default privileges on early migrations.
revoke all on all functions in schema public from public, anon;
alter default privileges in schema public
  revoke execute on functions from public, anon;

-- 2. Restore non-calendar ordering in get_social_planned_sessions (from 0038)
--    while keeping the week-start privacy guard (from 0093), so hidden
--    planned_date / planned_week_start values cannot be inferred from row order.
create or replace function public.get_social_planned_sessions(
  p_limit integer default 20
)
returns table(
  session_id uuid,
  owner_user_id uuid,
  owner_display_name text,
  activity_label text,
  planned_date date,
  planned_time time,
  planned_week_start date
)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select
    s.id,
    s.user_id,
    p.display_name,
    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'activity_type'
      )
      then a.label
      else null
    end,
    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'planned_day'
      )
      then s.planned_date
      else null
    end,
    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'planned_exact_time'
      )
      then s.planned_time
      else null
    end,
    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'planned_day'
      )
      then s.planned_week_start
      else null
    end
  from public.sessions s
  join public.profiles p on p.user_id=s.user_id
  join public.activity_types a on a.id=s.activity_type_id
  where auth.uid() is not null
    and s.user_id<>auth.uid()
    and s.origin='planned'
    and s.result_status is null
    and public.resolve_social_permission(
      s.user_id,auth.uid(),s.id,'planned_activity'
    )
  order by s.created_at desc, s.id
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;

revoke all on function public.get_social_planned_sessions(integer)
  from public, anon, authenticated;
grant execute on function public.get_social_planned_sessions(integer)
  to authenticated;

commit;
