begin;

-- Activity selection is a product rule, not a raw pivot-table write:
-- a user may only prefer a visible system activity or their own visible custom
-- activity. Custom activity hiding also removes its preference atomically.
grant select on public.activity_types to authenticated;
revoke insert, update, delete on public.activity_types from authenticated;

grant select on public.user_activity_preferences to authenticated;
revoke insert, update, delete on public.user_activity_preferences from authenticated;

create or replace function public.set_activity_preference(
  p_activity_type_id uuid,
  p_enabled boolean,
  p_sort_order smallint default 0
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if not p_enabled then
    delete from public.user_activity_preferences
    where user_id=v_user_id
      and activity_type_id=p_activity_type_id;
    return true;
  end if;

  if p_sort_order<0 then
    raise exception 'invalid_sort_order' using errcode='23514';
  end if;

  if not exists(
    select 1
    from public.activity_types a
    where a.id=p_activity_type_id
      and a.hidden_at is null
      and (a.is_system or a.owner_user_id=v_user_id)
  ) then
    raise exception 'activity_type_not_available' using errcode='23503';
  end if;

  insert into public.user_activity_preferences(
    user_id,activity_type_id,sort_order
  ) values (
    v_user_id,p_activity_type_id,p_sort_order
  )
  on conflict(user_id,activity_type_id) do update set
    sort_order=excluded.sort_order;

  return true;
end;
$$;
revoke all on function public.set_activity_preference(uuid,boolean,smallint)
  from public, anon, authenticated;
grant execute on function public.set_activity_preference(uuid,boolean,smallint)
  to authenticated;

create or replace function public.hide_custom_activity(
  p_activity_type_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  update public.activity_types
  set hidden_at=coalesce(hidden_at,now())
  where id=p_activity_type_id
    and not is_system
    and owner_user_id=v_user_id;

  if not found then
    raise exception 'custom_activity_not_found' using errcode='P0002';
  end if;

  delete from public.user_activity_preferences
  where user_id=v_user_id
    and activity_type_id=p_activity_type_id;

  return true;
end;
$$;
revoke all on function public.hide_custom_activity(uuid)
  from public, anon, authenticated;
grant execute on function public.hide_custom_activity(uuid)
  to authenticated;

commit;
