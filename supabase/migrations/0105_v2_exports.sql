begin;

-- Personal export v5: adds goals, custom tags, feedback reports and study
-- questionnaires, so that the archive holds everything the person entered.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_payload jsonb;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select jsonb_build_object(
    'export_version','myrte-user-export-v5',
    'generated_at',now(),

    'profile',(
      select to_jsonb(p)
      from public.profiles p
      where p.user_id=v_user_id
    ),

    'practice_profile',(
      select to_jsonb(pp)
      from public.practice_profiles pp
      where pp.user_id=v_user_id
    ),

    'practice_profile_changes',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.changed_at)
      from public.practice_profile_changes x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'activity_preferences',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.sort_order)
      from public.user_activity_preferences x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'sessions',coalesce((
      select jsonb_agg(
        (
          to_jsonb(x)
          - 'client_request_id'
          - 'result_client_request_id'
          - 'result_request_fingerprint'
        )
        order by x.created_at
      )
      from public.sessions x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'session_planning_events',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.occurred_at)
      from public.session_planning_events x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'session_result_reasons',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.session_result_reasons x
      join public.sessions s on s.id=x.session_id
      where s.user_id=v_user_id
    ),'[]'::jsonb),

    'planning_event_reasons',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.planning_event_reasons x
      join public.session_planning_events e on e.id=x.planning_event_id
      where e.user_id=v_user_id
    ),'[]'::jsonb),

    'session_adaptations',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.session_adaptations x
      join public.sessions s on s.id=x.session_id
      where s.user_id=v_user_id
    ),'[]'::jsonb),

    'session_feelings',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.session_feelings x
      join public.sessions s on s.id=x.session_id
      where s.user_id=v_user_id
    ),'[]'::jsonb),

    'weekly_reviews',coalesce((
      select jsonb_agg(
        (to_jsonb(x) - 'last_client_request_id')
        order by x.week_start
      )
      from public.weekly_reviews x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'weekly_adjustments',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.applied_at)
      from public.weekly_adjustments x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'trends',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.generated_at)
      from public.trends x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'trend_evidence',coalesce((
      select jsonb_agg(to_jsonb(e))
      from public.trend_evidence e
      join public.trends t on t.id=e.trend_id
      where t.user_id=v_user_id
    ),'[]'::jsonb),

    'friendships',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'friendship_id',f.id,
          'direction',case
            when f.requester_user_id=v_user_id then 'outgoing'
            else 'incoming'
          end,
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'status',f.status,
          'created_at',f.created_at,
          'responded_at',f.responded_at,
          'ended_at',f.ended_at,
          'updated_at',f.updated_at
        )
        order by f.created_at
      )
      from public.friendships f
      join public.profiles p
        on p.user_id=case
          when f.requester_user_id=v_user_id then f.addressee_user_id
          else f.requester_user_id
        end
      where v_user_id in(f.requester_user_id,f.addressee_user_id)
    ),'[]'::jsonb),

    'close_friend_flags',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'enabled',x.enabled,
          'updated_at',x.updated_at
        )
      )
      from public.close_friend_flags x
      join public.profiles p on p.user_id=x.friend_user_id
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'blocked_users',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'blocked_at',x.created_at
        )
        order by x.created_at
      )
      from public.user_blocks x
      join public.profiles p on p.user_id=x.blocked_user_id
      where x.blocker_user_id=v_user_id
    ),'[]'::jsonb),

    'sharing_presets',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'audience',x.audience,
          'permission_key',x.permission_key,
          'allowed',x.allowed,
          'updated_at',x.updated_at
        )
      )
      from public.sharing_presets x
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'sharing_person_overrides',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'permission_key',x.permission_key,
          'allowed',x.allowed,
          'updated_at',x.updated_at
        )
      )
      from public.sharing_person_overrides x
      join public.profiles p on p.user_id=x.viewer_user_id
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'session_sharing_overrides',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'session_id',x.session_id,
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'permission_key',x.permission_key,
          'allowed',x.allowed,
          'updated_at',x.updated_at
        )
      )
      from public.session_sharing_overrides x
      join public.profiles p on p.user_id=x.viewer_user_id
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'encouragements',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'encouragement_id',x.id,
          'direction',case
            when x.sender_user_id=v_user_id then 'sent'
            else 'received'
          end,
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'session_id',x.session_id,
          'reaction_key',x.quick_reaction_key,
          'created_at',x.created_at,
          'read_at',x.read_at
        )
        order by x.created_at
      )
      from public.encouragements x
      join public.profiles p
        on p.user_id=case
          when x.sender_user_id=v_user_id then x.recipient_user_id
          else x.sender_user_id
        end
      where v_user_id in(x.sender_user_id,x.recipient_user_id)
    ),'[]'::jsonb),

    'support_requests_sent',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'support_request_id',sr.id,
          'created_at',sr.created_at,
          'closed_at',sr.closed_at,
          'recipients',coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'peer_display_name',p.display_name,
                'peer_social_handle',p.social_handle,
                'response_reaction_key',rr.response_reaction_key,
                'responded_at',rr.responded_at
              )
            )
            from public.support_request_recipients rr
            join public.profiles p on p.user_id=rr.recipient_user_id
            where rr.support_request_id=sr.id
          ),'[]'::jsonb)
        )
        order by sr.created_at
      )
      from public.support_requests sr
      where sr.requester_user_id=v_user_id
    ),'[]'::jsonb),

    'support_requests_received',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'support_request_id',sr.id,
          'requester_display_name',p.display_name,
          'requester_social_handle',p.social_handle,
          'created_at',sr.created_at,
          'closed_at',sr.closed_at,
          'response_reaction_key',rr.response_reaction_key,
          'responded_at',rr.responded_at
        )
        order by sr.created_at
      )
      from public.support_request_recipients rr
      join public.support_requests sr on sr.id=rr.support_request_id
      join public.profiles p on p.user_id=sr.requester_user_id
      where rr.recipient_user_id=v_user_id
    ),'[]'::jsonb),

    'notification_preferences',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'category',x.category,
          'enabled',x.enabled,
          'quiet_hours_start',x.quiet_hours_start,
          'quiet_hours_end',x.quiet_hours_end,
          'updated_at',x.updated_at
        )
      )
      from public.notification_preferences x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'notification_person_preferences',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'category',x.category,
          'enabled',x.enabled,
          'updated_at',x.updated_at
        )
      )
      from public.notification_person_preferences x
      join public.profiles p on p.user_id=x.source_user_id
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'study',(
      select jsonb_build_object(
        'participant',to_jsonb(sp)-'id'-'user_id',
        'actions',coalesce((
          select jsonb_agg(to_jsonb(sa)-'admin_note' order by sa.created_at)
          from private.study_actions sa
          where sa.study_participant_id=sp.id
        ),'[]'::jsonb),
        'questionnaires',coalesce((
          select jsonb_agg(to_jsonb(q)-'id'-'study_participant_id' order by q.submitted_at)
          from private.study_questionnaire_responses q
          where q.study_participant_id=sp.id
        ),'[]'::jsonb)
      )
      from private.study_participants sp
      where sp.user_id=v_user_id
    )
  )
  -- Kept as a second object: jsonb_build_object accepts at most 100 arguments.
  || jsonb_build_object(
    'goals',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.user_goals x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'goal_entries',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.recorded_on)
      from public.user_goal_entries x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'custom_tags',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.user_custom_tags x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'feedback_reports',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.feedback_reports x
      where x.user_id=v_user_id
    ),'[]'::jsonb)
  ) into v_payload;

  return v_payload;
end;
$$;

revoke all on function public.export_my_data()
  from public, anon, authenticated;
grant execute on function public.export_my_data()
  to authenticated;

-- Research export v3: adds questionnaires and the V2 session facts used by the
-- H1 rule. The free text of a Plan B is never exported, only its existence.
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
    'export_version','myrte-research-export-v3',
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
              'has_plan_b',s.plan_b_description is not null,
              'used_plan_b',s.used_plan_b,
              'day_condition',s.day_condition,
              'counterfactual_saved',s.counterfactual_saved,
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

        'questionnaires',coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'milestone',q.milestone,
              'kind',q.kind,
              'study_day',q.study_day,
              'form_version',q.form_version,
              'answers',q.answers,
              'targets',q.targets,
              'submitted_at',q.submitted_at
            )
            order by q.submitted_at
          )
          from private.study_questionnaire_responses q
          where q.study_participant_id=sp.id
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
      'export_version','myrte-research-export-v3',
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
