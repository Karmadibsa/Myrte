begin;

-- Social V2, lot E (phase 3.4) : défis équilibrés (CDC V2 §5.3, formats 1 à 6).
--
-- Principe : chaque score est rapporté au contrat personnel de la personne
-- (cible figée à l'acceptation) et plafonné : 110 % en coopératif, 115 % en duel
-- ou équipe contre équipe, 100 % pour le contrat de semaine. Aucun classement
-- individuel punitif. Les mêmes règles existent côté client dans
-- packages/domain/src/challenge-scoring.ts.
--
-- Formats : relative_effort, week_contract, bingo, crossed_caps, team_vs_team,
-- community (Pierre à l'édifice : jauge collective, détail nominatif réservé aux
-- amis mutuels). Un défi communautaire est créé par l'administration (hors RPC
-- utilisateur), tout membre peut le rejoindre.
-- Invitation : seulement parmi les amis du créateur. Écritures par RPC uniquement.

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  creator_user_id uuid references auth.users(id) on delete cascade,
  format text not null check (format in (
    'relative_effort', 'week_contract', 'bingo', 'crossed_caps', 'team_vs_team', 'community'
  )),
  title text not null check (char_length(trim(title)) between 3 and 80),
  starts_on date not null,
  ends_on date not null,
  metric text not null default 'sessions' check (metric in ('km', 'minutes', 'sessions')),
  mode text not null default 'coop' check (mode in ('coop', 'duel')),
  target_sessions integer check (target_sessions is null or target_sessions > 0),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  constraint challenges_dates check (ends_on >= starts_on and ends_on - starts_on <= 92),
  constraint challenges_community_shape check (
    (format = 'community') = (creator_user_id is null)
  ),
  constraint challenges_community_target check (format <> 'community' or target_sessions is not null)
);
create index challenges_creator_idx on public.challenges (creator_user_id);

create table public.challenge_participants (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'accepted', 'declined', 'left')),
  team smallint check (team is null or team between 1 and 4),
  target_value numeric(7, 1) check (target_value is null or target_value > 0),
  goal_label text check (goal_label is null or char_length(trim(goal_label)) between 1 and 120),
  manual_pct smallint not null default 0 check (manual_pct between 0 and 100),
  bingo_cells smallint[] not null default '{}' check (bingo_cells <@ array[1,2,3,4,5]::smallint[]),
  invited_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (challenge_id, user_id)
);
create index challenge_participants_user_idx on public.challenge_participants (user_id);

create or replace function private.challenge_actual(
  p_user uuid, p_start date, p_end date, p_metric text
)
returns numeric
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce(sum(case p_metric
    when 'km' then coalesce(s.actual_distance_meters, 0) / 1000.0
    when 'minutes' then coalesce(s.actual_duration_minutes, 0)
    else 1 end), 0)
  from public.sessions s
  where s.user_id = p_user
    and s.result_status in ('completed_as_planned', 'completed_adapted',
                            'completed_spontaneous', 'completed_plus')
    and coalesce((s.actual_started_at at time zone 'Europe/Paris')::date, s.planned_date,
                 (s.result_recorded_at at time zone 'Europe/Paris')::date) between p_start and p_end
$$;

-- Score en % du contrat personnel, plafonné selon le format.
create or replace function private.challenge_score_pct(p_challenge_id uuid, p_user uuid)
returns integer
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  c public.challenges;
  cp public.challenge_participants;
  v_actual numeric;
  v_raw numeric;
begin
  select * into c from public.challenges where id = p_challenge_id;
  select * into cp from public.challenge_participants
  where challenge_id = p_challenge_id and user_id = p_user and status = 'accepted';
  if c.id is null or cp.user_id is null then return null; end if;

  case c.format
    when 'bingo' then
      return round(cardinality(cp.bingo_cells) * 100 / 5.0)::integer;
    when 'crossed_caps' then
      return cp.manual_pct;
    when 'community' then
      return null;
    when 'week_contract' then
      v_actual := private.challenge_actual(p_user, c.starts_on, c.ends_on, 'sessions');
      if coalesce(cp.target_value, 0) <= 0 then return 0; end if;
      return least(100, round(v_actual / cp.target_value * 100))::integer;
    else
      v_actual := private.challenge_actual(p_user, c.starts_on, c.ends_on, c.metric);
      if coalesce(cp.target_value, 0) <= 0 or v_actual <= 0 then return 0; end if;
      v_raw := round(v_actual / cp.target_value * 100);
      return least(case when c.format = 'team_vs_team' or c.mode = 'duel' then 115 else 110 end, v_raw)::integer;
  end case;
end;
$$;
revoke all on function private.challenge_actual(uuid, date, date, text) from public, anon, authenticated;
revoke all on function private.challenge_score_pct(uuid, uuid) from public, anon, authenticated;

create or replace function private.can_view_challenge(p_viewer uuid, p_challenge_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p_viewer is not null and exists(
    select 1 from public.challenges c
    where c.id = p_challenge_id
      and (
        c.format = 'community'
        or c.creator_user_id = p_viewer
        or exists(select 1 from public.challenge_participants cp
                  where cp.challenge_id = c.id and cp.user_id = p_viewer
                    and cp.status in ('invited', 'accepted'))
      )
  )
$$;
revoke all on function private.can_view_challenge(uuid, uuid) from public, anon, authenticated;

create or replace function public.viewer_can_see_challenge(p_challenge_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$ select private.can_view_challenge(auth.uid(), p_challenge_id) $$;
revoke all on function public.viewer_can_see_challenge(uuid) from public, anon, authenticated;
grant execute on function public.viewer_can_see_challenge(uuid) to authenticated;

alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;
revoke all on table public.challenges, public.challenge_participants from public, anon, authenticated;
grant select on table public.challenges to authenticated;
grant select on table public.challenge_participants to authenticated;
create policy challenges_visible_select on public.challenges
  for select to authenticated using (public.viewer_can_see_challenge(id));
create policy challenge_participants_own_select on public.challenge_participants
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.create_challenge(
  p_format text,
  p_title text,
  p_starts_on date,
  p_ends_on date,
  p_metric text default 'sessions',
  p_mode text default 'coop',
  p_target_value numeric default null,
  p_goal_label text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_format = 'community' then raise exception 'community_admin_only' using errcode = '42501'; end if;
  insert into public.challenges(creator_user_id, format, title, starts_on, ends_on, metric, mode)
  values (v_uid, p_format, trim(p_title), p_starts_on, p_ends_on,
          case when p_format = 'week_contract' then 'sessions' else coalesce(p_metric, 'sessions') end,
          case when p_format = 'team_vs_team' then 'duel' else coalesce(p_mode, 'coop') end)
  returning id into v_id;
  insert into public.challenge_participants(challenge_id, user_id, status, target_value, goal_label, responded_at)
  values (v_id, v_uid, 'accepted', p_target_value, p_goal_label, now());
  return v_id;
end;
$$;

create or replace function public.invite_to_challenge(
  p_challenge_id uuid, p_user_id uuid, p_team smallint default null
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  c public.challenges;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into c from public.challenges
  where id = p_challenge_id and creator_user_id = v_uid and cancelled_at is null;
  if not found then raise exception 'challenge_not_found' using errcode = 'P0002'; end if;
  if c.ends_on < current_date then raise exception 'challenge_ended' using errcode = '55000'; end if;
  if not private.are_friends(v_uid, p_user_id) then
    raise exception 'friendship_required' using errcode = '42501';
  end if;
  insert into public.challenge_participants(challenge_id, user_id, team)
  values (p_challenge_id, p_user_id, p_team)
  on conflict (challenge_id, user_id) do update
    set team = excluded.team,
        status = case when public.challenge_participants.status in ('declined', 'left')
                      then 'invited' else public.challenge_participants.status end
  where public.challenge_participants.status <> 'accepted';
  return true;
end;
$$;

create or replace function public.respond_challenge(
  p_challenge_id uuid, p_accept boolean,
  p_target_value numeric default null, p_goal_label text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  update public.challenge_participants set
    status = case when p_accept then 'accepted' else 'declined' end,
    target_value = case when p_accept then p_target_value else target_value end,
    goal_label = case when p_accept then p_goal_label else goal_label end,
    responded_at = now()
  where challenge_id = p_challenge_id and user_id = v_uid and status = 'invited'
    and exists(select 1 from public.challenges c where c.id = p_challenge_id and c.cancelled_at is null);
  if not found then raise exception 'invitation_not_found' using errcode = 'P0002'; end if;
  return true;
end;
$$;

create or replace function public.join_community_challenge(p_challenge_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not exists(select 1 from public.challenges
                where id = p_challenge_id and format = 'community' and cancelled_at is null) then
    raise exception 'challenge_not_found' using errcode = 'P0002';
  end if;
  insert into public.challenge_participants(challenge_id, user_id, status, responded_at)
  values (p_challenge_id, v_uid, 'accepted', now())
  on conflict (challenge_id, user_id) do update set status = 'accepted', responded_at = now();
  return true;
end;
$$;

create or replace function public.leave_challenge(p_challenge_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  update public.challenge_participants set status = 'left', responded_at = now()
  where challenge_id = p_challenge_id and user_id = v_uid and status in ('invited', 'accepted');
  return found;
end;
$$;

create or replace function public.set_challenge_cap_progress(p_challenge_id uuid, p_pct integer)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_pct is null or p_pct < 0 or p_pct > 100 then raise exception 'invalid_progress' using errcode = '22023'; end if;
  update public.challenge_participants cp set manual_pct = p_pct
  from public.challenges c
  where cp.challenge_id = p_challenge_id and cp.user_id = v_uid and cp.status = 'accepted'
    and c.id = cp.challenge_id and c.format = 'crossed_caps' and c.cancelled_at is null;
  if not found then raise exception 'challenge_not_found' using errcode = 'P0002'; end if;
  return true;
end;
$$;

create or replace function public.set_bingo_cell(p_challenge_id uuid, p_cell smallint, p_done boolean)
returns smallint[]
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_cells smallint[];
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_cell is null or p_cell not between 1 and 5 then raise exception 'invalid_cell' using errcode = '22023'; end if;
  update public.challenge_participants cp set bingo_cells = case
      when p_done then (select array_agg(distinct x order by x) from unnest(cp.bingo_cells || p_cell) x)
      else array_remove(cp.bingo_cells, p_cell) end
  from public.challenges c
  where cp.challenge_id = p_challenge_id and cp.user_id = v_uid and cp.status = 'accepted'
    and c.id = cp.challenge_id and c.format = 'bingo' and c.cancelled_at is null
  returning cp.bingo_cells into v_cells;
  if not found then raise exception 'challenge_not_found' using errcode = 'P0002'; end if;
  return v_cells;
end;
$$;

-- Détail d'un défi. Jamais de classement : chaque personne a son % ; l'équipe son
-- score moyen. Communautaire : détail nominatif pour soi et les amis, le reste en
-- jauge agrégée anonyme.
create or replace function public.get_challenge(p_challenge_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  c public.challenges;
  v_result jsonb;
  v_total integer;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not private.can_view_challenge(v_uid, p_challenge_id) then
    raise exception 'challenge_not_found' using errcode = 'P0002';
  end if;
  select * into c from public.challenges where id = p_challenge_id;

  if c.format = 'community' then
    select coalesce(sum(private.challenge_actual(cp.user_id, c.starts_on, c.ends_on, 'sessions')), 0)::integer
      into v_total
    from public.challenge_participants cp where cp.challenge_id = c.id and cp.status = 'accepted';
    return jsonb_build_object(
      'id', c.id, 'format', c.format, 'title', c.title, 'starts_on', c.starts_on, 'ends_on', c.ends_on,
      'target_sessions', c.target_sessions,
      'total_sessions', v_total,
      'collective_pct', least(110, round(v_total * 100.0 / c.target_sessions))::integer,
      'participants_count', (select count(*) from public.challenge_participants cp
                             where cp.challenge_id = c.id and cp.status = 'accepted'),
      'joined', exists(select 1 from public.challenge_participants cp
                       where cp.challenge_id = c.id and cp.user_id = v_uid and cp.status = 'accepted'),
      'friends', coalesce((
        select jsonb_agg(jsonb_build_object(
          'user_id', cp.user_id,
          'display', private.display_short(cp.user_id),
          'is_me', cp.user_id = v_uid,
          'sessions', private.challenge_actual(cp.user_id, c.starts_on, c.ends_on, 'sessions')::integer))
        from public.challenge_participants cp
        where cp.challenge_id = c.id and cp.status = 'accepted'
          and (cp.user_id = v_uid or private.are_friends(v_uid, cp.user_id))
      ), '[]'::jsonb)
    );
  end if;

  select jsonb_build_object(
    'id', c.id, 'format', c.format, 'title', c.title, 'starts_on', c.starts_on, 'ends_on', c.ends_on,
    'metric', c.metric, 'mode', c.mode, 'is_creator', c.creator_user_id = v_uid,
    'cancelled', c.cancelled_at is not null,
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', cp.user_id,
        'display', private.display_short(cp.user_id),
        'is_me', cp.user_id = v_uid,
        'status', cp.status,
        'team', cp.team,
        'goal_label', cp.goal_label,
        'pct', private.challenge_score_pct(c.id, cp.user_id)
      ) order by cp.invited_at)
      from public.challenge_participants cp
      where cp.challenge_id = c.id and cp.status in ('invited', 'accepted')
    ), '[]'::jsonb),
    'teams', case when c.format = 'team_vs_team' then coalesce((
      select jsonb_agg(jsonb_build_object('team', t.team, 'mean_pct', t.mean_pct) order by t.team)
      from (
        select cp.team, round(avg(private.challenge_score_pct(c.id, cp.user_id)))::integer as mean_pct
        from public.challenge_participants cp
        where cp.challenge_id = c.id and cp.status = 'accepted' and cp.team is not null
        group by cp.team
      ) t
    ), '[]'::jsonb) end,
    'average_pct', case when c.format = 'week_contract' then (
      select round(avg(private.challenge_score_pct(c.id, cp.user_id)))::integer
      from public.challenge_participants cp where cp.challenge_id = c.id and cp.status = 'accepted'
    ) end
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public.list_my_challenges()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'format', c.format, 'title', c.title,
      'starts_on', c.starts_on, 'ends_on', c.ends_on,
      'my_status', cp.status, 'cancelled', c.cancelled_at is not null,
      'my_pct', private.challenge_score_pct(c.id, v_uid)
    ) order by c.ends_on desc)
    from public.challenge_participants cp
    join public.challenges c on c.id = cp.challenge_id
    where cp.user_id = v_uid and cp.status in ('invited', 'accepted')
  ), '[]'::jsonb);
end;
$$;

create or replace function public.cancel_challenge(p_challenge_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  update public.challenges set cancelled_at = coalesce(cancelled_at, now())
  where id = p_challenge_id and creator_user_id = v_uid;
  if not found then raise exception 'challenge_not_found' using errcode = 'P0002'; end if;
  return true;
end;
$$;

revoke all on function public.create_challenge(text,text,date,date,text,text,numeric,text) from public, anon, authenticated;
grant execute on function public.create_challenge(text,text,date,date,text,text,numeric,text) to authenticated;
revoke all on function public.invite_to_challenge(uuid,uuid,smallint) from public, anon, authenticated;
grant execute on function public.invite_to_challenge(uuid,uuid,smallint) to authenticated;
revoke all on function public.respond_challenge(uuid,boolean,numeric,text) from public, anon, authenticated;
grant execute on function public.respond_challenge(uuid,boolean,numeric,text) to authenticated;
revoke all on function public.join_community_challenge(uuid) from public, anon, authenticated;
grant execute on function public.join_community_challenge(uuid) to authenticated;
revoke all on function public.leave_challenge(uuid) from public, anon, authenticated;
grant execute on function public.leave_challenge(uuid) to authenticated;
revoke all on function public.set_challenge_cap_progress(uuid,integer) from public, anon, authenticated;
grant execute on function public.set_challenge_cap_progress(uuid,integer) to authenticated;
revoke all on function public.set_bingo_cell(uuid,smallint,boolean) from public, anon, authenticated;
grant execute on function public.set_bingo_cell(uuid,smallint,boolean) to authenticated;
revoke all on function public.get_challenge(uuid) from public, anon, authenticated;
grant execute on function public.get_challenge(uuid) to authenticated;
revoke all on function public.list_my_challenges() from public, anon, authenticated;
grant execute on function public.list_my_challenges() to authenticated;
revoke all on function public.cancel_challenge(uuid) from public, anon, authenticated;
grant execute on function public.cancel_challenge(uuid) to authenticated;

commit;
