begin;

-- Researcher operational views may retain pseudonymous study metadata for
-- withdrawn/opted-out participants, but behavioral product data must disappear
-- from the detailed participant read model as soon as research use is no longer
-- allowed.
create or replace function public.admin_participant_summary(p_participant_code text)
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
  app_version_at_entry text
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  return query
  select
    sp.participant_code,
    sp.study_version,
    sp.enrolled_at,
    sp.consent_verified_at,
    sp.withdrawn_at,
    sp.study_completed_at,
    case
      when sp.research_data_allowed and sp.withdrawn_at is null
      then p.onboarding_completed_at
      else null
    end,
    case
      when sp.research_data_allowed and sp.withdrawn_at is null
      then (
        select max(coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at))
        from public.sessions s
        where s.user_id=sp.user_id
      )
      else null
    end,
    greatest(
      0,
      floor(extract(epoch from (now()-sp.enrolled_at))/604800)::int
    ),
    case
      when sp.research_data_allowed and sp.withdrawn_at is null
      then exists(
        select 1
        from public.weekly_reviews wr
        where wr.user_id=sp.user_id
          and wr.week_start=(
            current_date-(extract(isodow from current_date)::int-1)
          )::date
      )
      else null
    end,
    sp.app_version_at_entry
  from private.study_participants sp
  left join public.profiles p on p.user_id=sp.user_id
  where sp.participant_code=p_participant_code;
end;
$$;

revoke all on function public.admin_participant_summary(text)
  from public, anon, authenticated;
grant execute on function public.admin_participant_summary(text)
  to authenticated;

commit;
