begin;

create or replace function public.get_my_admin_roles()
returns setof text
language sql
stable
security definer
set search_path = public, private
as $$
  select ar.role::text
  from private.admin_roles ar
  where ar.user_id = auth.uid()
    and ar.active
    and (auth.jwt() ->> 'aal') = 'aal2';
$$;
revoke all on function public.get_my_admin_roles() from public;
grant execute on function public.get_my_admin_roles() to authenticated;

create or replace function public.complete_onboarding(
  p_display_name text,
  p_social_handle text,
  p_current_situation public.current_situation,
  p_why_text text,
  p_goal_text text,
  p_realistic_min_sessions_per_week smallint,
  p_normal_sessions_per_week smallint,
  p_activity_type_ids uuid[],
  p_timezone text default 'Europe/Paris'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_handle text := nullif(lower(trim(p_social_handle)), '');
  v_activity_id uuid;
  v_order smallint := 0;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if length(trim(p_display_name)) not between 1 and 80 then
    raise exception 'invalid_display_name' using errcode='23514';
  end if;
  if v_handle is not null and v_handle !~ '^[a-z0-9_-]{3,30}$' then
    raise exception 'invalid_social_handle' using errcode='23514';
  end if;
  if p_realistic_min_sessions_per_week < 0 or p_normal_sessions_per_week < 0
     or p_realistic_min_sessions_per_week > p_normal_sessions_per_week
     or p_normal_sessions_per_week > 21 then
    raise exception 'invalid_session_rhythm' using errcode='23514';
  end if;

  insert into public.profiles(
    user_id,display_name,social_handle,timezone,onboarding_completed_at
  ) values (
    v_user_id,trim(p_display_name),v_handle,p_timezone,now()
  )
  on conflict (user_id) do update set
    display_name=excluded.display_name,
    social_handle=excluded.social_handle,
    timezone=excluded.timezone,
    onboarding_completed_at=coalesce(public.profiles.onboarding_completed_at, excluded.onboarding_completed_at);

  insert into public.practice_profiles(
    user_id,current_situation,why_text,goal_text,realistic_min_sessions_per_week,normal_sessions_per_week
  ) values (
    v_user_id,p_current_situation,nullif(trim(p_why_text),''),nullif(trim(p_goal_text),''),
    p_realistic_min_sessions_per_week,p_normal_sessions_per_week
  )
  on conflict (user_id) do update set
    current_situation=excluded.current_situation,
    why_text=excluded.why_text,
    goal_text=excluded.goal_text,
    realistic_min_sessions_per_week=excluded.realistic_min_sessions_per_week,
    normal_sessions_per_week=excluded.normal_sessions_per_week;

  delete from public.user_activity_preferences where user_id=v_user_id;
  foreach v_activity_id in array coalesce(p_activity_type_ids,'{}') loop
    if not exists (
      select 1 from public.activity_types a
      where a.id=v_activity_id and a.hidden_at is null and (a.is_system or a.owner_user_id=v_user_id)
    ) then
      raise exception 'activity_type_not_available' using errcode='23503';
    end if;
    insert into public.user_activity_preferences(user_id,activity_type_id,sort_order)
    values(v_user_id,v_activity_id,v_order)
    on conflict do nothing;
    v_order := v_order + 1;
  end loop;
end;
$$;
revoke all on function public.complete_onboarding(text,text,public.current_situation,text,text,smallint,smallint,uuid[],text) from public;
grant execute on function public.complete_onboarding(text,text,public.current_situation,text,text,smallint,smallint,uuid[],text) to authenticated;

create or replace function public.create_custom_activity(
  p_label text,
  p_supports_duration boolean default true,
  p_supports_distance boolean default false
)
returns public.activity_types
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_activity public.activity_types;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if length(trim(p_label)) not between 1 and 80 then
    raise exception 'invalid_activity_label' using errcode='23514';
  end if;
  insert into public.activity_types(label,supports_duration,supports_distance,is_system,owner_user_id)
  values(trim(p_label),p_supports_duration,p_supports_distance,false,v_user_id)
  returning * into v_activity;
  return v_activity;
end;
$$;
revoke all on function public.create_custom_activity(text,boolean,boolean) from public;
grant execute on function public.create_custom_activity(text,boolean,boolean) to authenticated;

commit;
