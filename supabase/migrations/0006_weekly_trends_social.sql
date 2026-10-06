begin;

-- Weekly review is written through one atomic RPC so the factual snapshot is server-generated
-- and cannot be edited by the client to make a week look different from recorded sessions.
create or replace function public.submit_weekly_review(
  p_week_start date,
  p_helped_or_complicated_text text,
  p_wants_change public.weekly_change_answer
)
returns public.weekly_reviews
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_review public.weekly_reviews;
  v_snapshot jsonb;
  v_week_end date := p_week_start + 7;
  v_timezone text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start_must_be_monday' using errcode = '23514';
  end if;
  if length(coalesce(p_helped_or_complicated_text, '')) > 2000 then
    raise exception 'weekly_text_too_long' using errcode = '22001';
  end if;
  select coalesce(p.timezone,'Europe/Paris') into v_timezone from public.profiles p where p.user_id=v_user_id;
  v_timezone := coalesce(v_timezone,'Europe/Paris');

  select jsonb_build_object(
    'week_start', p_week_start,
    'week_end_exclusive', v_week_end,
    'planned_count', count(*) filter (where s.origin = 'planned'),
    'completed_as_planned_count', count(*) filter (where s.result_status = 'completed_as_planned'),
    'completed_adapted_count', count(*) filter (where s.result_status = 'completed_adapted'),
    'cancelled_count', count(*) filter (where s.result_status = 'cancelled'),
    'spontaneous_count', count(*) filter (where s.result_status = 'completed_spontaneous'),
    'unresolved_planned_count', count(*) filter (where s.origin = 'planned' and s.result_status is null),
    'rescheduled_events_count', (
      select count(*)
      from public.session_planning_events e
      where e.user_id = v_user_id
        and e.event_type <> 'created'
        and (e.occurred_at at time zone v_timezone)::date >= p_week_start
        and (e.occurred_at at time zone v_timezone)::date < v_week_end
    )
  ) into v_snapshot
  from public.sessions s
  where s.user_id = v_user_id
    and (
      (s.origin = 'planned' and coalesce(s.planned_date, s.planned_week_start) >= p_week_start
        and coalesce(s.planned_date, s.planned_week_start) < v_week_end)
      or
      (s.origin = 'spontaneous' and (s.actual_started_at at time zone v_timezone)::date >= p_week_start
        and (s.actual_started_at at time zone v_timezone)::date < v_week_end)
    );

  insert into public.weekly_reviews(
    user_id, week_start, completed_at, factual_snapshot, helped_or_complicated_text, wants_change
  ) values (
    v_user_id, p_week_start, now(), coalesce(v_snapshot, '{}'::jsonb), nullif(trim(p_helped_or_complicated_text), ''), p_wants_change
  )
  on conflict (user_id, week_start) do update set
    completed_at = excluded.completed_at,
    factual_snapshot = excluded.factual_snapshot,
    helped_or_complicated_text = excluded.helped_or_complicated_text,
    wants_change = excluded.wants_change
  returning * into v_review;

  return v_review;
end;
$$;
revoke all on function public.submit_weekly_review(date,text,public.weekly_change_answer) from public;
grant execute on function public.submit_weekly_review(date,text,public.weekly_change_answer) to authenticated;

-- Client interaction with a generated trend is intentionally narrow.
create or replace function public.set_trend_status(
  p_trend_id uuid,
  p_status public.trend_status
)
returns public.trends
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_trend public.trends;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if p_status not in ('viewed','relevant','not_relevant','unsure','archived') then
    raise exception 'trend_status_not_user_settable' using errcode='23514';
  end if;

  update public.trends
  set status = p_status,
      suppressed_until = case
        when p_status = 'not_relevant' then now() + interval '6 weeks'
        when p_status = 'unsure' then now() + interval '2 weeks'
        else suppressed_until
      end
  where id = p_trend_id and user_id = v_user_id
  returning * into v_trend;

  if not found then raise exception 'trend_not_found' using errcode='P0002'; end if;
  return v_trend;
end;
$$;
revoke all on function public.set_trend_status(uuid,public.trend_status) from public;
grant execute on function public.set_trend_status(uuid,public.trend_status) to authenticated;

-- Explicit, deterministic MVP trend engine. No ML/opaque model.
create or replace function public.evaluate_trends(p_as_of date default current_date)
returns setof public.trends
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_first_use date;
  v_window_start date := p_as_of - 41;
  v_reason record;
  v_context record;
  v_trend public.trends;
  v_algorithm_version constant text := 'rules-v1';
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;

  select min(coalesce(s.planned_date, s.planned_week_start, s.actual_started_at::date, s.created_at::date))
    into v_first_use
  from public.sessions s where s.user_id = v_user_id;

  if v_first_use is null or p_as_of - v_first_use < 20 then
    return;
  end if;

  -- Type A: primary reason selected at least 3 times across at least 2 ISO weeks.
  for v_reason in
    select r.id as reason_id,
           r.label_fr,
           count(*)::int as occurrences,
           count(distinct date_trunc('week', coalesce(s.result_recorded_at, s.updated_at)))::int as distinct_weeks
    from public.session_result_reasons rr
    join public.reason_catalog r on r.id = rr.reason_id
    join public.sessions s on s.id = rr.session_id
    where s.user_id = v_user_id
      and rr.priority = 'primary'
      and coalesce(s.result_recorded_at::date, s.updated_at::date) between v_window_start and p_as_of
    group by r.id, r.label_fr
    having count(*) >= 3
       and count(distinct date_trunc('week', coalesce(s.result_recorded_at, s.updated_at))) >= 2
  loop
    if not exists (
      select 1 from public.trends t
      where t.user_id=v_user_id
        and t.trend_type='recurring_reason'
        and t.algorithm_version=v_algorithm_version
        and t.evidence_summary->>'reason_id'=v_reason.reason_id::text
        and (
          t.status in ('new','viewed','relevant','adjusted')
          or (t.status in ('not_relevant','unsure') and t.suppressed_until > now())
        )
    ) then
      insert into public.trends(
        user_id,trend_type,window_start,window_end,title,statement,numerator,denominator,evidence_summary,algorithm_version
      ) values (
        v_user_id,'recurring_reason',v_window_start,p_as_of,
        'Un motif revient dans vos écarts',
        format('%s a été indiqué comme raison principale %s fois sur les 6 dernières semaines.', v_reason.label_fr, v_reason.occurrences),
        v_reason.occurrences,null,
        jsonb_build_object('reason_id',v_reason.reason_id,'reason_label',v_reason.label_fr,'distinct_weeks',v_reason.distinct_weeks),
        v_algorithm_version
      ) returning * into v_trend;

      insert into public.trend_evidence(trend_id,session_id,reason_id,evidence_type)
      select v_trend.id, s.id, v_reason.reason_id, 'primary_reason'
      from public.session_result_reasons rr
      join public.sessions s on s.id=rr.session_id
      where s.user_id=v_user_id and rr.priority='primary' and rr.reason_id=v_reason.reason_id
        and coalesce(s.result_recorded_at::date,s.updated_at::date) between v_window_start and p_as_of;

      return next v_trend;
    end if;
  end loop;

  -- Type B (first MVP operationalisation): same ISO weekday is an unambiguous comparable context.
  -- Time-of-day buckets are intentionally NOT invented here; they require an explicit product arbitration.
  for v_context in
    with base as (
      select s.id,
             extract(isodow from created_event.new_date)::int as iso_weekday,
             case
               when s.result_status='completed_as_planned'
                    and not exists (
                      select 1 from public.session_planning_events e2
                      where e2.session_id=s.id and e2.event_type <> 'created'
                    ) then 'as_planned'
               when s.result_status in ('completed_adapted','cancelled')
                    or exists (
                      select 1 from public.session_planning_events e3
                      where e3.session_id=s.id and e3.event_type <> 'created'
                    ) then 'changed'
               else 'other'
             end as outcome_pattern
      from public.sessions s
      join lateral (
        select e.new_date
        from public.session_planning_events e
        where e.session_id=s.id and e.event_type='created' and e.new_date is not null
        order by e.occurred_at asc limit 1
      ) created_event on true
      where s.user_id=v_user_id and s.origin='planned'
        and created_event.new_date between v_window_start and p_as_of
        and s.result_status is not null
    ), grouped as (
      select iso_weekday,
             count(*)::int as denominator,
             count(*) filter(where outcome_pattern='as_planned')::int as as_planned_count,
             count(*) filter(where outcome_pattern='changed')::int as changed_count
      from base group by iso_weekday
      having count(*) >= 4
    )
    select *,
           case when as_planned_count >= 3 and as_planned_count::numeric/denominator >= .75 then 'as_planned'
                when changed_count >= 3 and changed_count::numeric/denominator >= .75 then 'changed'
           end as dominant_pattern,
           greatest(as_planned_count,changed_count)::int as numerator
    from grouped
    where (as_planned_count >= 3 and as_planned_count::numeric/denominator >= .75)
       or (changed_count >= 3 and changed_count::numeric/denominator >= .75)
  loop
    if not exists (
      select 1 from public.trends t
      where t.user_id=v_user_id
        and t.trend_type='planning_context'
        and t.algorithm_version=v_algorithm_version
        and t.evidence_summary->>'context_type'='iso_weekday'
        and t.evidence_summary->>'context_value'=v_context.iso_weekday::text
        and t.evidence_summary->>'pattern'=v_context.dominant_pattern
        and (
          t.status in ('new','viewed','relevant','adjusted')
          or (t.status in ('not_relevant','unsure') and t.suppressed_until > now())
        )
    ) then
      insert into public.trends(
        user_id,trend_type,window_start,window_end,title,statement,numerator,denominator,evidence_summary,algorithm_version
      ) values (
        v_user_id,'planning_context',v_window_start,p_as_of,
        'Un contexte de planification se répète',
        case v_context.dominant_pattern
          when 'as_planned' then format('%s de vos %s séances prévues ce jour de la semaine ont été réalisées comme prévu au cours des 6 dernières semaines.',v_context.numerator,v_context.denominator)
          else format('%s de vos %s séances prévues ce jour de la semaine ont été déplacées, annulées ou adaptées au cours des 6 dernières semaines.',v_context.numerator,v_context.denominator)
        end,
        v_context.numerator,v_context.denominator,
        jsonb_build_object('context_type','iso_weekday','context_value',v_context.iso_weekday,'pattern',v_context.dominant_pattern),
        v_algorithm_version
      ) returning * into v_trend;

      insert into public.trend_evidence(trend_id,session_id,planning_event_id,evidence_type)
      select v_trend.id, s.id, created_event.id, 'planning_context_weekday'
      from public.sessions s
      join lateral (
        select e.id,e.new_date
        from public.session_planning_events e
        where e.session_id=s.id and e.event_type='created' and e.new_date is not null
        order by e.occurred_at asc limit 1
      ) created_event on true
      where s.user_id=v_user_id
        and created_event.new_date between v_window_start and p_as_of
        and extract(isodow from created_event.new_date)::int=v_context.iso_weekday;

      return next v_trend;
    end if;
  end loop;
end;
$$;
revoke all on function public.evaluate_trends(date) from public;
grant execute on function public.evaluate_trends(date) to authenticated;

-- One canonical social permission resolver. It deliberately does not rely on client-side masking.
create or replace function public.resolve_social_permission(
  p_owner_user_id uuid,
  p_viewer_user_id uuid,
  p_session_id uuid,
  p_permission_key public.sharing_permission_key
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_allowed boolean;
begin
  if auth.uid() is null then return false; end if;
  if p_viewer_user_id <> auth.uid() and p_owner_user_id <> auth.uid() then return false; end if;
  if p_owner_user_id = p_viewer_user_id then return true; end if;

  if exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id=p_owner_user_id and b.blocked_user_id=p_viewer_user_id)
       or (b.blocker_user_id=p_viewer_user_id and b.blocked_user_id=p_owner_user_id)
  ) then return false; end if;

  if not exists(
    select 1 from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(p_owner_user_id,p_viewer_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(p_owner_user_id,p_viewer_user_id)
      and f.status='accepted'
  ) then return false; end if;

  if p_session_id is not null then
    select o.allowed into v_allowed
    from public.session_sharing_overrides o
    where o.session_id=p_session_id and o.owner_user_id=p_owner_user_id
      and o.viewer_user_id=p_viewer_user_id and o.permission_key=p_permission_key;
    if found then return v_allowed; end if;
  end if;

  select o.allowed into v_allowed
  from public.sharing_person_overrides o
  where o.owner_user_id=p_owner_user_id and o.viewer_user_id=p_viewer_user_id and o.permission_key=p_permission_key;
  if found then return v_allowed; end if;

  if exists(
    select 1 from public.close_friend_flags c
    where c.owner_user_id=p_owner_user_id and c.friend_user_id=p_viewer_user_id and c.enabled
  ) then
    select p.allowed into v_allowed from public.sharing_presets p
    where p.owner_user_id=p_owner_user_id and p.audience='close_friend' and p.permission_key=p_permission_key;
    if found then return v_allowed; end if;
  end if;

  select p.allowed into v_allowed from public.sharing_presets p
  where p.owner_user_id=p_owner_user_id and p.audience='friend' and p.permission_key=p_permission_key;
  return coalesce(v_allowed,false);
end;
$$;
revoke all on function public.resolve_social_permission(uuid,uuid,uuid,public.sharing_permission_key) from public;
grant execute on function public.resolve_social_permission(uuid,uuid,uuid,public.sharing_permission_key) to authenticated;

-- Social profile projection: only allowed columns, never SELECT * then mask in React.
create or replace function public.get_social_profile_summary(p_owner_user_id uuid)
returns table(
  user_id uuid,
  display_name text,
  relationship_status public.friendship_status,
  is_close_friend boolean,
  goal_text text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.user_id,
         p.display_name,
         f.status,
         exists(select 1 from public.close_friend_flags c where c.owner_user_id=auth.uid() and c.friend_user_id=p_owner_user_id and c.enabled),
         case when public.resolve_social_permission(p_owner_user_id,auth.uid(),null,'goal_text')
              then pp.goal_text else null end
  from public.profiles p
  join public.friendships f on least(f.requester_user_id,f.addressee_user_id)=least(p_owner_user_id,auth.uid())
                           and greatest(f.requester_user_id,f.addressee_user_id)=greatest(p_owner_user_id,auth.uid())
  left join public.practice_profiles pp on pp.user_id=p.user_id
  where p.user_id=p_owner_user_id and f.status='accepted'
    and auth.uid() is not null
    and not exists(select 1 from public.user_blocks b where (b.blocker_user_id=p_owner_user_id and b.blocked_user_id=auth.uid()) or (b.blocker_user_id=auth.uid() and b.blocked_user_id=p_owner_user_id));
$$;
revoke all on function public.get_social_profile_summary(uuid) from public;
grant execute on function public.get_social_profile_summary(uuid) to authenticated;

create or replace function public.get_social_recent_activity(p_limit integer default 20)
returns table(
  session_id uuid,
  owner_user_id uuid,
  owner_display_name text,
  activity_label text,
  result_status public.session_result_status,
  duration_minutes integer,
  distance_meters integer,
  occurred_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id,
         s.user_id,
         p.display_name,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'activity_type') then a.label else null end,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'result_status') then s.result_status else null end,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'duration_distance') then s.actual_duration_minutes else null end,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'duration_distance') then s.actual_distance_meters else null end,
         coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at)
  from public.sessions s
  join public.profiles p on p.user_id=s.user_id
  join public.activity_types a on a.id=coalesce(s.actual_activity_type_id,s.activity_type_id)
  where s.user_id <> auth.uid()
    and s.result_status is not null
    and public.resolve_social_permission(s.user_id,auth.uid(),s.id,'completed_activity')
  order by coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at) desc
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;
revoke all on function public.get_social_recent_activity(integer) from public;
grant execute on function public.get_social_recent_activity(integer) to authenticated;

create or replace function public.get_social_planned_sessions(p_limit integer default 20)
returns table(
  session_id uuid,
  owner_user_id uuid,
  owner_display_name text,
  activity_label text,
  planned_date date,
  planned_time time,
  planned_week_start date
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id,
         s.user_id,
         p.display_name,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'activity_type') then a.label else null end,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'planned_day') then s.planned_date else null end,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'planned_exact_time') then s.planned_time else null end,
         case when public.resolve_social_permission(s.user_id,auth.uid(),s.id,'planned_activity') then s.planned_week_start else null end
  from public.sessions s
  join public.profiles p on p.user_id=s.user_id
  join public.activity_types a on a.id=s.activity_type_id
  where s.user_id <> auth.uid()
    and s.origin='planned' and s.result_status is null
    and public.resolve_social_permission(s.user_id,auth.uid(),s.id,'planned_activity')
  order by coalesce(s.planned_date,s.planned_week_start) asc, s.planned_time asc nulls last
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;
revoke all on function public.get_social_planned_sessions(integer) from public;
grant execute on function public.get_social_planned_sessions(integer) to authenticated;

commit;
