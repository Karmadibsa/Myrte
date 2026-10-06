begin;

create or replace function private.validate_weekly_review_week()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_timezone text;
  v_local_date date;
  v_current_week_start date;
begin
  select coalesce(p.timezone,'Europe/Paris')
  into v_timezone
  from public.profiles p
  where p.user_id=new.user_id;

  v_timezone:=coalesce(v_timezone,'Europe/Paris');
  v_local_date:=(now() at time zone v_timezone)::date;
  v_current_week_start:=
    v_local_date-(extract(isodow from v_local_date)::int-1);

  if extract(isodow from new.week_start)<>1 then
    raise exception 'week_start_must_be_monday' using errcode='23514';
  end if;

  if new.week_start>v_current_week_start then
    raise exception 'weekly_review_in_future' using errcode='23514';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_weekly_review_week()
  from public, anon, authenticated;

drop trigger if exists weekly_reviews_validate_week
  on public.weekly_reviews;

create trigger weekly_reviews_validate_week
before insert or update of week_start,user_id
on public.weekly_reviews
for each row
execute function private.validate_weekly_review_week();

revoke execute on function public.submit_weekly_review(
  date,text,public.weekly_change_answer
) from authenticated, anon, public;

commit;
