begin;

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
        'id',s.id,'activity_type_id',s.activity_type_id,'planned_date',s.planned_date,
        'planned_time',s.planned_time,'planned_week_start',s.planned_week_start,
        'planning_precision',s.planning_precision
      ) order by coalesce(s.planned_date,s.planned_week_start),s.planned_time nulls last),'[]'::jsonb)
      from public.sessions s
      where s.user_id=v_user_id and s.origin='planned' and s.result_status is null
        and coalesce(s.planned_date,s.planned_week_start) between v_today and v_today+7
    ),
    'pending_results',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',s.id,'activity_type_id',s.activity_type_id,'planned_date',s.planned_date,'planned_time',s.planned_time
      ) order by s.planned_date,s.planned_time nulls last),'[]'::jsonb)
      from public.sessions s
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
