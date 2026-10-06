begin;

-- Research read models must only count participants whose research data is
-- currently allowed. A participant who opted out must not influence researcher
-- cohort metrics.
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
revoke all on function public.admin_cohort_overview() from public, anon, authenticated;
grant execute on function public.admin_cohort_overview() to authenticated;

-- Export research data through an explicit allowlist. Never use to_jsonb(row)
-- for research payloads: a future schema column must not silently become
-- exportable without a migration review.
create or replace function public.admin_export_research()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_payload jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  select jsonb_build_object(
    'export_version','myrte-research-export-v2',
    'generated_at',now(),
    'participants',coalesce(jsonb_agg(
      jsonb_build_object(
        'participant_code',sp.participant_code,
        'study_version',sp.study_version,
        'app_version_at_entry',sp.app_version_at_entry,
        'enrolled_at',sp.enrolled_at,
        'study_completed_at',sp.study_completed_at,

        'sessions',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'session_id',s.id,
              'origin',s.origin,
              'activity_type_id',s.activity_type_id,
              'actual_activity_type_id',s.actual_activity_type_id,
              'planning_precision',s.planning_precision,
              'planned_date',s.planned_date,
              'planned_time',s.planned_time,
              'planned_week_start',s.planned_week_start,
              'planned_duration_minutes',s.planned_duration_minutes,
              'planned_distance_meters',s.planned_distance_meters,
              'current_planning_state',s.current_planning_state,
              'result_status',s.result_status,
              'actual_started_at',s.actual_started_at,
              'actual_duration_minutes',s.actual_duration_minutes,
              'actual_distance_meters',s.actual_distance_meters,
              'result_recorded_at',s.result_recorded_at,
              'created_at',s.created_at
            )
            order by s.created_at
          )
          from public.sessions s
          where s.user_id=sp.user_id
        ),'[]'::jsonb),

        'planning_events',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'planning_event_id',e.id,
              'session_id',e.session_id,
              'event_type',e.event_type,
              'previous_precision',e.previous_precision,
              'previous_date',e.previous_date,
              'previous_time',e.previous_time,
              'previous_week_start',e.previous_week_start,
              'new_precision',e.new_precision,
              'new_date',e.new_date,
              'new_time',e.new_time,
              'new_week_start',e.new_week_start,
              'occurred_at',e.occurred_at
            )
            order by e.occurred_at
          )
          from public.session_planning_events e
          where e.user_id=sp.user_id
        ),'[]'::jsonb),

        'result_reasons',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'session_id',rr.session_id,
              'reason_id',rr.reason_id,
              'priority',rr.priority
            )
          )
          from public.session_result_reasons rr
          join public.sessions s on s.id=rr.session_id
          where s.user_id=sp.user_id
        ),'[]'::jsonb),

        'planning_event_reasons',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'planning_event_id',pr.planning_event_id,
              'reason_id',pr.reason_id,
              'priority',pr.priority
            )
          )
          from public.planning_event_reasons pr
          join public.session_planning_events pe on pe.id=pr.planning_event_id
          where pe.user_id=sp.user_id
        ),'[]'::jsonb),

        'adaptations',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'session_id',a.session_id,
              'changed_duration',a.changed_duration,
              'changed_distance',a.changed_distance,
              'changed_activity',a.changed_activity,
              'changed_timing',a.changed_timing,
              'changed_perceived_intensity',a.changed_perceived_intensity,
              'changed_other',a.changed_other
            )
          )
          from public.session_adaptations a
          join public.sessions s on s.id=a.session_id
          where s.user_id=sp.user_id
        ),'[]'::jsonb),

        'feelings',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'session_id',sf.session_id,
              'feeling_score',sf.feeling_score,
              'recorded_at',sf.recorded_at
            )
          )
          from public.session_feelings sf
          join public.sessions s on s.id=sf.session_id
          where s.user_id=sp.user_id
        ),'[]'::jsonb),

        'weekly_reviews',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'week_start',wr.week_start,
              'completed_at',wr.completed_at,
              'factual_snapshot',wr.factual_snapshot,
              'wants_change',wr.wants_change
            )
            order by wr.week_start
          )
          from public.weekly_reviews wr
          where wr.user_id=sp.user_id
        ),'[]'::jsonb),

        'weekly_adjustments',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'weekly_review_id',wa.weekly_review_id,
              'adjustment_type',wa.adjustment_type,
              'previous_value',wa.previous_value,
              'new_value',wa.new_value,
              'applied_at',wa.applied_at
            )
            order by wa.applied_at
          )
          from public.weekly_adjustments wa
          where wa.user_id=sp.user_id
        ),'[]'::jsonb),

        'trends',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'trend_id',t.id,
              'trend_type',t.trend_type,
              'window_start',t.window_start,
              'window_end',t.window_end,
              'generated_at',t.generated_at,
              'status',t.status,
              'title',t.title,
              'statement',t.statement,
              'numerator',t.numerator,
              'denominator',t.denominator,
              'evidence_summary',t.evidence_summary,
              'suppressed_until',t.suppressed_until,
              'linked_adjustment_id',t.linked_adjustment_id,
              'algorithm_version',t.algorithm_version
            )
            order by t.generated_at
          )
          from public.trends t
          where t.user_id=sp.user_id
        ),'[]'::jsonb),

        'trend_evidence',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'evidence_id',te.id,
              'trend_id',te.trend_id,
              'session_id',te.session_id,
              'planning_event_id',te.planning_event_id,
              'reason_id',te.reason_id,
              'evidence_type',te.evidence_type,
              'created_at',te.created_at
            )
          )
          from public.trend_evidence te
          join public.trends t on t.id=te.trend_id
          where t.user_id=sp.user_id
        ),'[]'::jsonb),

        'h2',jsonb_build_object(
          'accepted_friendships_count',(
            select count(*)
            from public.friendships f
            where f.status='accepted'
              and sp.user_id in(f.requester_user_id,f.addressee_user_id)
          ),
          'close_friend_flags_count',(
            select count(*)
            from public.close_friend_flags c
            where c.owner_user_id=sp.user_id and c.enabled
          ),
          'encouragements_sent_count',(
            select count(*) from public.encouragements e
            where e.sender_user_id=sp.user_id
          ),
          'encouragements_received_count',(
            select count(*) from public.encouragements e
            where e.recipient_user_id=sp.user_id
          ),
          'support_requests_sent_count',(
            select count(*) from public.support_requests sr
            where sr.requester_user_id=sp.user_id
          ),
          'support_requests_received_count',(
            select count(*) from public.support_request_recipients rr
            where rr.recipient_user_id=sp.user_id
          ),
          'support_requests_responded_count',(
            select count(*) from public.support_request_recipients rr
            where rr.recipient_user_id=sp.user_id
              and rr.responded_at is not null
          )
        )
      )
      order by sp.participant_code
    ),'[]'::jsonb)
  ) into v_payload
  from private.study_participants sp
  where sp.research_data_allowed
    and sp.withdrawn_at is null
    and sp.user_id is not null;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,metadata
  )
  values(
    auth.uid(),
    'research_export_generated',
    'study_cohort',
    jsonb_build_object(
      'export_version','myrte-research-export-v2',
      'participant_count',
      jsonb_array_length(coalesce(v_payload->'participants','[]'::jsonb))
    )
  );

  return v_payload;
end;
$$;
revoke all on function public.admin_export_research() from public, anon, authenticated;
grant execute on function public.admin_export_research() to authenticated;

commit;
