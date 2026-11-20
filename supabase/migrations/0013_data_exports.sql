begin;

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
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;

  select jsonb_build_object(
    'export_version','myrte-user-export-v1',
    'generated_at',now(),
    'profile',(select to_jsonb(p) from public.profiles p where p.user_id=v_user_id),
    'practice_profile',(select to_jsonb(pp) from public.practice_profiles pp where pp.user_id=v_user_id),
    'practice_profile_changes',coalesce((select jsonb_agg(to_jsonb(x) order by x.changed_at) from public.practice_profile_changes x where x.user_id=v_user_id),'[]'::jsonb),
    'activity_preferences',coalesce((select jsonb_agg(to_jsonb(x) order by x.sort_order) from public.user_activity_preferences x where x.user_id=v_user_id),'[]'::jsonb),
    'sessions',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from public.sessions x where x.user_id=v_user_id),'[]'::jsonb),
    'session_planning_events',coalesce((select jsonb_agg(to_jsonb(x) order by x.occurred_at) from public.session_planning_events x where x.user_id=v_user_id),'[]'::jsonb),
    'session_result_reasons',coalesce((select jsonb_agg(to_jsonb(x)) from public.session_result_reasons x join public.sessions s on s.id=x.session_id where s.user_id=v_user_id),'[]'::jsonb),
    'planning_event_reasons',coalesce((select jsonb_agg(to_jsonb(x)) from public.planning_event_reasons x join public.session_planning_events e on e.id=x.planning_event_id where e.user_id=v_user_id),'[]'::jsonb),
    'session_adaptations',coalesce((select jsonb_agg(to_jsonb(x)) from public.session_adaptations x join public.sessions s on s.id=x.session_id where s.user_id=v_user_id),'[]'::jsonb),
    'session_feelings',coalesce((select jsonb_agg(to_jsonb(x)) from public.session_feelings x join public.sessions s on s.id=x.session_id where s.user_id=v_user_id),'[]'::jsonb),
    'weekly_reviews',coalesce((select jsonb_agg(to_jsonb(x) order by x.week_start) from public.weekly_reviews x where x.user_id=v_user_id),'[]'::jsonb),
    'weekly_adjustments',coalesce((select jsonb_agg(to_jsonb(x) order by x.applied_at) from public.weekly_adjustments x where x.user_id=v_user_id),'[]'::jsonb),
    'trends',coalesce((select jsonb_agg(to_jsonb(x) order by x.generated_at) from public.trends x where x.user_id=v_user_id),'[]'::jsonb),
    'trend_evidence',coalesce((select jsonb_agg(to_jsonb(e)) from public.trend_evidence e join public.trends t on t.id=e.trend_id where t.user_id=v_user_id),'[]'::jsonb),
    'friendships',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from public.friendships x where v_user_id in(x.requester_user_id,x.addressee_user_id)),'[]'::jsonb),
    'close_friend_flags',coalesce((select jsonb_agg(to_jsonb(x)) from public.close_friend_flags x where x.owner_user_id=v_user_id),'[]'::jsonb),
    'sharing_presets',coalesce((select jsonb_agg(to_jsonb(x)) from public.sharing_presets x where x.owner_user_id=v_user_id),'[]'::jsonb),
    'sharing_person_overrides',coalesce((select jsonb_agg(to_jsonb(x)) from public.sharing_person_overrides x where x.owner_user_id=v_user_id),'[]'::jsonb),
    'session_sharing_overrides',coalesce((select jsonb_agg(to_jsonb(x)) from public.session_sharing_overrides x where x.owner_user_id=v_user_id),'[]'::jsonb),
    'encouragements',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from public.encouragements x where v_user_id in(x.sender_user_id,x.recipient_user_id)),'[]'::jsonb),
    'support_requests_sent',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from public.support_requests x where x.requester_user_id=v_user_id),'[]'::jsonb),
    'support_request_recipients',coalesce((select jsonb_agg(to_jsonb(rr)) from public.support_request_recipients rr join public.support_requests sr on sr.id=rr.support_request_id where sr.requester_user_id=v_user_id or rr.recipient_user_id=v_user_id),'[]'::jsonb),
    'notification_preferences',coalesce((select jsonb_agg(to_jsonb(x)) from public.notification_preferences x where x.user_id=v_user_id),'[]'::jsonb),
    'notification_person_preferences',coalesce((select jsonb_agg(to_jsonb(x)) from public.notification_person_preferences x where x.user_id=v_user_id),'[]'::jsonb),
    'study',(
      select jsonb_build_object(
        'participant',to_jsonb(sp) - 'id' - 'user_id',
        'actions',coalesce((select jsonb_agg(to_jsonb(sa) - 'admin_note' order by sa.created_at) from private.study_actions sa where sa.study_participant_id=sp.id),'[]'::jsonb)
      )
      from private.study_participants sp where sp.user_id=v_user_id
    )
  ) into v_payload;

  return v_payload;
end;
$$;
revoke all on function public.export_my_data() from public;
grant execute on function public.export_my_data() to authenticated;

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
    'export_version','myrte-research-export-v1',
    'generated_at',now(),
    'participants',coalesce(jsonb_agg(
      jsonb_build_object(
        'participant_code',sp.participant_code,
        'study_version',sp.study_version,
        'app_version_at_entry',sp.app_version_at_entry,
        'enrolled_at',sp.enrolled_at,
        'study_completed_at',sp.study_completed_at,
        'sessions',coalesce((
          select jsonb_agg(jsonb_build_object(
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
          ) order by s.created_at) from public.sessions s where s.user_id=sp.user_id
        ),'[]'::jsonb),
        'planning_events',coalesce((
          select jsonb_agg(to_jsonb(e) - 'user_id' order by e.occurred_at)
          from public.session_planning_events e where e.user_id=sp.user_id
        ),'[]'::jsonb),
        'result_reasons',coalesce((
          select jsonb_agg(jsonb_build_object('session_id',rr.session_id,'reason_id',rr.reason_id,'priority',rr.priority))
          from public.session_result_reasons rr join public.sessions s on s.id=rr.session_id where s.user_id=sp.user_id
        ),'[]'::jsonb),
        'planning_event_reasons',coalesce((
          select jsonb_agg(jsonb_build_object('planning_event_id',pr.planning_event_id,'reason_id',pr.reason_id,'priority',pr.priority))
          from public.planning_event_reasons pr
          join public.session_planning_events pe on pe.id=pr.planning_event_id
          where pe.user_id=sp.user_id
        ),'[]'::jsonb),
        'adaptations',coalesce((
          select jsonb_agg(to_jsonb(a) - 'other_text')
          from public.session_adaptations a join public.sessions s on s.id=a.session_id where s.user_id=sp.user_id
        ),'[]'::jsonb),
        'feelings',coalesce((
          select jsonb_agg(to_jsonb(sf)) from public.session_feelings sf join public.sessions s on s.id=sf.session_id where s.user_id=sp.user_id
        ),'[]'::jsonb),
        'weekly_reviews',coalesce((
          select jsonb_agg(jsonb_build_object(
            'week_start',wr.week_start,
            'completed_at',wr.completed_at,
            'factual_snapshot',wr.factual_snapshot,
            'wants_change',wr.wants_change
          ) order by wr.week_start) from public.weekly_reviews wr where wr.user_id=sp.user_id
        ),'[]'::jsonb),
        'weekly_adjustments',coalesce((
          select jsonb_agg(jsonb_build_object(
            'weekly_review_id',wa.weekly_review_id,
            'adjustment_type',wa.adjustment_type,
            'previous_value',wa.previous_value,
            'new_value',wa.new_value,
            'applied_at',wa.applied_at
          ) order by wa.applied_at) from public.weekly_adjustments wa where wa.user_id=sp.user_id
        ),'[]'::jsonb),
        'trends',coalesce((
          select jsonb_agg(to_jsonb(t) - 'user_id' order by t.generated_at) from public.trends t where t.user_id=sp.user_id
        ),'[]'::jsonb),
        'trend_evidence',coalesce((
          select jsonb_agg(to_jsonb(te)) from public.trend_evidence te join public.trends t on t.id=te.trend_id where t.user_id=sp.user_id
        ),'[]'::jsonb),
        'h2',jsonb_build_object(
          'accepted_friendships_count',(select count(*) from public.friendships f where f.status='accepted' and sp.user_id in(f.requester_user_id,f.addressee_user_id)),
          'close_friend_flags_count',(select count(*) from public.close_friend_flags c where c.owner_user_id=sp.user_id and c.enabled),
          'encouragements_sent_count',(select count(*) from public.encouragements e where e.sender_user_id=sp.user_id),
          'encouragements_received_count',(select count(*) from public.encouragements e where e.recipient_user_id=sp.user_id),
          'support_requests_sent_count',(select count(*) from public.support_requests sr where sr.requester_user_id=sp.user_id),
          'support_requests_received_count',(select count(*) from public.support_request_recipients rr where rr.recipient_user_id=sp.user_id),
          'support_requests_responded_count',(select count(*) from public.support_request_recipients rr where rr.recipient_user_id=sp.user_id and rr.responded_at is not null)
        )
      ) order by sp.participant_code
    ),'[]'::jsonb)
  ) into v_payload
  from private.study_participants sp
  where sp.research_data_allowed and sp.withdrawn_at is null and sp.user_id is not null;

  insert into private.admin_audit_log(admin_user_id,action_type,target_type,metadata)
  values(auth.uid(),'research_export_generated','study_cohort',jsonb_build_object('export_version','myrte-research-export-v1'));

  return v_payload;
end;
$$;
revoke all on function public.admin_export_research() from public;
grant execute on function public.admin_export_research() to authenticated;

commit;
