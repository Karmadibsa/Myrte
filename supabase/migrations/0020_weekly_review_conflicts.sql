begin;

alter table public.weekly_reviews
  add column last_client_request_id uuid;

create unique index weekly_reviews_user_last_request_unique
  on public.weekly_reviews(user_id,last_client_request_id)
  where last_client_request_id is not null;

-- The factual snapshot is server-generated. Direct client mutation would bypass
-- both that invariant and optimistic concurrency, so weekly reviews are read-only
-- through PostgREST and mutate only through the guarded RPC below.
revoke insert, update, delete on public.weekly_reviews from authenticated;
grant select on public.weekly_reviews to authenticated;

create or replace function public.submit_weekly_review(
  p_week_start date,
  p_helped_or_complicated_text text,
  p_wants_change public.weekly_change_answer,
  p_expected_updated_at timestamptz,
  p_client_request_id uuid
)
returns public.weekly_reviews
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.weekly_reviews;
  v_review public.weekly_reviews;
  v_snapshot jsonb;
  v_week_end date := p_week_start+7;
  v_timezone text;
  v_normalized_text text := nullif(trim(p_helped_or_complicated_text),'');
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_client_request_id is null then
    raise exception 'client_request_id_required' using errcode='23502';
  end if;
  if extract(isodow from p_week_start)<>1 then
    raise exception 'week_start_must_be_monday' using errcode='23514';
  end if;
  if length(coalesce(p_helped_or_complicated_text,''))>2000 then
    raise exception 'weekly_text_too_long' using errcode='22001';
  end if;

  select * into v_existing
  from public.weekly_reviews
  where user_id=v_user_id and week_start=p_week_start
  for update;

  -- Network retry after a successful commit returns the same row and never
  -- duplicates or conflicts as long as the logical request is unchanged.
  if found and v_existing.last_client_request_id=p_client_request_id then
    if v_existing.helped_or_complicated_text is distinct from v_normalized_text
       or v_existing.wants_change is distinct from p_wants_change then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;
    return v_existing;
  end if;

  if found then
    if p_expected_updated_at is null
       or v_existing.updated_at is distinct from p_expected_updated_at then
      raise exception 'weekly_review_conflict' using errcode='40001';
    end if;
  elsif p_expected_updated_at is not null then
    raise exception 'weekly_review_conflict' using errcode='40001';
  end if;

  select coalesce(p.timezone,'Europe/Paris') into v_timezone
  from public.profiles p where p.user_id=v_user_id;
  v_timezone := coalesce(v_timezone,'Europe/Paris');

  select jsonb_build_object(
    'week_start',p_week_start,
    'week_end_exclusive',v_week_end,
    'planned_count',count(*) filter(where s.origin='planned'),
    'completed_as_planned_count',count(*) filter(where s.result_status='completed_as_planned'),
    'completed_adapted_count',count(*) filter(where s.result_status='completed_adapted'),
    'cancelled_count',count(*) filter(where s.result_status='cancelled'),
    'spontaneous_count',count(*) filter(where s.result_status='completed_spontaneous'),
    'unresolved_planned_count',count(*) filter(where s.origin='planned' and s.result_status is null),
    'rescheduled_events_count',(
      select count(*)
      from public.session_planning_events e
      where e.user_id=v_user_id
        and e.event_type<>'created'
        and (e.occurred_at at time zone v_timezone)::date>=p_week_start
        and (e.occurred_at at time zone v_timezone)::date<v_week_end
    )
  ) into v_snapshot
  from public.sessions s
  where s.user_id=v_user_id
    and (
      (s.origin='planned'
       and coalesce(s.planned_date,s.planned_week_start)>=p_week_start
       and coalesce(s.planned_date,s.planned_week_start)<v_week_end)
      or
      (s.origin='spontaneous'
       and (s.actual_started_at at time zone v_timezone)::date>=p_week_start
       and (s.actual_started_at at time zone v_timezone)::date<v_week_end)
    );

  if v_existing.id is not null then
    update public.weekly_reviews
    set completed_at=now(),
        factual_snapshot=coalesce(v_snapshot,'{}'::jsonb),
        helped_or_complicated_text=v_normalized_text,
        wants_change=p_wants_change,
        last_client_request_id=p_client_request_id
    where id=v_existing.id
    returning * into v_review;
  else
    begin
      insert into public.weekly_reviews(
        user_id,week_start,completed_at,factual_snapshot,
        helped_or_complicated_text,wants_change,last_client_request_id
      ) values (
        v_user_id,p_week_start,now(),coalesce(v_snapshot,'{}'::jsonb),
        v_normalized_text,p_wants_change,p_client_request_id
      )
      returning * into v_review;
    exception when unique_violation then
      -- Another device created the week after our initial read.
      raise exception 'weekly_review_conflict' using errcode='40001';
    end;
  end if;

  update private.notification_jobs
  set status='cancelled',cancelled_at=now(),last_error_code='weekly_review_completed'
  where user_id=v_user_id
    and category='weekly_review_reminder'
    and weekly_review_week_start=p_week_start
    and status='pending';

  perform private.reconcile_weekly_review_reminders(v_user_id,now(),2);
  return v_review;
end;
$$;
revoke all on function public.submit_weekly_review(date,text,public.weekly_change_answer,timestamptz,uuid) from public, anon, authenticated;
grant execute on function public.submit_weekly_review(date,text,public.weekly_change_answer,timestamptz,uuid) to authenticated;

-- Compatibility path for the already-written three-argument contract:
-- create-only, never overwrite an existing week silently.
create or replace function public.submit_weekly_review(
  p_week_start date,
  p_helped_or_complicated_text text,
  p_wants_change public.weekly_change_answer
)
returns public.weekly_reviews
language sql
security invoker
set search_path = public
as $$
  select public.submit_weekly_review(
    p_week_start,
    p_helped_or_complicated_text,
    p_wants_change,
    null::timestamptz,
    gen_random_uuid()
  );
$$;
revoke all on function public.submit_weekly_review(date,text,public.weekly_change_answer) from public, anon, authenticated;
grant execute on function public.submit_weekly_review(date,text,public.weekly_change_answer) to authenticated;

commit;
