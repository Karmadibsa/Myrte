begin;

drop function if exists public.get_social_recent_activity(integer);

create function public.get_social_recent_activity(
  p_limit integer default 20
)
returns table(
  session_id uuid,
  owner_user_id uuid,
  owner_display_name text,
  activity_label text,
  result_status public.session_result_status,
  duration_minutes integer,
  distance_meters integer,
  feeling_score smallint,
  was_moved boolean,
  was_cancelled boolean,
  reason_labels text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.user_id,
    p.display_name,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'activity_type'
      )
      then a.label
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'result_status'
      )
      or (
        s.result_status='cancelled'
        and public.resolve_social_permission(
          s.user_id,auth.uid(),s.id,'moved_cancelled'
        )
      )
      then s.result_status
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'duration_distance'
      )
      then s.actual_duration_minutes
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'duration_distance'
      )
      then s.actual_distance_meters
      else null
    end,

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'feeling'
      )
      then sf.feeling_score
      else null
    end,

    (
      public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'moved_cancelled'
      )
      and exists(
        select 1
        from public.session_planning_events pe
        where pe.session_id=s.id
          and pe.event_type<>'created'
      )
    ),

    (
      s.result_status='cancelled'
      and public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'moved_cancelled'
      )
    ),

    case
      when public.resolve_social_permission(
        s.user_id,auth.uid(),s.id,'reasons'
      )
      then coalesce(
        array(
          select q.label
          from (
            select r.label_fr as label
            from public.session_result_reasons rr
            join public.reason_catalog r on r.id=rr.reason_id
            where rr.session_id=s.id

            union

            select r.label_fr as label
            from public.planning_event_reasons per
            join public.session_planning_events pe
              on pe.id=per.planning_event_id
            join public.reason_catalog r on r.id=per.reason_id
            where pe.session_id=s.id
              and public.resolve_social_permission(
                s.user_id,auth.uid(),s.id,'moved_cancelled'
              )
          ) q
          order by q.label
        ),
        '{}'::text[]
      )
      else '{}'::text[]
    end

  from public.sessions s
  join public.profiles p on p.user_id=s.user_id
  join public.activity_types a
    on a.id=coalesce(s.actual_activity_type_id,s.activity_type_id)
  left join public.session_feelings sf on sf.session_id=s.id

  where auth.uid() is not null
    and s.user_id<>auth.uid()
    and s.result_status is not null
    and (
      (
        s.result_status in (
          'completed_as_planned',
          'completed_adapted',
          'completed_spontaneous'
        )
        and public.resolve_social_permission(
          s.user_id,auth.uid(),s.id,'completed_activity'
        )
      )
      or (
        s.result_status='cancelled'
        and public.resolve_social_permission(
          s.user_id,auth.uid(),s.id,'moved_cancelled'
        )
      )
    )

  order by
    coalesce(s.result_recorded_at,s.actual_started_at,s.updated_at) desc,
    s.id
  limit greatest(1,least(coalesce(p_limit,20),50));
$$;

revoke all on function public.get_social_recent_activity(integer)
  from public, anon, authenticated;
grant execute on function public.get_social_recent_activity(integer)
  to authenticated;

commit;
