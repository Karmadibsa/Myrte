begin;

revoke execute on function public.evaluate_trends(date)
  from authenticated, anon, public;

create or replace function public.evaluate_trends()
returns setof public.trends
language sql
security definer
set search_path = public
as $$
  select *
  from public.evaluate_trends(current_date);
$$;

revoke all on function public.evaluate_trends()
  from public, anon, authenticated;
grant execute on function public.evaluate_trends()
  to authenticated;

commit;
