begin;

update public.practice_profile_changes
set old_value=null,
    new_value=null
where field_name='goal_text'
  and (old_value is not null or new_value is not null);

create or replace function private.minimize_practice_profile_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.field_name='goal_text' then
    new.old_value:=null;
    new.new_value:=null;
  end if;
  return new;
end;
$$;

revoke all on function private.minimize_practice_profile_change()
  from public, anon, authenticated;

drop trigger if exists practice_profile_changes_minimize
  on public.practice_profile_changes;

create trigger practice_profile_changes_minimize
before insert or update of field_name,old_value,new_value
on public.practice_profile_changes
for each row
execute function private.minimize_practice_profile_change();

alter table public.practice_profile_changes
  add constraint practice_profile_changes_goal_text_minimized
  check (
    field_name<>'goal_text'
    or (old_value is null and new_value is null)
  );

commit;
