-- 0121 : J1 = premier lundi du suivi, liste fermée unique des conditions du jour.
--
-- Décisions d'Axel (19/12/2026) :
--  1. J14 et J28 se comptent depuis le premier lundi du suivi (J1), comme au
--     Livrable 2 §4.3, et non depuis le jour d'inscription.
--  2. La liste fermée du Livrable 2 devient l'unique liste des conditions du
--     jour : weather, late_work, fatigue, low_motivation, mild_discomfort.
--     Une séance peut en porter plusieurs (sessions.day_conditions).
--  3. Volet E, question E1 : option « saisie trop longue ou contraignante ».
--
-- Forward-only : pas de script de retour (convention du dépôt).

-- ---------------------------------------------------------------------------
-- 1. J1 = premier lundi
-- ---------------------------------------------------------------------------
create or replace function private.study_j1(p_enrolled_at timestamptz)
returns date
language sql
immutable
set search_path = pg_catalog
as $$
  select d + ((8 - extract(isodow from d)::int) % 7)
  from (select (p_enrolled_at at time zone 'Europe/Paris')::date as d) x;
$$;
comment on function private.study_j1(timestamptz) is
  'J1 du protocole : jour d''inscription (Europe/Paris) si c''est un lundi, sinon le lundi suivant.';
revoke all on function private.study_j1(timestamptz) from public, anon, authenticated;
grant execute on function private.study_j1(timestamptz) to service_role;


-- study_due_questionnaire : jalons depuis J1.
CREATE OR REPLACE FUNCTION private.study_due_questionnaire(p_participant private.study_participants, p_today date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'private', 'public'
AS $function$
declare
  v_start date:=(p_participant.enrolled_at at time zone 'Europe/Paris')::date;
  v_j1 date:=private.study_j1(p_participant.enrolled_at);
  v_day integer;
  v_d integer;
  v_slot integer;
  v_milestone text;
  v_kind text;
  v_until date;
begin
  if p_participant.withdrawn_at is not null
    or not p_participant.research_data_allowed
    or p_participant.consent_verified_at is null
    or p_today>(select s.collection_ends_on from private.study_settings s) then
    return null;
  end if;
  v_day:=p_today-v_start;
  if v_day<0 then return null; end if;

  -- The pause form has priority, for five days after coming back, so that it
  -- can never hide the next milestone for good.
  if p_participant.pause_started_on is not null
    and p_today between p_participant.pause_returned_on and p_participant.pause_returned_on+4 then
    v_milestone:='E-'||to_char(p_participant.pause_started_on,'YYYY-MM-DD');
    if not exists(
      select 1 from private.study_questionnaire_responses r
      where r.study_participant_id=p_participant.id and r.milestone=v_milestone
    ) then
      return jsonb_build_object(
        'milestone',v_milestone,'kind','pause','study_day',v_day,
        'available_until',p_participant.pause_returned_on+4
      );
    end if;
  end if;

  -- Jalons comptés depuis J1 (premier lundi du suivi), L2 §4.3 : v_d = numéro du jour J.
  v_d:=p_today-v_j1+1;
  if v_d<14 then
    v_slot:=0; v_until:=v_j1+12;
  else
    v_slot:=(v_d/14)*14; v_until:=v_j1+v_slot-1+4;
  end if;
  -- A pause form left unanswered must not eat the milestone it overlaps: the
  -- milestone then stays open as long as the pause form would have been.
  if p_participant.pause_started_on is not null
    and p_participant.pause_returned_on<=v_until
    and p_participant.pause_returned_on+4>v_until then
    v_until:=p_participant.pause_returned_on+4;
  end if;
  if p_today>v_until then return null; end if;
  v_kind:=case v_slot when 0 then 'initial' when 14 then 'mid' when 28 then 'final' else 'followup' end;
  v_milestone:='J'||v_slot;
  if exists(
    select 1 from private.study_questionnaire_responses r
    where r.study_participant_id=p_participant.id and r.milestone=v_milestone
  ) then
    return null;
  end if;
  return jsonb_build_object(
    'milestone',v_milestone,'kind',v_kind,'study_day',v_day,'available_until',v_until
  );
end;
$function$;

revoke all on function private.study_due_questionnaire(private.study_participants,date)
  from public, anon, authenticated;


-- Volet E / E1 : option « saisie trop longue » ; D2 : liste fermée unique.
CREATE OR REPLACE FUNCTION private.assert_questionnaire_answers(p_kind text, p_answers jsonb, p_targets jsonb)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'private', 'pg_catalog'
AS $function$
declare
  c_mechanisms constant text[]:=array['circle','support','outings','challenges','community'];
  c_effects constant text[]:=array['favorable','neutral','unfavorable','unused'];
  -- Tap answers that replace most of the free text (form version 2).
  c_features constant text[]:=array[
    'week','backup','review','goals','circle','challenges','guides','none'];
  c_friction constant text[]:=array[
    'entry','clarity','navigation','bugs','reminders','social','missing','none'];
  v_allowed text[];
  v_texts text[]:='{}';
  v_key text;
  v_goal jsonb;
  v_goal_count integer;
begin
  if p_answers is null or jsonb_typeof(p_answers)<>'object' then
    raise exception 'invalid_answers' using errcode='22023';
  end if;

  if p_kind='pause' then
    v_allowed:=array['e1','e1_text'];
    v_texts:=array['e1_text'];
    if not private.is_json_choices(p_answers->'e1',array[
      'time','tired','holidays','body_rest','unlogged','too_long','not_suitable'],1) then
      raise exception 'invalid_answer:e1' using errcode='22023';
    end if;
  else
    v_allowed:=array['a1','a2','a3','a4','a5','a6','a7','b1','goal_scores','goal_values'];
    foreach v_key in array array['a1','a2','a3','a4','a5','a6','a7'] loop
      if not private.is_json_int(p_answers->v_key,1,5) then
        raise exception 'invalid_answer:%',v_key using errcode='22023';
      end if;
    end loop;
    if not private.is_json_int(p_answers->'b1',1,10) then
      raise exception 'invalid_answer:b1' using errcode='22023';
    end if;

    -- B2 and B3: one score per active goal that was shown, no more, no less.
    v_goal_count:=jsonb_array_length(p_targets->'goals');
    if coalesce(jsonb_typeof(p_answers->'goal_scores'),'object')<>'object'
      or coalesce(jsonb_typeof(p_answers->'goal_values'),'object')<>'object' then
      raise exception 'invalid_answer:goal_scores' using errcode='22023';
    end if;
    if (select count(*) from jsonb_object_keys(coalesce(p_answers->'goal_scores','{}'::jsonb)))
      <>v_goal_count then
      raise exception 'study_targets_changed' using errcode='40001';
    end if;
    for v_goal in select x from jsonb_array_elements(p_targets->'goals') x loop
      if not private.is_json_int(p_answers->'goal_scores'->(v_goal->>'id'),1,10) then
        raise exception 'invalid_answer:goal_scores' using errcode='22023';
      end if;
    end loop;
    if exists(
      select 1
      from jsonb_each(coalesce(p_answers->'goal_values','{}'::jsonb)) v
      where jsonb_typeof(v.value)<>'number'
        or not exists(
          select 1 from jsonb_array_elements(p_targets->'goals') g
          where g->>'id'=v.key and g->>'category'='sport_cap'
        )
    ) then
      raise exception 'invalid_answer:goal_values' using errcode='22023';
    end if;

    if p_kind='initial' then
      v_allowed:=v_allowed||array['age_band','gender','situation','rhythm','obstacles'];
      if not private.is_json_choice(p_answers->'age_band',
          array['18_24','25_34','35_44','45_54','55_plus'])
        or not private.is_json_choice(p_answers->'gender',
          array['woman','man','other','undisclosed'])
        or not private.is_json_choice(p_answers->'situation',
          array['restarting','irregular','regular'])
        or not private.is_json_choice(p_answers->'rhythm',array['0','1','2','3_plus'])
        or not private.is_json_choices(p_answers->'obstacles',
          array['tired','work','time','low_mood','weather_or_body'],0) then
        raise exception 'invalid_answer:profile' using errcode='22023';
      end if;
    else
      v_allowed:=v_allowed||array[
        'c1','c2a','c2b','c3','c4','c5','c5_helps','c5_blocks'];
      v_texts:=v_texts||array['c5'];
      if not private.is_json_int(p_answers->'c1',1,5)
        or not private.is_json_int(p_answers->'c4',1,5)
        or not (private.is_json_int(p_answers->'c2a',1,5)
          or private.is_json_choice(p_answers->'c2a',array['unused']))
        or not (private.is_json_int(p_answers->'c2b',1,5)
          or private.is_json_choice(p_answers->'c2b',array['unused'])) then
        raise exception 'invalid_answer:app' using errcode='22023';
      end if;
      if coalesce(jsonb_typeof(p_answers->'c3'),'')<>'object'
        or (select count(*) from jsonb_object_keys(p_answers->'c3'))<>5 then
        raise exception 'invalid_answer:c3' using errcode='22023';
      end if;
      foreach v_key in array c_mechanisms loop
        if not (private.is_json_int(p_answers->'c3'->v_key,1,5)
          or private.is_json_choice(p_answers->'c3'->v_key,array['unused'])) then
          raise exception 'invalid_answer:c3' using errcode='22023';
        end if;
      end loop;

      if (p_answers ? 'c5_helps' and not private.is_json_choices(p_answers->'c5_helps',c_features,0))
        or (p_answers ? 'c5_blocks'
          and not private.is_json_choices(p_answers->'c5_blocks',c_friction,0)) then
        raise exception 'invalid_answer:c5' using errcode='22023';
      end if;

      if p_kind='final' then
        v_allowed:=v_allowed||array[
          'd1','d2','d2_causes','d2_story','d3','d3_changes','d3_detail','d4a','d4b','d4_pressure',
          'd5_keep_feature','d5_keep','d5_improve_area','d5_improve'];
        v_texts:=v_texts||array['d2_story','d3_detail','d5_keep','d5_improve'];
        if not private.is_json_int(p_answers->'d1',0,10)
          or not private.is_json_choice(p_answers->'d2',
            array['none','kept','adjusted','cancelled'])
          or coalesce(jsonb_typeof(p_answers->'d3'),'')<>'boolean'
          or not private.is_json_choices(p_answers->'d4_pressure',c_mechanisms,0) then
          raise exception 'invalid_answer:final' using errcode='22023';
        end if;
        if (p_answers ? 'd2_causes' and not private.is_json_choices(p_answers->'d2_causes',
              array['weather','late_work','fatigue','low_motivation','mild_discomfort'],0))
          or (p_answers ? 'd3_changes' and not private.is_json_choices(p_answers->'d3_changes',
              array['slot','backup','session_type','other'],0))
          or (p_answers ? 'd5_keep_feature'
            and not private.is_json_choice(p_answers->'d5_keep_feature',c_features))
          or (p_answers ? 'd5_improve_area'
            and not private.is_json_choice(p_answers->'d5_improve_area',c_friction)) then
          raise exception 'invalid_answer:final_choices' using errcode='22023';
        end if;
        foreach v_key in array array['d4a','d4b'] loop
          if coalesce(jsonb_typeof(p_answers->v_key),'')<>'object'
            or (select count(*) from jsonb_object_keys(p_answers->v_key))<>5
            or exists(
              select 1 from unnest(c_mechanisms) m
              where not private.is_json_choice(p_answers->v_key->m,c_effects)
            ) then
            raise exception 'invalid_answer:%',v_key using errcode='22023';
          end if;
        end loop;
      end if;
    end if;
  end if;

  if exists(select 1 from jsonb_object_keys(p_answers) k where not (k=any(v_allowed))) then
    raise exception 'unknown_answer_key' using errcode='22023';
  end if;
  foreach v_key in array v_texts loop
    if p_answers ? v_key and (
      jsonb_typeof(p_answers->v_key)<>'string'
      or char_length(p_answers->>v_key) not between 1 and 400
    ) then
      raise exception 'invalid_answer:%',v_key using errcode='22023';
    end if;
  end loop;
end;
$function$;

revoke all on function private.assert_questionnaire_answers(text,jsonb,jsonb)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Conditions du jour : une liste fermée, plusieurs choix possibles
-- ---------------------------------------------------------------------------
alter table public.sessions
  add column day_conditions text[] not null default '{}'::text[];

update public.sessions
set day_conditions = case day_condition
  when 'tired' then array['fatigue']
  when 'rain' then array['weather']
  when 'busy' then array['late_work']
  when 'low_mood' then array['low_motivation']
  when 'pain' then array['mild_discomfort']
  else '{}'::text[]
end
where day_condition is not null;

alter table public.sessions
  add constraint sessions_day_conditions_closed_list check (
    day_conditions <@ array['weather','late_work','fatigue','low_motivation','mild_discomfort']::text[]
    and cardinality(day_conditions) <= 5
  );
comment on column public.sessions.day_conditions is
  'Conditions du jour (liste fermée du Livrable 2) : weather, late_work, fatigue, low_motivation, mild_discomfort.';

alter table public.sessions drop column day_condition;

create or replace function private.normalize_day_conditions(p_conditions text[])
returns text[]
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  c_all constant text[] := array['weather','late_work','fatigue','low_motivation','mild_discomfort'];
  v_result text[];
begin
  if p_conditions is null or cardinality(p_conditions) = 0 then
    return '{}'::text[];
  end if;
  if exists (select 1 from unnest(p_conditions) x where x is null or x <> all (c_all)) then
    raise exception 'invalid_day_condition' using errcode = '22023';
  end if;
  select coalesce(array_agg(c order by array_position(c_all, c)), '{}'::text[])
  into v_result
  from (select distinct x as c from unnest(p_conditions) x) d;
  return v_result;
end;
$$;
revoke all on function private.normalize_day_conditions(text[]) from public, anon, authenticated;


-- 3. RPC plan B : renvoient day_conditions.
CREATE OR REPLACE FUNCTION public.set_session_plan_b(p_session_id uuid, p_plan_b_description text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_desc text;
  v_row public.sessions%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_session_id is null then
    raise exception 'session_id_required' using errcode = '22023';
  end if;

  if p_plan_b_description is not null then
    v_desc := trim(p_plan_b_description);
    if char_length(v_desc) = 0 then
      raise exception 'invalid_plan_b_description' using errcode = '22023';
    end if;
    if char_length(v_desc) > 200 then
      raise exception 'plan_b_description_too_long' using errcode = '22023';
    end if;
  else
    v_desc := null;
  end if;

  update public.sessions
     set plan_b_description = v_desc,
         updated_at = now()
   where id = p_session_id
     and user_id = v_uid
  returning * into v_row;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'plan_b_description', v_row.plan_b_description,
    'used_plan_b', v_row.used_plan_b,
    'day_conditions', v_row.day_conditions,
    'counterfactual_saved', v_row.counterfactual_saved,
    'result_status', v_row.result_status
  );
end;
$function$;


drop function if exists public.activate_session_plan_b(uuid, text, boolean, boolean);
CREATE OR REPLACE FUNCTION public.activate_session_plan_b(p_session_id uuid, p_day_conditions text[] DEFAULT NULL::text[], p_mark_completed boolean DEFAULT false, p_counterfactual_saved boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_row public.sessions%rowtype;
  v_conditions text[];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_session_id is null then
    raise exception 'session_id_required' using errcode = '22023';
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
         counterfactual_saved = case
           when coalesce(p_mark_completed, false) then coalesce(p_counterfactual_saved, counterfactual_saved)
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
    'result_status', v_row.result_status
  );
end;
$function$;
revoke all on function public.activate_session_plan_b(uuid, text[], boolean, boolean) from public, anon;
grant execute on function public.activate_session_plan_b(uuid, text[], boolean, boolean) to authenticated;


create or replace function public.set_session_day_conditions(
  p_session_id uuid,
  p_conditions text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.sessions%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_session_id is null then
    raise exception 'session_id_required' using errcode = '22023';
  end if;

  update public.sessions
     set day_conditions = private.normalize_day_conditions(p_conditions),
         updated_at = now()
   where id = p_session_id
     and user_id = v_uid
     and origin = 'planned'
  returning * into v_row;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  return jsonb_build_object('id', v_row.id, 'day_conditions', v_row.day_conditions);
end;
$$;
revoke all on function public.set_session_day_conditions(uuid, text[]) from public, anon;
grant execute on function public.set_session_day_conditions(uuid, text[]) to authenticated;


drop function if exists public.record_session_result_idempotent(
  uuid, timestamptz, public.session_result_status, timestamptz, integer, integer, uuid,
  smallint, smallint, smallint[], text, boolean, boolean, boolean, boolean, boolean, boolean, text, uuid
);
CREATE OR REPLACE FUNCTION public.record_session_result_idempotent(p_session_id uuid, p_expected_updated_at timestamp with time zone, p_result_status session_result_status, p_actual_started_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_actual_duration_minutes integer DEFAULT NULL::integer, p_actual_distance_meters integer DEFAULT NULL::integer, p_actual_activity_type_id uuid DEFAULT NULL::uuid, p_feeling_score smallint DEFAULT NULL::smallint, p_primary_reason_id smallint DEFAULT NULL::smallint, p_secondary_reason_ids smallint[] DEFAULT '{}'::smallint[], p_reason_free_text text DEFAULT NULL::text, p_changed_duration boolean DEFAULT false, p_changed_distance boolean DEFAULT false, p_changed_activity boolean DEFAULT false, p_changed_timing boolean DEFAULT false, p_changed_perceived_intensity boolean DEFAULT false, p_changed_other boolean DEFAULT false, p_adaptation_other_text text DEFAULT NULL::text, p_client_request_id uuid DEFAULT NULL::uuid, p_day_conditions text[] DEFAULT '{}'::text[])
 RETURNS sessions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
  v_secondary smallint;
  v_has_adaptation boolean;
  v_has_reasons boolean;
  v_reason_text text := nullif(trim(p_reason_free_text),'');
  v_adaptation_text text := nullif(trim(p_adaptation_other_text),'');
  v_fingerprint text;
  v_conditions text[];
  v_planned_activity_type_id uuid;
  v_planned_duration integer;
  v_planned_distance integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_client_request_id is null then
    raise exception 'client_request_id_required' using errcode='23502';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_user_id::text||':'||p_client_request_id::text,4)
  );

  v_fingerprint:=md5((jsonb_build_object(
    'session_id',p_session_id,
    'expected_updated_at',p_expected_updated_at,
    'result_status',p_result_status,
    'actual_started_at',p_actual_started_at,
    'actual_duration_minutes',p_actual_duration_minutes,
    'actual_distance_meters',p_actual_distance_meters,
    'actual_activity_type_id',p_actual_activity_type_id,
    'feeling_score',p_feeling_score,
    'primary_reason_id',p_primary_reason_id,
    'secondary_reason_ids',coalesce(p_secondary_reason_ids,'{}'::smallint[]),
    'reason_free_text',v_reason_text,
    'changed_duration',p_changed_duration,
    'changed_distance',p_changed_distance,
    'changed_activity',p_changed_activity,
    'changed_timing',p_changed_timing,
    'changed_perceived_intensity',p_changed_perceived_intensity,
    'changed_other',p_changed_other,
    'adaptation_other_text',v_adaptation_text
  ) || case
    when cardinality(coalesce(p_day_conditions,'{}'::text[]))>0
      then jsonb_build_object('day_conditions',private.normalize_day_conditions(p_day_conditions))
    else '{}'::jsonb
  end)::text);

  v_conditions:=private.normalize_day_conditions(p_day_conditions);

  select * into v_session
  from public.sessions s
  where s.user_id=v_user_id
    and s.result_client_request_id=p_client_request_id;

  if found then
    if v_session.id<>p_session_id
       or v_session.result_request_fingerprint is distinct from v_fingerprint then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;
    return v_session;
  end if;

  if p_result_status not in (
    'completed_as_planned','completed_plus','completed_adapted','rest_decision','cancelled'
  ) then
    raise exception 'invalid_planned_session_result' using errcode='23514';
  end if;

  if coalesce(array_length(p_secondary_reason_ids,1),0)>2 then
    raise exception 'too_many_secondary_reasons' using errcode='23514';
  end if;

  if coalesce(array_length(p_secondary_reason_ids,1),0) <>
     (
       select count(distinct x)
       from unnest(coalesce(p_secondary_reason_ids,'{}'::smallint[])) x
     ) then
    raise exception 'duplicate_secondary_reason' using errcode='23514';
  end if;

  if p_primary_reason_id is not null
     and p_primary_reason_id=any(coalesce(p_secondary_reason_ids,'{}'::smallint[])) then
    raise exception 'reason_cannot_be_primary_and_secondary' using errcode='23514';
  end if;

  if p_primary_reason_id is null and v_reason_text is not null then
    raise exception 'reason_free_text_requires_primary' using errcode='23514';
  end if;

  if p_primary_reason_id is not null and not exists(
    select 1
    from public.reason_catalog r
    where r.id=p_primary_reason_id and r.active
  ) then
    raise exception 'reason_not_available' using errcode='23503';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_secondary_reason_ids,'{}'::smallint[])) x
    where not exists(
      select 1 from public.reason_catalog r
      where r.id=x and r.active
    )
  ) then
    raise exception 'reason_not_available' using errcode='23503';
  end if;

  v_has_reasons :=
    p_primary_reason_id is not null
    or coalesce(array_length(p_secondary_reason_ids,1),0)>0
    or v_reason_text is not null;

  if p_result_status in ('completed_as_planned','completed_plus') and v_has_reasons then
    raise exception 'reasons_not_allowed_for_as_planned' using errcode='23514';
  end if;

  v_has_adaptation :=
    p_changed_duration
    or p_changed_distance
    or p_changed_activity
    or p_changed_timing
    or p_changed_perceived_intensity
    or p_changed_other
    or v_adaptation_text is not null;

  if p_result_status='completed_adapted' and not (
    p_changed_duration
    or p_changed_distance
    or p_changed_activity
    or p_changed_timing
    or p_changed_perceived_intensity
    or p_changed_other
  ) then
    raise exception 'adaptation_required' using errcode='23514';
  end if;

  if p_result_status<>'completed_adapted' and v_has_adaptation then
    raise exception 'adaptation_not_allowed_for_result' using errcode='23514';
  end if;

  if v_adaptation_text is not null and not p_changed_other then
    raise exception 'adaptation_other_text_requires_other' using errcode='23514';
  end if;

  if p_result_status in ('cancelled','rest_decision') and p_feeling_score is not null then
    raise exception 'feeling_not_allowed_for_cancelled' using errcode='23514';
  end if;

  if p_actual_started_at is not null
     and p_actual_started_at>now()+interval '5 minutes' then
    raise exception 'actual_started_at_in_future' using errcode='23514';
  end if;

  if length(coalesce(v_reason_text,''))>280 then
    raise exception 'reason_free_text_too_long' using errcode='22001';
  end if;

  if length(coalesce(v_adaptation_text,''))>280 then
    raise exception 'adaptation_text_too_long' using errcode='22001';
  end if;

  if p_actual_activity_type_id is not null and not exists(
    select 1
    from public.activity_types a
    where a.id=p_actual_activity_type_id
      and a.hidden_at is null
      and (a.is_system or a.owner_user_id=v_user_id)
  ) then
    raise exception 'actual_activity_type_not_available' using errcode='23503';
  end if;

  select s.activity_type_id,s.planned_duration_minutes,s.planned_distance_meters
  into v_planned_activity_type_id,v_planned_duration,v_planned_distance
  from public.sessions s
  where s.id=p_session_id
    and s.user_id=v_user_id
    and s.origin='planned'
    and s.result_status is null;

  if not found then
    raise exception 'conflict_or_not_found' using errcode='40001';
  end if;

  if p_result_status='completed_plus' then
    if p_actual_duration_minutes is null and p_actual_distance_meters is null then
      raise exception 'plus_requires_actual_values' using errcode='23514';
    end if;
    if not (
      (p_actual_duration_minutes is not null
        and (v_planned_duration is null or p_actual_duration_minutes>v_planned_duration))
      or (p_actual_distance_meters is not null
        and (v_planned_distance is null or p_actual_distance_meters>v_planned_distance))
    ) then
      raise exception 'plus_requires_more_than_planned' using errcode='23514';
    end if;
  end if;

  if p_actual_activity_type_id is not null
     and p_actual_activity_type_id is distinct from v_planned_activity_type_id
     and (
       p_result_status<>'completed_adapted'
       or not p_changed_activity
     ) then
    raise exception 'actual_activity_requires_activity_adaptation' using errcode='23514';
  end if;

  update public.sessions
  set
    result_status=p_result_status,
    actual_started_at=case
      when p_result_status in ('cancelled','rest_decision') then null
      else p_actual_started_at
    end,
    actual_duration_minutes=case
      when p_result_status in ('cancelled','rest_decision') then null
      else p_actual_duration_minutes
    end,
    actual_distance_meters=case
      when p_result_status in ('cancelled','rest_decision') then null
      else p_actual_distance_meters
    end,
    actual_activity_type_id=case
      when p_result_status in ('cancelled','rest_decision') then null
      else coalesce(p_actual_activity_type_id,activity_type_id)
    end,
    day_conditions=v_conditions,
    result_recorded_at=now(),
    result_client_request_id=p_client_request_id,
    result_request_fingerprint=v_fingerprint
  where id=p_session_id
    and user_id=v_user_id
    and updated_at=p_expected_updated_at
    and origin='planned'
    and result_status is null
  returning * into v_session;

  if not found then
    raise exception 'conflict_or_not_found' using errcode='40001';
  end if;

  delete from public.session_result_reasons
  where session_id=p_session_id;

  if p_primary_reason_id is not null then
    insert into public.session_result_reasons(
      session_id,reason_id,priority,free_text
    )
    values(
      p_session_id,p_primary_reason_id,'primary',v_reason_text
    );
  end if;

  foreach v_secondary in array coalesce(p_secondary_reason_ids,'{}') loop
    insert into public.session_result_reasons(
      session_id,reason_id,priority
    )
    values(
      p_session_id,v_secondary,'secondary'
    );
  end loop;

  if p_result_status='completed_adapted' then
    insert into public.session_adaptations(
      session_id,
      changed_duration,
      changed_distance,
      changed_activity,
      changed_timing,
      changed_perceived_intensity,
      changed_other,
      other_text
    )
    values(
      p_session_id,
      p_changed_duration,
      p_changed_distance,
      p_changed_activity,
      p_changed_timing,
      p_changed_perceived_intensity,
      p_changed_other,
      v_adaptation_text
    );
  end if;

  if p_feeling_score is not null then
    insert into public.session_feelings(
      session_id,feeling_score
    )
    values(
      p_session_id,p_feeling_score
    );
  end if;

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now()
  where session_id=p_session_id
    and category='session_reminder'
    and status='pending';

  return v_session;
end;
$function$;
revoke all on function public.record_session_result_idempotent(
  uuid, timestamptz, public.session_result_status, timestamptz, integer, integer, uuid,
  smallint, smallint, smallint[], text, boolean, boolean, boolean, boolean, boolean, boolean, text, uuid, text[]
) from public, anon;
grant execute on function public.record_session_result_idempotent(
  uuid, timestamptz, public.session_result_status, timestamptz, integer, integer, uuid,
  smallint, smallint, smallint[], text, boolean, boolean, boolean, boolean, boolean, boolean, text, uuid, text[]
) to authenticated;


-- Export chercheur : day_conditions.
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
