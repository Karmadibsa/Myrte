begin;

alter table public.sessions
  add column result_client_request_id uuid,
  add column result_request_fingerprint text;

create unique index sessions_user_result_request_unique
  on public.sessions(user_id,result_client_request_id)
  where result_client_request_id is not null;

create or replace function public.record_session_result(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_result_status public.session_result_status,
  p_actual_started_at timestamptz default null,
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null,
  p_actual_activity_type_id uuid default null,
  p_feeling_score smallint default null,
  p_primary_reason_id smallint default null,
  p_secondary_reason_ids smallint[] default '{}',
  p_reason_free_text text default null,
  p_changed_duration boolean default false,
  p_changed_distance boolean default false,
  p_changed_activity boolean default false,
  p_changed_timing boolean default false,
  p_changed_perceived_intensity boolean default false,
  p_changed_other boolean default false,
  p_adaptation_other_text text default null,
  p_client_request_id uuid default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
  v_secondary smallint;
  v_has_adaptation boolean;
  v_has_reasons boolean;
  v_reason_text text := nullif(trim(p_reason_free_text),'');
  v_adaptation_text text := nullif(trim(p_adaptation_other_text),'');
  v_fingerprint text;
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

  v_fingerprint:=md5(jsonb_build_object(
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
  )::text);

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

  if p_result_status not in ('completed_as_planned','completed_adapted','cancelled') then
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

  if p_result_status='completed_as_planned' and v_has_reasons then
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

  if p_result_status='cancelled' and p_feeling_score is not null then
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

  update public.sessions
  set
    result_status=p_result_status,
    actual_started_at=case
      when p_result_status='cancelled' then null
      else p_actual_started_at
    end,
    actual_duration_minutes=case
      when p_result_status='cancelled' then null
      else p_actual_duration_minutes
    end,
    actual_distance_meters=case
      when p_result_status='cancelled' then null
      else p_actual_distance_meters
    end,
    actual_activity_type_id=case
      when p_result_status='cancelled' then null
      else coalesce(p_actual_activity_type_id,activity_type_id)
    end,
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
$$;

revoke all on function public.record_session_result(
  uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,
  uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,
  boolean,boolean,text,uuid
) from public, anon, authenticated;
grant execute on function public.record_session_result(
  uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,
  uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,
  boolean,boolean,text,uuid
) to authenticated;

create or replace function public.record_session_result(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_result_status public.session_result_status,
  p_actual_started_at timestamptz default null,
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null,
  p_actual_activity_type_id uuid default null,
  p_feeling_score smallint default null,
  p_primary_reason_id smallint default null,
  p_secondary_reason_ids smallint[] default '{}',
  p_reason_free_text text default null,
  p_changed_duration boolean default false,
  p_changed_distance boolean default false,
  p_changed_activity boolean default false,
  p_changed_timing boolean default false,
  p_changed_perceived_intensity boolean default false,
  p_changed_other boolean default false,
  p_adaptation_other_text text default null
)
returns public.sessions
language sql
security invoker
set search_path = public
as $$
  select public.record_session_result(
    p_session_id,
    p_expected_updated_at,
    p_result_status,
    p_actual_started_at,
    p_actual_duration_minutes,
    p_actual_distance_meters,
    p_actual_activity_type_id,
    p_feeling_score,
    p_primary_reason_id,
    p_secondary_reason_ids,
    p_reason_free_text,
    p_changed_duration,
    p_changed_distance,
    p_changed_activity,
    p_changed_timing,
    p_changed_perceived_intensity,
    p_changed_other,
    p_adaptation_other_text,
    md5(
      p_session_id::text||':'||
      p_expected_updated_at::text
    )::uuid
  );
$$;

revoke all on function public.record_session_result(
  uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,
  uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,
  boolean,boolean,text
) from public, anon, authenticated;
grant execute on function public.record_session_result(
  uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,
  uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,
  boolean,boolean,text
) to authenticated;

commit;
