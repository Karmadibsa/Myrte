begin;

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
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  if extract(isodow from p_week_start)<>1 then
    raise exception 'week_start_must_be_monday' using errcode='23514';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,target_id,metadata
  ) values (
    auth.uid(),
    'research_h1_weekly_metrics_viewed',
    'study_cohort',
    p_week_start::text,
    jsonb_build_object('week_start',p_week_start)
  );

  return query
  select
    sp.participant_code,
    count(s.*) filter(where s.origin='planned'),
    count(s.*) filter(where s.result_status='completed_as_planned'),
    count(s.*) filter(where s.result_status='completed_adapted'),
    count(s.*) filter(where s.result_status='cancelled'),
    count(s.*) filter(where s.result_status='completed_spontaneous'),
    (
      select count(*)
      from public.session_planning_events e
      where e.user_id=sp.user_id
        and e.event_type<>'created'
        and (e.occurred_at at time zone coalesce(p.timezone,'Europe/Paris'))::date>=p_week_start
        and (e.occurred_at at time zone coalesce(p.timezone,'Europe/Paris'))::date<p_week_start+7
    ),
    exists(
      select 1
      from public.weekly_reviews wr
      where wr.user_id=sp.user_id
        and wr.week_start=p_week_start
    )
  from private.study_participants sp
  left join public.profiles p
    on p.user_id=sp.user_id
  left join public.sessions s
    on s.user_id=sp.user_id
   and (
     (
       s.origin='planned'
       and coalesce(s.planned_date,s.planned_week_start)>=p_week_start
       and coalesce(s.planned_date,s.planned_week_start)<p_week_start+7
     )
     or
     (
       s.origin='spontaneous'
       and (s.actual_started_at at time zone coalesce(p.timezone,'Europe/Paris'))::date>=p_week_start
       and (s.actual_started_at at time zone coalesce(p.timezone,'Europe/Paris'))::date<p_week_start+7
     )
   )
  where sp.research_data_allowed
    and sp.withdrawn_at is null
  group by sp.id,sp.participant_code,sp.user_id,p.timezone
  order by sp.participant_code;
end;
$$;

revoke all on function public.admin_h1_weekly_metrics(date)
  from public, anon, authenticated;
grant execute on function public.admin_h1_weekly_metrics(date)
  to authenticated;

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
security definer
set search_path = public, private
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,metadata
  ) values (
    auth.uid(),
    'research_h2_metrics_viewed',
    'study_cohort',
    jsonb_build_object(
      'participant_count',
      (
        select count(*)
        from private.study_participants sp
        where sp.research_data_allowed
          and sp.withdrawn_at is null
      )
    )
  );

  return query
  select
    sp.participant_code,
    (
      select count(*)
      from public.friendships f
      where f.status='accepted'
        and sp.user_id in(f.requester_user_id,f.addressee_user_id)
    ),
    (
      select count(*)
      from public.close_friend_flags c
      where c.owner_user_id=sp.user_id
        and c.enabled
    ),
    (
      select count(*)
      from public.encouragements e
      where e.sender_user_id=sp.user_id
    ),
    (
      select count(*)
      from public.encouragements e
      where e.recipient_user_id=sp.user_id
    ),
    (
      select count(*)
      from public.support_requests sr
      where sr.requester_user_id=sp.user_id
    ),
    (
      select count(*)
      from public.support_request_recipients rr
      where rr.recipient_user_id=sp.user_id
    ),
    (
      select count(*)
      from public.support_request_recipients rr
      where rr.recipient_user_id=sp.user_id
        and rr.responded_at is not null
    )
  from private.study_participants sp
  where sp.research_data_allowed
    and sp.withdrawn_at is null
  order by sp.participant_code;
end;
$$;

revoke all on function public.admin_h2_metrics()
  from public, anon, authenticated;
grant execute on function public.admin_h2_metrics()
  to authenticated;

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
  v_timezone text;
  v_local_today date;
  v_current_week_start date;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  select *
  into v_participant
  from private.study_participants sp
  where sp.participant_code=p_participant_code;

  if not found then
    return;
  end if;

  select coalesce(p.timezone,'Europe/Paris')
  into v_timezone
  from public.profiles p
  where p.user_id=v_participant.user_id;

  v_timezone:=coalesce(v_timezone,'Europe/Paris');
  v_local_today:=(now() at time zone v_timezone)::date;
  v_current_week_start:=
    v_local_today-(extract(isodow from v_local_today)::int-1);

  v_behavior_visible:=
    v_participant.research_data_allowed
    and v_participant.withdrawn_at is null;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,target_id,metadata
  ) values (
    auth.uid(),
    'research_participant_summary_viewed',
    'study_participant',
    p_participant_code,
    jsonb_build_object(
      'behavioral_data_visible',v_behavior_visible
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
      when v_behavior_visible then p.onboarding_completed_at
      else null
    end,
    case
      when v_behavior_visible then (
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
      when v_behavior_visible then exists(
        select 1
        from public.weekly_reviews wr
        where wr.user_id=v_participant.user_id
          and wr.week_start=v_current_week_start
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
