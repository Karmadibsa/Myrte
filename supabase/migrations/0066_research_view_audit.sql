begin;

create or replace function public.admin_cohort_overview()
returns table(
  participants_count bigint,
  onboarding_completed_count bigint,
  active_last_7_days_count bigint,
  weekly_reviews_last_7_days_count bigint,
  sessions_last_7_days_count bigint,
  trends_last_42_days_count bigint,
  encouragements_last_42_days_count bigint,
  support_requests_last_42_days_count bigint
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type
  ) values (
    auth.uid(),'research_cohort_overview_viewed','study_cohort'
  );

  return query
  with cohort as (
    select sp.user_id
    from private.study_participants sp
    where sp.user_id is not null
      and sp.withdrawn_at is null
      and sp.research_data_allowed
  )
  select
    (select count(*) from cohort),
    (select count(*) from cohort c
      join public.profiles p on p.user_id=c.user_id
      where p.onboarding_completed_at is not null),
    (select count(*) from cohort c where exists(
      select 1
      from public.sessions s
      where s.user_id=c.user_id
        and coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at)
            >= now()-interval '7 days'
    )),
    (select count(*) from public.weekly_reviews wr
      join cohort c on c.user_id=wr.user_id
      where wr.completed_at>=now()-interval '7 days'),
    (select count(*) from public.sessions s
      join cohort c on c.user_id=s.user_id
      where coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at)
            >= now()-interval '7 days'),
    (select count(*) from public.trends t
      join cohort c on c.user_id=t.user_id
      where t.generated_at>=now()-interval '42 days'),
    (select count(*) from public.encouragements e
      join cohort c on c.user_id=e.sender_user_id
      where e.created_at>=now()-interval '42 days'),
    (select count(*) from public.support_requests sr
      join cohort c on c.user_id=sr.requester_user_id
      where sr.created_at>=now()-interval '42 days');
end;
$$;

revoke all on function public.admin_cohort_overview()
  from public, anon, authenticated;
grant execute on function public.admin_cohort_overview()
  to authenticated;

create or replace function public.admin_participant_list()
returns table(
  participant_code text,
  study_version text,
  enrolled_at timestamptz,
  consent_verified_at timestamptz,
  withdrawn_at timestamptz,
  study_completed_at timestamptz,
  research_data_allowed boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type
  ) values (
    auth.uid(),'research_participant_list_viewed','study_cohort'
  );

  return query
  select
    sp.participant_code,
    sp.study_version,
    sp.enrolled_at,
    sp.consent_verified_at,
    sp.withdrawn_at,
    sp.study_completed_at,
    sp.research_data_allowed
  from private.study_participants sp
  order by sp.participant_code;
end;
$$;

revoke all on function public.admin_participant_list()
  from public, anon, authenticated;
grant execute on function public.admin_participant_list()
  to authenticated;

create or replace function public.admin_study_status()
returns table(
  participant_code text,
  action_type text,
  due_at timestamptz,
  status text,
  completed_at timestamptz
)
language plpgsql
security definer
set search_path = private, public
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type
  ) values (
    auth.uid(),'research_study_status_viewed','study_cohort'
  );

  return query
  select
    sp.participant_code,
    sa.action_type::text,
    sa.due_at,
    sa.status::text,
    sa.completed_at
  from private.study_participants sp
  join private.study_actions sa
    on sa.study_participant_id=sp.id
  order by sp.participant_code,sa.due_at nulls last,sa.created_at;
end;
$$;

revoke all on function public.admin_study_status()
  from public, anon, authenticated;
grant execute on function public.admin_study_status()
  to authenticated;

commit;
