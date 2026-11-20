begin;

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
  v_activity_count integer := cardinality(coalesce(p_activity_type_ids,'{}'::uuid[]));
  v_existing_completed_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text,1));

  select p.onboarding_completed_at
  into v_existing_completed_at
  from public.profiles p
  where p.user_id=v_user_id
  for update;

  if v_existing_completed_at is not null then
    raise exception 'onboarding_already_completed' using errcode='23514';
  end if;

  if length(trim(coalesce(p_display_name,''))) not between 1 and 80 then
    raise exception 'invalid_display_name' using errcode='23514';
  end if;

  if v_handle is not null and v_handle !~ '^[a-z0-9_-]{3,30}$' then
    raise exception 'invalid_social_handle' using errcode='23514';
  end if;

  if length(coalesce(p_why_text,''))>2000
     or length(coalesce(p_goal_text,''))>2000 then
    raise exception 'profile_text_too_long' using errcode='22001';
  end if;

  if p_realistic_min_sessions_per_week < 0
     or p_normal_sessions_per_week < 0
     or p_realistic_min_sessions_per_week > p_normal_sessions_per_week
     or p_normal_sessions_per_week > 21 then
    raise exception 'invalid_session_rhythm' using errcode='23514';
  end if;

  if v_activity_count>30 then
    raise exception 'too_many_activity_types' using errcode='23514';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_activity_type_ids,'{}'::uuid[])) x
    where x is null
  ) then
    raise exception 'null_activity_type' using errcode='23502';
  end if;

  if v_activity_count <> (
    select count(distinct x)
    from unnest(coalesce(p_activity_type_ids,'{}'::uuid[])) x
  ) then
    raise exception 'duplicate_activity_type' using errcode='23514';
  end if;

  insert into public.profiles(
    user_id,display_name,social_handle,timezone,onboarding_completed_at
  ) values (
    v_user_id,
    trim(p_display_name),
    v_handle,
    coalesce(nullif(trim(p_timezone),''),'Europe/Paris'),
    now()
  )
  on conflict (user_id) do update set
    display_name=excluded.display_name,
    social_handle=excluded.social_handle,
    timezone=excluded.timezone,
    onboarding_completed_at=excluded.onboarding_completed_at
  where public.profiles.onboarding_completed_at is null;

  insert into public.practice_profiles(
    user_id,current_situation,why_text,goal_text,
    realistic_min_sessions_per_week,normal_sessions_per_week
  ) values (
    v_user_id,
    p_current_situation,
    nullif(trim(p_why_text),''),
    nullif(trim(p_goal_text),''),
    p_realistic_min_sessions_per_week,
    p_normal_sessions_per_week
  )
  on conflict (user_id) do update set
    current_situation=excluded.current_situation,
    why_text=excluded.why_text,
    goal_text=excluded.goal_text,
    realistic_min_sessions_per_week=excluded.realistic_min_sessions_per_week,
    normal_sessions_per_week=excluded.normal_sessions_per_week;

  delete from public.user_activity_preferences
  where user_id=v_user_id;

  foreach v_activity_id in array coalesce(p_activity_type_ids,'{}'::uuid[]) loop
    if not exists (
      select 1
      from public.activity_types a
      where a.id=v_activity_id
        and a.hidden_at is null
        and (a.is_system or a.owner_user_id=v_user_id)
    ) then
      raise exception 'activity_type_not_available' using errcode='23503';
    end if;

    insert into public.user_activity_preferences(
      user_id,activity_type_id,sort_order
    ) values (
      v_user_id,v_activity_id,v_order
    );

    v_order := v_order+1;
  end loop;
end;
$$;

revoke all on function public.complete_onboarding(
  text,text,public.current_situation,text,text,smallint,smallint,uuid[],text
) from public, anon, authenticated;
grant execute on function public.complete_onboarding(
  text,text,public.current_situation,text,text,smallint,smallint,uuid[],text
) to authenticated;

commit;
