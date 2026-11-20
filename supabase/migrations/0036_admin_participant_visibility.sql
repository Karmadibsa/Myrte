begin;

drop function if exists public.admin_participant_summary(text);

create function public.admin_participant_summary(p_participant_code text)
returns table(
  participant_code text,
  study_version text,
  enrolled_at timestamptz,
  consent_verified_at timestamptz,
  withdrawn_at timestamptz,
  study_completed_at timestamptz,
  onboarding_completed_at timestamptz,
  last_structured_activity_at timestamptz,
  weeks_since_enrollment integer,
  current_week_review_completed boolean,
  app_version_at_entry text,
  behavioral_data_visible boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_participant private.study_participants;
  v_behavior_visible boolean;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  select * into v_participant
  from private.study_participants sp
  where sp.participant_code=p_participant_code;

  if not found then
    return;
  end if;

  v_behavior_visible :=
    v_participant.research_data_allowed
    and v_participant.withdrawn_at is null;

  insert into private.admin_audit_log(
    admin_user_id,
    action_type,
    target_type,
    target_id,
    metadata
  ) values (
    auth.uid(),
    'research_participant_summary_viewed',
    'study_participant',
    p_participant_code,
    jsonb_build_object(
      'behavioral_data_visible',
      v_behavior_visible
    )
  );

  return query
  select
    v_participant.participant_code,
    v_participant.study_version,
    v_participant.enrolled_at,
    v_participant.consent_verified_at,
    v_participant.withdrawn_at,
    v_participant.study_completed_at,
    case
      when v_behavior_visible
      then p.onboarding_completed_at
      else null
    end,
    case
      when v_behavior_visible
      then (
        select max(coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at))
        from public.sessions s
        where s.user_id=v_participant.user_id
      )
      else null
    end,
    greatest(
      0,
      floor(
        extract(epoch from (now()-v_participant.enrolled_at))/604800
      )::int
    ),
    case
      when v_behavior_visible
      then exists(
        select 1
        from public.weekly_reviews wr
        where wr.user_id=v_participant.user_id
          and wr.week_start=(
            current_date-(extract(isodow from current_date)::int-1)
          )::date
      )
      else null
    end,
    v_participant.app_version_at_entry,
    v_behavior_visible
  from (select 1) base
  left join public.profiles p
    on p.user_id=v_participant.user_id;
end;
$$;

revoke all on function public.admin_participant_summary(text)
  from public, anon, authenticated;
grant execute on function public.admin_participant_summary(text)
  to authenticated;

commit;
