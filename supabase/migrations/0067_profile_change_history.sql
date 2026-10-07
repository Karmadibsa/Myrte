begin;

alter table public.practice_profile_changes
  add constraint practice_profile_changes_field_name_allowed
  check (
    field_name in (
      'current_situation',
      'goal_text',
      'realistic_min_sessions_per_week',
      'normal_sessions_per_week',
      'review_day_of_week',
      'review_time_local'
    )
  );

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

  if v_before.current_situation is distinct from v_after.current_situation then
    insert into public.practice_profile_changes(
      user_id,field_name,old_value,new_value,source
    ) values (
      v_user_id,'current_situation',
      to_jsonb(v_before.current_situation::text),
      to_jsonb(v_after.current_situation::text),
      'settings'
    );
  end if;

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
