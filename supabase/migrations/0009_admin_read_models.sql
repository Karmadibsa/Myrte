begin;

create or replace function private.has_active_admin_role(p_role private.admin_role)
returns boolean
language sql
stable
security definer
set search_path = private, public
as $$
  select coalesce((auth.jwt()->>'aal')='aal2',false)
     and exists(
       select 1 from private.admin_roles ar
       where ar.user_id=auth.uid() and ar.role=p_role and ar.active and ar.revoked_at is null
     );
$$;
revoke all on function private.has_active_admin_role(private.admin_role) from public, anon, authenticated;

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
stable
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;
  return query
  with cohort as (
    select sp.user_id from private.study_participants sp
    where sp.user_id is not null and sp.withdrawn_at is null and sp.research_data_allowed
  )
  select
    (select count(*) from private.study_participants sp where sp.withdrawn_at is null),
    (select count(*) from cohort c join public.profiles p on p.user_id=c.user_id where p.onboarding_completed_at is not null),
    (select count(*) from cohort c where exists(
      select 1 from public.sessions s where s.user_id=c.user_id and coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at) >= now()-interval '7 days'
    )),
    (select count(*) from public.weekly_reviews wr join cohort c on c.user_id=wr.user_id where wr.completed_at >= now()-interval '7 days'),
    (select count(*) from public.sessions s join cohort c on c.user_id=s.user_id where coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at) >= now()-interval '7 days'),
    (select count(*) from public.trends t join cohort c on c.user_id=t.user_id where t.generated_at >= now()-interval '42 days'),
    (select count(*) from public.encouragements e join cohort c on c.user_id=e.sender_user_id where e.created_at >= now()-interval '42 days'),
    (select count(*) from public.support_requests sr join cohort c on c.user_id=sr.requester_user_id where sr.created_at >= now()-interval '42 days');
end;
$$;
revoke all on function public.admin_cohort_overview() from public;
grant execute on function public.admin_cohort_overview() to authenticated;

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
  select sp.participant_code,
         sp.study_version,
         sp.enrolled_at,
         sp.consent_verified_at,
         sp.withdrawn_at,
         sp.study_completed_at,
         p.onboarding_completed_at,
         (select max(coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at)) from public.sessions s where s.user_id=sp.user_id),
         greatest(0,floor(extract(epoch from (now()-sp.enrolled_at))/604800)::int),
         exists(select 1 from public.weekly_reviews wr where wr.user_id=sp.user_id and wr.week_start=(current_date-(extract(isodow from current_date)::int-1))::date),
         sp.app_version_at_entry
  from private.study_participants sp
  left join public.profiles p on p.user_id=sp.user_id
  where sp.participant_code=p_participant_code;
end;
$$;
revoke all on function public.admin_participant_summary(text) from public;
grant execute on function public.admin_participant_summary(text) to authenticated;

create or replace function public.admin_h1_weekly_metrics(p_week_start date)
returns table(
  participant_code text,
  planned_count bigint,
  completed_as_planned_count bigint,
  completed_adapted_count bigint,
  cancelled_count bigint,
  spontaneous_count bigint,
  rescheduled_events_count bigint,
  weekly_review_completed boolean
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
  if extract(isodow from p_week_start)<>1 then raise exception 'week_start_must_be_monday' using errcode='23514'; end if;
  return query
  select sp.participant_code,
    count(s.*) filter(where s.origin='planned'),
    count(s.*) filter(where s.result_status='completed_as_planned'),
    count(s.*) filter(where s.result_status='completed_adapted'),
    count(s.*) filter(where s.result_status='cancelled'),
    count(s.*) filter(where s.result_status='completed_spontaneous'),
    (select count(*) from public.session_planning_events e where e.user_id=sp.user_id and e.event_type<>'created'
       and e.occurred_at::date>=p_week_start and e.occurred_at::date<p_week_start+7),
    exists(select 1 from public.weekly_reviews wr where wr.user_id=sp.user_id and wr.week_start=p_week_start)
  from private.study_participants sp
  left join public.sessions s on s.user_id=sp.user_id and (
    (s.origin='planned' and coalesce(s.planned_date,s.planned_week_start)>=p_week_start and coalesce(s.planned_date,s.planned_week_start)<p_week_start+7)
    or (s.origin='spontaneous' and s.actual_started_at::date>=p_week_start and s.actual_started_at::date<p_week_start+7)
  )
  where sp.research_data_allowed and sp.withdrawn_at is null
  group by sp.id,sp.participant_code,sp.user_id
  order by sp.participant_code;
end;
$$;
revoke all on function public.admin_h1_weekly_metrics(date) from public;
grant execute on function public.admin_h1_weekly_metrics(date) to authenticated;

create or replace function public.admin_h2_metrics()
returns table(
  participant_code text,
  accepted_friendships_count bigint,
  close_friend_flags_count bigint,
  encouragements_sent_count bigint,
  encouragements_received_count bigint,
  support_requests_sent_count bigint,
  support_requests_received_count bigint,
  support_requests_responded_count bigint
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
  select sp.participant_code,
    (select count(*) from public.friendships f where f.status='accepted' and sp.user_id in(f.requester_user_id,f.addressee_user_id)),
    (select count(*) from public.close_friend_flags c where c.owner_user_id=sp.user_id and c.enabled),
    (select count(*) from public.encouragements e where e.sender_user_id=sp.user_id),
    (select count(*) from public.encouragements e where e.recipient_user_id=sp.user_id),
    (select count(*) from public.support_requests sr where sr.requester_user_id=sp.user_id),
    (select count(*) from public.support_request_recipients rr where rr.recipient_user_id=sp.user_id),
    (select count(*) from public.support_request_recipients rr where rr.recipient_user_id=sp.user_id and rr.responded_at is not null)
  from private.study_participants sp
  where sp.research_data_allowed and sp.withdrawn_at is null
  order by sp.participant_code;
end;
$$;
revoke all on function public.admin_h2_metrics() from public;
grant execute on function public.admin_h2_metrics() to authenticated;

create or replace function public.admin_study_status()
returns table(
  participant_code text,
  action_type text,
  due_at timestamptz,
  status text,
  completed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = private, public
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;
  return query
  select sp.participant_code,sa.action_type::text,sa.due_at,sa.status::text,sa.completed_at
  from private.study_participants sp
  join private.study_actions sa on sa.study_participant_id=sp.id
  order by sp.participant_code,sa.due_at nulls last,sa.created_at;
end;
$$;
revoke all on function public.admin_study_status() from public;
grant execute on function public.admin_study_status() to authenticated;

create or replace function public.admin_technical_summary()
returns table(
  unresolved_error_count bigint,
  critical_last_24h_count bigint,
  latest_release_version text,
  latest_release_deployed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = private, public
as $$
begin
  if not private.has_active_admin_role('technical_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;
  return query
  select
    (select count(*) from private.technical_events te where te.resolved_at is null and te.severity in('error','critical')),
    (select count(*) from private.technical_events te where te.severity='critical' and te.occurred_at>=now()-interval '24 hours'),
    r.version,r.deployed_at
  from (select 1) base
  left join lateral (
    select ar.version,ar.deployed_at from public.app_releases ar order by ar.deployed_at desc limit 1
  ) r on true;
end;
$$;
revoke all on function public.admin_technical_summary() from public;
grant execute on function public.admin_technical_summary() to authenticated;

commit;
