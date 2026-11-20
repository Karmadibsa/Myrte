begin;

create or replace function public.get_my_study_actions()
returns table(
  action_id uuid,
  action_type text,
  due_at timestamptz,
  status text,
  external_url text,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = private, public
as $$
  select
    sa.id,
    sa.action_type::text,
    sa.due_at,
    sa.status::text,
    case
      when sp.withdrawn_at is null and sa.status='available'
      then sa.external_url
      else null
    end,
    sa.completed_at
  from private.study_actions sa
  join private.study_participants sp
    on sp.id=sa.study_participant_id
  where sp.user_id=auth.uid()
    and auth.uid() is not null
    and (
      sp.withdrawn_at is null
      or sa.status in ('completed','skipped')
    )
  order by
    case sa.status when 'available' then 0 when 'upcoming' then 1 else 2 end,
    sa.due_at nulls last,
    sa.created_at;
$$;

revoke all on function public.get_my_study_actions()
  from public, anon, authenticated;
grant execute on function public.get_my_study_actions()
  to authenticated;

commit;
