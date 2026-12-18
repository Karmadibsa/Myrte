begin;

-- CDC V2 section 6 and protocol section 3: self-enrolment with two explicit
-- consents, then native questionnaires J0, J14, J28, J42+ and the pause form.

-- Enrolment stays closed until the DPIA is signed off (protocol section 4).
-- Opening it is a deliberate SQL action, never a side effect of a deployment.
create table private.study_settings (
  singleton boolean primary key default true check (singleton),
  enrollment_open boolean not null default false,
  max_participants smallint not null default 15 check (max_participants between 1 and 500),
  enrollment_closes_on date not null default date '2027-03-29',
  collection_ends_on date not null default date '2027-04-30',
  study_version text not null default 'protocol-v2',
  notice_version text not null default 'notice-v2',
  updated_at timestamptz not null default now(),
  check (enrollment_closes_on<=collection_ends_on)
);
insert into private.study_settings default values;
create trigger study_settings_set_updated_at before update on private.study_settings
for each row execute function public.set_updated_at();

-- Day-level presence only (no time, no page): needed to detect 14 days away.
alter table private.study_participants
  add column consent_notice_version text,
  add column last_seen_on date,
  add column pause_started_on date,
  add column pause_returned_on date,
  add constraint study_participants_pause_shape check (
    (pause_started_on is null and pause_returned_on is null)
    or (pause_started_on is not null and pause_returned_on>=pause_started_on+14)
  );

create table private.study_questionnaire_responses (
  id uuid primary key default gen_random_uuid(),
  study_participant_id uuid not null
    references private.study_participants(id) on delete cascade,
  milestone text not null check (milestone ~ '^(J(0|[1-9][0-9]{1,3})|E-\d{4}-\d{2}-\d{2})$'),
  kind text not null check (kind in ('initial','mid','final','followup','pause')),
  study_day integer not null check (study_day>=0),
  form_version text not null default 'annexes-cd-v2',
  answers jsonb not null check (jsonb_typeof(answers)='object'),
  -- Exact targets shown to the person when answering (CDC 6.1, B1 to B3).
  targets jsonb not null check (jsonb_typeof(targets)='object'),
  app_version text not null check (char_length(app_version) between 1 and 40),
  submitted_at timestamptz not null default now(),
  unique(study_participant_id,milestone)
);

create table private.study_questionnaire_deferrals (
  study_participant_id uuid not null
    references private.study_participants(id) on delete cascade,
  milestone text not null,
  deferred_until date not null,
  primary key(study_participant_id,milestone)
);

alter table private.study_settings enable row level security;
alter table private.study_settings force row level security;
alter table private.study_questionnaire_responses enable row level security;
alter table private.study_questionnaire_responses force row level security;
alter table private.study_questionnaire_deferrals enable row level security;
alter table private.study_questionnaire_deferrals force row level security;
revoke all on table private.study_settings from public, anon, authenticated;
revoke all on table private.study_questionnaire_responses from public, anon, authenticated;
revoke all on table private.study_questionnaire_deferrals from public, anon, authenticated;

create or replace function private.study_today()
returns date
language sql
stable
set search_path = pg_catalog
as $$ select (now() at time zone 'Europe/Paris')::date $$;
revoke all on function private.study_today() from public, anon, authenticated;

-- The one questionnaire expected today, or null. Deferral is deliberately not
-- applied here: a person may still answer a form they postponed.
create or replace function private.study_due_questionnaire(
  p_participant private.study_participants,
  p_today date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, public
as $$
declare
  v_start date:=(p_participant.enrolled_at at time zone 'Europe/Paris')::date;
  v_day integer;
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

  if v_day<14 then
    v_slot:=0; v_until:=v_start+13;
  else
    v_slot:=(v_day/14)*14; v_until:=v_start+v_slot+4;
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
$$;
revoke all on function private.study_due_questionnaire(private.study_participants,date)
  from public, anon, authenticated;

create or replace function private.study_targets(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private
as $$
  select jsonb_build_object(
    'weekly_sessions',(
      select pp.normal_sessions_per_week from public.practice_profiles pp
      where pp.user_id=p_user_id
    ),
    'goals',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',g.id,'category',g.category,'title',g.title,'unit',g.unit,
        'current_value',g.current_value,'target_value',g.target_value
      ) order by g.created_at,g.id)
      from public.user_goals g
      where g.user_id=p_user_id and g.status='active'
        and g.category in ('sport_cap','wellbeing')
    ),'[]'::jsonb)
  );
$$;
revoke all on function private.study_targets(uuid) from public, anon, authenticated;

-- Small strict readers: JSON from a browser is never trusted.
create or replace function private.is_json_int(p_value jsonb,p_min integer,p_max integer)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog
as $$
begin
  if p_value is null or jsonb_typeof(p_value)<>'number' then return false; end if;
  return (p_value::text)::numeric=trunc((p_value::text)::numeric)
    and (p_value::text)::numeric between p_min and p_max;
end;
$$;
create or replace function private.is_json_choice(p_value jsonb,p_allowed text[])
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select coalesce(jsonb_typeof(p_value)='string' and (p_value#>>'{}')=any(p_allowed),false)
$$;
create or replace function private.is_json_choices(
  p_value jsonb,p_allowed text[],p_min integer
)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog, private
as $$
begin
  if p_value is null or jsonb_typeof(p_value)<>'array' then return false; end if;
  return jsonb_array_length(p_value)>=p_min
    and not exists(
      select 1 from jsonb_array_elements(p_value) x
      where not private.is_json_choice(x,p_allowed)
    )
    and (select count(*)=count(distinct x) from jsonb_array_elements(p_value) x);
end;
$$;
revoke all on function private.is_json_int(jsonb,integer,integer) from public, anon, authenticated;
revoke all on function private.is_json_choice(jsonb,text[]) from public, anon, authenticated;
revoke all on function private.is_json_choices(jsonb,text[],integer) from public, anon, authenticated;

create or replace function private.assert_questionnaire_answers(
  p_kind text,
  p_answers jsonb,
  p_targets jsonb
)
returns void
language plpgsql
stable
set search_path = private, pg_catalog
as $$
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
      'time','tired','holidays','body_rest','unlogged','not_suitable'],1) then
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
              array['weather','late_work','fatigue','mild_discomfort','other'],0))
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
$$;
revoke all on function private.assert_questionnaire_answers(text,jsonb,jsonb)
  from public, anon, authenticated;

-- One read for the whole study space. It also stores today's date as the last
-- visit, only for people who take part in the study.
create or replace function public.get_my_study_overview()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_today date:=private.study_today();
  v_settings private.study_settings;
  v_participant private.study_participants;
  v_enrollment text;
  v_due jsonb;
  v_deferral date;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  select * into v_settings from private.study_settings;
  select * into v_participant from private.study_participants sp
  where sp.user_id=v_uid for update;

  if not found then
    v_enrollment:=case
      when not v_settings.enrollment_open or v_today>v_settings.enrollment_closes_on then 'closed'
      when (select count(*) from private.study_participants sp where sp.withdrawn_at is null)
        >=v_settings.max_participants then 'full'
      else 'open' end;
    return jsonb_build_object(
      'enrollment',v_enrollment,'notice_version',v_settings.notice_version,
      'participating',false,'withdrawn',false,
      'due',null,'completed','[]'::jsonb,'targets',null
    );
  end if;

  if v_participant.withdrawn_at is not null then
    return jsonb_build_object(
      'enrollment','closed','notice_version',v_settings.notice_version,
      'participating',false,'withdrawn',true,
      'due',null,'completed','[]'::jsonb,'targets',null
    );
  end if;

  if v_participant.last_seen_on is distinct from v_today then
    update private.study_participants sp
    set pause_started_on=case when v_today-sp.last_seen_on>=14
          then sp.last_seen_on else sp.pause_started_on end,
        pause_returned_on=case when v_today-sp.last_seen_on>=14
          then v_today else sp.pause_returned_on end,
        last_seen_on=v_today
    where sp.id=v_participant.id
    returning * into v_participant;
  end if;

  v_due:=private.study_due_questionnaire(v_participant,v_today);
  if v_due is not null then
    select d.deferred_until into v_deferral
    from private.study_questionnaire_deferrals d
    where d.study_participant_id=v_participant.id and d.milestone=v_due->>'milestone';
    v_due:=v_due||jsonb_build_object(
      'can_defer',v_deferral is null and v_due->>'kind'<>'initial'
        and (v_due->>'available_until')::date>v_today,
      'deferred',coalesce(v_deferral>v_today,false)
    );
  end if;

  return jsonb_build_object(
    'enrollment','closed','notice_version',v_settings.notice_version,
    'participating',true,'withdrawn',false,
    'due',v_due,
    'completed',coalesce((
      select jsonb_agg(jsonb_build_object(
        'milestone',r.milestone,'kind',r.kind,'submitted_at',r.submitted_at
      ) order by r.submitted_at)
      from private.study_questionnaire_responses r
      where r.study_participant_id=v_participant.id
    ),'[]'::jsonb),
    'targets',private.study_targets(v_uid)
  );
end;
$$;

create or replace function public.join_study(
  p_adult_and_informed boolean,
  p_data_consent boolean,
  p_notice_version text,
  p_app_version text
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_settings private.study_settings;
  v_existing private.study_participants;
  v_next integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_adult_and_informed is not true or p_data_consent is not true then
    raise exception 'study_consent_required' using errcode='22023';
  end if;
  if p_app_version is null or char_length(trim(p_app_version)) not between 1 and 40 then
    raise exception 'invalid_app_version' using errcode='22023';
  end if;

  -- One enrolment at a time: the cap and the codes stay exact.
  perform pg_advisory_xact_lock(hashtextextended('study_enrollment',0));
  select * into v_settings from private.study_settings;
  select * into v_existing from private.study_participants sp where sp.user_id=v_uid;
  if found then
    if v_existing.withdrawn_at is not null then
      raise exception 'study_already_withdrawn' using errcode='22023';
    end if;
    return jsonb_build_object('participant_code',v_existing.participant_code,'already',true);
  end if;
  if p_notice_version is distinct from v_settings.notice_version then
    raise exception 'study_notice_outdated' using errcode='40001';
  end if;
  if not v_settings.enrollment_open
    or private.study_today()>v_settings.enrollment_closes_on then
    raise exception 'study_enrollment_closed' using errcode='22023';
  end if;
  if (select count(*) from private.study_participants sp where sp.withdrawn_at is null)
    >=v_settings.max_participants then
    raise exception 'study_full' using errcode='22023';
  end if;

  select coalesce(max(substring(sp.participant_code from 2)::integer),0)+1 into v_next
  from private.study_participants sp
  where sp.participant_code ~ '^P[0-9]{1,6}$';

  insert into private.study_participants(
    participant_code,user_id,study_version,app_version_at_entry,
    enrolled_at,consent_verified_at,consent_notice_version,last_seen_on
  ) values(
    'P'||case when v_next<10 then '0' else '' end||v_next,v_uid,
    v_settings.study_version,trim(p_app_version),now(),now(),
    v_settings.notice_version,private.study_today()
  )
  returning * into v_existing;
  return jsonb_build_object('participant_code',v_existing.participant_code,'already',false);
end;
$$;

create or replace function public.submit_my_questionnaire(
  p_milestone text,
  p_answers jsonb,
  p_app_version text
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_participant private.study_participants;
  v_existing private.study_questionnaire_responses;
  v_due jsonb;
  v_targets jsonb;
  v_value record;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  select * into v_participant from private.study_participants sp
  where sp.user_id=v_uid for update;
  if not found or v_participant.withdrawn_at is not null then
    raise exception 'study_participation_not_found' using errcode='P0002';
  end if;

  -- A retry after a lost network answer must not look like a failure.
  select * into v_existing from private.study_questionnaire_responses r
  where r.study_participant_id=v_participant.id and r.milestone=p_milestone;
  if found then
    if v_existing.answers=p_answers then
      return jsonb_build_object(
        'milestone',v_existing.milestone,'submitted_at',v_existing.submitted_at,'already',true);
    end if;
    raise exception 'questionnaire_already_submitted' using errcode='23505';
  end if;

  v_due:=private.study_due_questionnaire(v_participant,private.study_today());
  if v_due is null or v_due->>'milestone' is distinct from p_milestone then
    raise exception 'questionnaire_not_available' using errcode='22023';
  end if;
  v_targets:=case when v_due->>'kind'='pause' then '{}'::jsonb
    else private.study_targets(v_uid) end;
  perform private.assert_questionnaire_answers(v_due->>'kind',p_answers,v_targets);

  insert into private.study_questionnaire_responses(
    study_participant_id,milestone,kind,study_day,answers,targets,app_version
  ) values(
    v_participant.id,p_milestone,v_due->>'kind',(v_due->>'study_day')::integer,
    p_answers,v_targets,trim(p_app_version)
  )
  returning * into v_existing;

  -- B2 values and B3 marks (out of 10) also feed the person's own curves.
  for v_value in
    select x.key,x.value from jsonb_each(coalesce(p_answers->'goal_values','{}'::jsonb)) x
    union all
    select x.key,x.value from jsonb_each(coalesce(p_answers->'goal_scores','{}'::jsonb)) x
    where exists(
      select 1 from public.user_goals g
      where g.id=x.key::uuid and g.user_id=v_uid and g.category='wellbeing'
    )
  loop
    perform private.record_goal_value(v_uid,v_value.key::uuid,(v_value.value::text)::numeric);
  end loop;

  delete from private.study_questionnaire_deferrals d
  where d.study_participant_id=v_participant.id and d.milestone=p_milestone;
  return jsonb_build_object(
    'milestone',v_existing.milestone,'submitted_at',v_existing.submitted_at,'already',false);
end;
$$;

create or replace function public.defer_my_questionnaire(p_milestone text)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_today date:=private.study_today();
  v_participant private.study_participants;
  v_due jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  select * into v_participant from private.study_participants sp
  where sp.user_id=v_uid for update;
  if not found or v_participant.withdrawn_at is not null then
    raise exception 'study_participation_not_found' using errcode='P0002';
  end if;
  v_due:=private.study_due_questionnaire(v_participant,v_today);
  if v_due is null or v_due->>'milestone' is distinct from p_milestone
    or v_due->>'kind'='initial'
    or (v_due->>'available_until')::date<=v_today then
    raise exception 'questionnaire_not_deferrable' using errcode='22023';
  end if;
  insert into private.study_questionnaire_deferrals(
    study_participant_id,milestone,deferred_until
  ) values(v_participant.id,p_milestone,v_today+1)
  on conflict do nothing;
  if not found then
    raise exception 'questionnaire_not_deferrable' using errcode='22023';
  end if;
  return jsonb_build_object('milestone',p_milestone,'deferred_until',v_today+1);
end;
$$;

-- Withdrawing consent erases the answers that relied on that consent
-- (protocol section 4, GDPR art. 7.3 and 17.1.b). The account is untouched.
create or replace function public.withdraw_from_study()
returns table(
  withdrawn_at timestamptz,
  already_withdrawn boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_participant private.study_participants;
  v_already boolean;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select *
  into v_participant
  from private.study_participants sp
  where sp.user_id=v_user_id
  for update;

  if not found then
    raise exception 'study_participation_not_found' using errcode='P0002';
  end if;

  v_already:=v_participant.withdrawn_at is not null;

  if not v_already then
    update private.study_participants
    set withdrawn_at=now(),
        last_seen_on=null,
        pause_started_on=null,
        pause_returned_on=null
    where id=v_participant.id
    returning * into v_participant;
  end if;

  delete from private.study_questionnaire_responses r
  where r.study_participant_id=v_participant.id;
  delete from private.study_questionnaire_deferrals d
  where d.study_participant_id=v_participant.id;

  update private.study_actions
  set status='skipped',
      completed_at=null
  where study_participant_id=v_participant.id
    and status in ('upcoming','available');

  return query
  select v_participant.withdrawn_at,v_already;
end;
$$;

revoke all on function public.get_my_study_overview() from public, anon, authenticated;
grant execute on function public.get_my_study_overview() to authenticated;
revoke all on function public.join_study(boolean,boolean,text,text)
  from public, anon, authenticated;
grant execute on function public.join_study(boolean,boolean,text,text) to authenticated;
revoke all on function public.submit_my_questionnaire(text,jsonb,text)
  from public, anon, authenticated;
grant execute on function public.submit_my_questionnaire(text,jsonb,text) to authenticated;
revoke all on function public.defer_my_questionnaire(text) from public, anon, authenticated;
grant execute on function public.defer_my_questionnaire(text) to authenticated;
revoke all on function public.withdraw_from_study() from public, anon, authenticated;
grant execute on function public.withdraw_from_study() to authenticated;

commit;
