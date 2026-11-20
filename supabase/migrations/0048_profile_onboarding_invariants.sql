begin;

update public.profiles
set social_handle=lower(trim(social_handle))
where social_handle is not null
  and social_handle is distinct from lower(trim(social_handle));

alter table public.profiles
  drop constraint if exists profiles_social_handle_format,
  add constraint profiles_social_handle_format
    check (social_handle is null or social_handle ~ '^[a-z0-9_-]{3,30}$'),
  add constraint profiles_review_schedule_pair
    check ((review_day_of_week is null) = (review_time_local is null));

alter table public.practice_profiles
  add constraint practice_profiles_why_text_length
    check (why_text is null or length(why_text)<=2000),
  add constraint practice_profiles_goal_text_length
    check (goal_text is null or length(goal_text)<=2000);

create or replace function private.validate_profile_identity_settings()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.social_handle is not null then
    new.social_handle := lower(trim(new.social_handle));
  end if;

  new.timezone := trim(new.timezone);

  if length(new.timezone) not between 1 and 100
     or not exists(
       select 1
       from pg_catalog.pg_timezone_names z
       where z.name=new.timezone
     ) then
    raise exception 'invalid_timezone' using errcode='23514';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_profile_identity_settings()
  from public, anon, authenticated;

drop trigger if exists profiles_validate_identity_settings on public.profiles;
create trigger profiles_validate_identity_settings
before insert or update of social_handle,timezone
on public.profiles
for each row
execute function private.validate_profile_identity_settings();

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
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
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
    onboarding_completed_at=coalesce(
      public.profiles.onboarding_completed_at,
      excluded.onboarding_completed_at
    );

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

create or replace function public.update_profile_settings(
  p_display_name text,
  p_social_handle text,
  p_current_situation public.current_situation,
  p_why_text text,
  p_goal_text text,
  p_realistic_min_sessions_per_week smallint,
  p_normal_sessions_per_week smallint,
  p_review_day_of_week smallint,
  p_review_time_local time,
  p_timezone text
)
returns public.practice_profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_before public.practice_profiles;
  v_after public.practice_profiles;
  v_old_review_day smallint;
  v_old_review_time time;
  v_old_timezone text;
  v_new_timezone text;
  v_handle text := nullif(lower(trim(coalesce(p_social_handle,''))),'');
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if length(trim(coalesce(p_display_name,''))) not between 1 and 80 then
    raise exception 'invalid_display_name' using errcode='23514';
  end if;

  if v_handle is not null and v_handle !~ '^[a-z0-9_-]{3,30}$' then
    raise exception 'invalid_social_handle' using errcode='23514';
  end if;

  if p_realistic_min_sessions_per_week < 0
     or p_realistic_min_sessions_per_week > 21
     or p_normal_sessions_per_week < 0
     or p_normal_sessions_per_week > 21
     or p_realistic_min_sessions_per_week > p_normal_sessions_per_week then
    raise exception 'invalid_weekly_rhythm' using errcode='23514';
  end if;

  if p_review_day_of_week is not null
     and (p_review_day_of_week < 1 or p_review_day_of_week > 7) then
    raise exception 'invalid_review_day' using errcode='23514';
  end if;

  if (p_review_day_of_week is null) <> (p_review_time_local is null) then
    raise exception 'review_day_and_time_must_be_set_together' using errcode='23514';
  end if;

  if length(coalesce(p_why_text,''))>2000
     or length(coalesce(p_goal_text,''))>2000 then
    raise exception 'profile_text_too_long' using errcode='22001';
  end if;

  select *
  into v_before
  from public.practice_profiles
  where user_id=v_user_id
  for update;

  if not found then
    raise exception 'practice_profile_not_found' using errcode='P0002';
  end if;

  select review_day_of_week,review_time_local,timezone
  into v_old_review_day,v_old_review_time,v_old_timezone
  from public.profiles
  where user_id=v_user_id
  for update;

  v_new_timezone := coalesce(nullif(trim(p_timezone),''),v_old_timezone);

  update public.profiles
  set display_name=trim(p_display_name),
      social_handle=v_handle,
      review_day_of_week=p_review_day_of_week,
      review_time_local=p_review_time_local,
      timezone=v_new_timezone
  where user_id=v_user_id;

  update public.practice_profiles
  set current_situation=p_current_situation,
      why_text=nullif(trim(p_why_text),''),
      goal_text=nullif(trim(p_goal_text),''),
      realistic_min_sessions_per_week=p_realistic_min_sessions_per_week,
      normal_sessions_per_week=p_normal_sessions_per_week
  where user_id=v_user_id
  returning * into v_after;

  if v_before.goal_text is distinct from v_after.goal_text then
    insert into public.practice_profile_changes(
      user_id,field_name,old_value,new_value,source
    ) values (
      v_user_id,'goal_text',
      to_jsonb(v_before.goal_text),to_jsonb(v_after.goal_text),'settings'
    );
  end if;

  if v_before.realistic_min_sessions_per_week
     is distinct from v_after.realistic_min_sessions_per_week then
    insert into public.practice_profile_changes(
      user_id,field_name,old_value,new_value,source
    ) values (
      v_user_id,'realistic_min_sessions_per_week',
      to_jsonb(v_before.realistic_min_sessions_per_week),
      to_jsonb(v_after.realistic_min_sessions_per_week),
      'settings'
    );
  end if;

  if v_before.normal_sessions_per_week
     is distinct from v_after.normal_sessions_per_week then
    insert into public.practice_profile_changes(
      user_id,field_name,old_value,new_value,source
    ) values (
      v_user_id,'normal_sessions_per_week',
      to_jsonb(v_before.normal_sessions_per_week),
      to_jsonb(v_after.normal_sessions_per_week),
      'settings'
    );
  end if;

  if v_old_review_day is distinct from p_review_day_of_week then
    insert into public.practice_profile_changes(
      user_id,field_name,old_value,new_value,source
    ) values (
      v_user_id,'review_day_of_week',
      to_jsonb(v_old_review_day),to_jsonb(p_review_day_of_week),'settings'
    );
  end if;

  if v_old_review_time is distinct from p_review_time_local then
    insert into public.practice_profile_changes(
      user_id,field_name,old_value,new_value,source
    ) values (
      v_user_id,'review_time_local',
      to_jsonb(v_old_review_time::text),
      to_jsonb(p_review_time_local::text),
      'settings'
    );
  end if;

  if v_old_review_day is distinct from p_review_day_of_week
     or v_old_review_time is distinct from p_review_time_local
     or v_old_timezone is distinct from v_new_timezone then
    perform private.reconcile_weekly_review_reminders(v_user_id,now(),2);
  end if;

  return v_after;
end;
$$;

revoke all on function public.update_profile_settings(
  text,text,public.current_situation,text,text,smallint,smallint,smallint,time,text
) from public, anon, authenticated;
grant execute on function public.update_profile_settings(
  text,text,public.current_situation,text,text,smallint,smallint,smallint,time,text
) to authenticated;

commit;
