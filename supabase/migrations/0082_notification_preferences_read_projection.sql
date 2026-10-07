begin;

revoke select on public.notification_preferences from authenticated;

create or replace function public.get_my_notification_preferences()
returns table(
  category public.notification_category,
  enabled boolean,
  quiet_hours_start time,
  quiet_hours_end time
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  return query
  select
    np.category,
    np.enabled,
    np.quiet_hours_start,
    np.quiet_hours_end
  from public.notification_preferences np
  where np.user_id=v_user_id
  order by np.category;
end;
$$;

revoke all on function public.get_my_notification_preferences()
  from public, anon, authenticated;
grant execute on function public.get_my_notification_preferences()
  to authenticated;

commit;
