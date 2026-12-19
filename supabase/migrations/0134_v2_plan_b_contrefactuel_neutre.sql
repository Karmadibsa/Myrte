-- 0134 : question neutre « Sans cette possibilité d'adaptation, qu'auriez-vous probablement fait ? »
-- (décision d'Axel du 19/12/2026). Six réponses, facultative, posée à l'activation du Plan B.
-- Écart au Livrable 2 à tracer dans le Livrable 3 et l'AIPD : l'ancienne case « j'aurais probablement
-- abandonné cette séance » est remplacée. counterfactual_saved est conservé et dérivé :
-- vrai seulement si la réponse est « annulé » (déclaration du participant, pas une preuve causale).
begin;

alter table public.sessions
  add column if not exists counterfactual_answer text;

alter table public.sessions
  drop constraint if exists sessions_counterfactual_answer_check,
  add constraint sessions_counterfactual_answer_check check (
    counterfactual_answer is null
    or counterfactual_answer in ('as_planned', 'adapted_other', 'postponed', 'cancelled', 'unknown', 'no_answer')
  );

-- Les anciennes réponses « oui » correspondent à « annulé » ; les « non » restent sans réponse.
update public.sessions
   set counterfactual_answer = 'cancelled'
 where counterfactual_saved and counterfactual_answer is null;

drop function if exists public.activate_session_plan_b(uuid, text[], boolean, boolean);

create or replace function public.activate_session_plan_b(
  p_session_id uuid,
  p_day_conditions text[] default null,
  p_mark_completed boolean default false,
  p_counterfactual_answer text default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'private', 'pg_catalog'
as $function$
declare
  v_uid uuid := auth.uid();
  v_row public.sessions%rowtype;
  v_conditions text[];
  v_answer text := nullif(trim(coalesce(p_counterfactual_answer, '')), '');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_session_id is null then
    raise exception 'session_id_required' using errcode = '22023';
  end if;

  if v_answer is not null
     and v_answer not in ('as_planned', 'adapted_other', 'postponed', 'cancelled', 'unknown', 'no_answer') then
    raise exception 'invalid_counterfactual_answer' using errcode = '22023';
  end if;

  if p_day_conditions is not null then
    v_conditions := private.normalize_day_conditions(p_day_conditions);
  end if;

  select *
    into v_row
    from public.sessions
   where id = p_session_id
     and user_id = v_uid
   for update;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  if v_row.origin <> 'planned' then
    raise exception 'session_not_planned' using errcode = '22023';
  end if;

  if v_row.result_status = 'cancelled' then
    raise exception 'session_already_cancelled' using errcode = '22023';
  end if;

  update public.sessions
     set used_plan_b = true,
         day_conditions = coalesce(v_conditions, day_conditions),
         counterfactual_answer = case
           when coalesce(p_mark_completed, false) and v_answer is not null then v_answer
           else counterfactual_answer
         end,
         counterfactual_saved = case
           when coalesce(p_mark_completed, false) and v_answer is not null then v_answer = 'cancelled'
           else counterfactual_saved
         end,
         result_status = case
           when coalesce(p_mark_completed, false) then 'completed_adapted'::public.session_result_status
           else result_status
         end,
         result_recorded_at = case
           when coalesce(p_mark_completed, false) and result_recorded_at is null then now()
           else result_recorded_at
         end,
         updated_at = now()
   where id = v_row.id
     and user_id = v_uid
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'plan_b_description', v_row.plan_b_description,
    'used_plan_b', v_row.used_plan_b,
    'day_conditions', v_row.day_conditions,
    'counterfactual_saved', v_row.counterfactual_saved,
    'counterfactual_answer', v_row.counterfactual_answer,
    'result_status', v_row.result_status
  );
end;
$function$;

revoke all on function public.activate_session_plan_b(uuid, text[], boolean, text) from public, anon;
grant execute on function public.activate_session_plan_b(uuid, text[], boolean, text) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_export_research()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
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
              'day_conditions',s.day_conditions,
              'counterfactual_saved',s.counterfactual_saved,
              'counterfactual_answer',s.counterfactual_answer,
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
$function$;


revoke all on function public.admin_export_research() from public, anon, authenticated;
grant execute on function public.admin_export_research() to authenticated;

-- Accueil : le plan B enregistré et le libellé de l'activité sont repris dans les séances prévues.
create or replace function public.get_home_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_timezone text;
  v_today date;
  v_week_start date;
  v_result jsonb;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  select coalesce(p.timezone,'Europe/Paris') into v_timezone from public.profiles p where p.user_id=v_user_id;
  v_timezone := coalesce(v_timezone,'Europe/Paris');
  v_today := (now() at time zone v_timezone)::date;
  v_week_start := v_today-(extract(isodow from v_today)::int-1);

  select jsonb_build_object(
    'today',v_today,
    'planned_next',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',s.id,'activity_type_id',s.activity_type_id,'activity_label',a.label,
        'planned_date',s.planned_date,
        'planned_time',s.planned_time,'planned_week_start',s.planned_week_start,
        'planning_precision',s.planning_precision,
        'plan_b_description',s.plan_b_description
      ) order by coalesce(s.planned_date,s.planned_week_start),s.planned_time nulls last),'[]'::jsonb)
      from public.sessions s
      join public.activity_types a on a.id=s.activity_type_id
      where s.user_id=v_user_id and s.origin='planned' and s.result_status is null
        and coalesce(s.planned_date,s.planned_week_start) between v_today and v_today+7
    ),
    'pending_results',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',s.id,'activity_type_id',s.activity_type_id,'activity_label',a.label,
        'planned_date',s.planned_date,'planned_time',s.planned_time
      ) order by s.planned_date,s.planned_time nulls last),'[]'::jsonb)
      from public.sessions s
      join public.activity_types a on a.id=s.activity_type_id
      where s.user_id=v_user_id and s.origin='planned' and s.result_status is null
        and s.planned_date is not null and s.planned_date < v_today
    ),
    'weekly_review_completed',exists(select 1 from public.weekly_reviews wr where wr.user_id=v_user_id and wr.week_start=v_week_start),
    'latest_new_trend',(
      select jsonb_build_object('id',t.id,'title',t.title,'statement',t.statement,'numerator',t.numerator,'denominator',t.denominator)
      from public.trends t where t.user_id=v_user_id and t.status='new'
      order by t.generated_at desc limit 1
    ),
    'study_actions',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',sa.id,'action_type',sa.action_type::text,'due_at',sa.due_at,'status',sa.status::text
      ) order by sa.due_at nulls last,sa.created_at),'[]'::jsonb)
      from private.study_participants sp
      join private.study_actions sa on sa.study_participant_id=sp.id
      where sp.user_id=v_user_id and sp.withdrawn_at is null and sa.status='available'
    )
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_home_summary() from public;
grant execute on function public.get_home_summary() to authenticated;

commit;
