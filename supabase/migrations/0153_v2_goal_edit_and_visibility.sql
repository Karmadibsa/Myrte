begin;

-- Objectifs modifiables et visibilité par objectif (CDC V2 §2, §8.4, §11.3).
-- Privé par défaut : aucun objectif existant ne devient visible.
alter table public.user_goals
  add column visibility public.post_visibility not null default 'private';

create or replace function private.goal_json(p_goal public.user_goals)
returns jsonb
language sql
stable
security definer
set search_path = public, private
as $$
  select jsonb_build_object(
    'id',p_goal.id,
    'category',p_goal.category,
    'title',p_goal.title,
    'unit',p_goal.unit,
    'start_value',p_goal.start_value,
    'current_value',p_goal.current_value,
    'target_value',p_goal.target_value,
    'deadline_mode',p_goal.deadline_mode,
    'flexible_period',p_goal.flexible_period,
    'due_on',p_goal.due_on,
    'status',p_goal.status,
    'visibility',p_goal.visibility,
    'created_at',p_goal.created_at,
    'entries',coalesce((
      select jsonb_agg(
        jsonb_build_object('value',e.value,'recorded_on',e.recorded_on)
        order by e.recorded_on
      )
      from public.user_goal_entries e
      where e.goal_id=p_goal.id
    ),'[]'::jsonb)
  );
$$;
revoke all on function private.goal_json(public.user_goals) from public, anon, authenticated;

-- L'intitulé et l'unité se figent dès la première valeur notée : les questionnaires J0, J14 et
-- J28 comparent la même question dans le temps. Le but, l'échéance et la visibilité restent libres.
create function public.update_my_goal(
  p_goal_id uuid,
  p_title text,
  p_unit text default null,
  p_target_value numeric default null,
  p_deadline_mode text default 'own_pace',
  p_flexible_period text default null,
  p_due_on date default null,
  p_visibility text default 'private'
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
  v_goal public.user_goals;
  v_title text := trim(p_title);
  v_unit text := nullif(trim(coalesce(p_unit, '')), '');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_visibility is null or p_visibility not in ('private','close_friends','friends') then
    raise exception 'invalid_goal_visibility' using errcode = '22023';
  end if;
  select * into v_goal from public.user_goals g
  where g.id = p_goal_id and g.user_id = v_uid for update;
  if not found then
    raise exception 'goal_not_found' using errcode = 'P0002';
  end if;
  if (v_title, v_unit) is distinct from (v_goal.title, v_goal.unit)
    and exists (select 1 from public.user_goal_entries e where e.goal_id = v_goal.id) then
    raise exception 'goal_wording_locked' using errcode = '22023';
  end if;
  update public.user_goals g set
    title = v_title, unit = v_unit, target_value = p_target_value,
    deadline_mode = coalesce(p_deadline_mode, 'own_pace'),
    flexible_period = p_flexible_period, due_on = p_due_on,
    visibility = p_visibility::public.post_visibility
  where g.id = v_goal.id
  returning * into v_goal;
  return private.goal_json(v_goal);
end;
$$;
revoke all on function public.update_my_goal(uuid,text,text,numeric,text,text,date,text)
  from public, anon, authenticated;
grant execute on function public.update_my_goal(uuid,text,text,numeric,text,text,date,text)
  to authenticated;

-- Objectifs qu'un ami a choisi de montrer : mêmes règles que ses publications. Ni l'historique
-- des valeurs, ni les objectifs mis de côté. Une liste vide ne dit pas s'il en cache.
create function public.get_friend_goals(p_owner_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not private.are_friends(v_uid, p_owner_user_id) then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', g.id, 'category', g.category, 'title', g.title, 'unit', g.unit,
      'current_value', g.current_value, 'target_value', g.target_value, 'status', g.status
    ) order by g.created_at, g.id)
    from public.user_goals g
    where g.user_id = p_owner_user_id and g.status in ('active','achieved')
      and (g.visibility = 'friends' or (g.visibility = 'close_friends' and exists (
        select 1 from public.close_friend_flags c
        where c.owner_user_id = p_owner_user_id and c.friend_user_id = v_uid and c.enabled)))
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.get_friend_goals(uuid) from public, anon, authenticated;
grant execute on function public.get_friend_goals(uuid) to authenticated;

commit;
