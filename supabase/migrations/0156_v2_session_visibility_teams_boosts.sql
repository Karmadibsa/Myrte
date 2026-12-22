begin;

-- Trois points du Cercle (CDC V2 §4.3, §5.3 et §8.4) : qui voit une séance précise, équipes
-- équilibrées proposées, et d'autres encouragements tout prêts.

-- ---------------------------------------------------------------------------
-- 1. Qui voit cette séance (§8.4)
-- ---------------------------------------------------------------------------
-- À part de public.sessions : changer la visibilité ne doit pas modifier updated_at, qui protège
-- la réponse à la séance contre une écriture concurrente. Pas de ligne = réglages habituels.
create table public.session_visibility (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  level public.post_visibility not null,
  updated_at timestamptz not null default now()
);
create index session_visibility_user on public.session_visibility(user_id);
alter table public.session_visibility enable row level security;
revoke all on public.session_visibility from public, anon, authenticated;

-- Le résolveur unique tient compte du choix fait sur la séance :
--   private        personne, même avec un réglage par personne ;
--   close_friends  amis proches seulement ;
--   friends        tous les amis.
-- Ouvrir une séance montre le sport, le jour, la durée et la distance. L'heure, le résultat, le
-- ressenti et les raisons suivent toujours les réglages généraux. Un refus réglé pour une
-- personne reste le plus fort.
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
  v_level public.post_visibility;
  v_close boolean;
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

  v_close := exists(
    select 1 from public.close_friend_flags c
    where c.owner_user_id=p_owner_user_id and c.friend_user_id=p_viewer_user_id and c.enabled
  );

  if p_session_id is not null then
    select v.level into v_level
    from public.session_visibility v
    where v.session_id=p_session_id and v.user_id=p_owner_user_id;
    if v_level='private' or (v_level='close_friends' and not v_close) then return false; end if;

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

  if v_level is not null and p_permission_key in (
    'planned_activity','planned_day','completed_activity','activity_type','duration_distance'
  ) then return true; end if;

  if v_close then
    select p.allowed into v_allowed from public.sharing_presets p
    where p.owner_user_id=p_owner_user_id and p.audience='close_friend' and p.permission_key=p_permission_key;
    if found then return v_allowed; end if;
  end if;

  select p.allowed into v_allowed from public.sharing_presets p
  where p.owner_user_id=p_owner_user_id and p.audience='friend' and p.permission_key=p_permission_key;
  return coalesce(v_allowed,false);
end;
$$;
revoke all on function public.resolve_social_permission(uuid,uuid,uuid,public.sharing_permission_key)
  from public, anon;
grant execute on function public.resolve_social_permission(uuid,uuid,uuid,public.sharing_permission_key)
  to authenticated;

-- `level` : le choix fait sur la séance, ou null. `usual` : ce que donnent les réglages généraux,
-- « privé » tant que rien n'a été partagé.
create function public.get_my_session_visibility(p_session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_key public.sharing_permission_key;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select case when s.result_status is null then 'planned_activity' else 'completed_activity' end
    ::public.sharing_permission_key into v_key
  from public.sessions s where s.id = p_session_id and s.user_id = v_uid;
  if not found then raise exception 'session_not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object(
    'session_id', p_session_id,
    'level', (select v.level from public.session_visibility v where v.session_id = p_session_id),
    'usual', case
      when exists(select 1 from public.sharing_presets p where p.owner_user_id = v_uid
                  and p.audience = 'friend' and p.permission_key = v_key and p.allowed)
        then 'friends'
      when exists(select 1 from public.sharing_presets p where p.owner_user_id = v_uid
                  and p.audience = 'close_friend' and p.permission_key = v_key and p.allowed)
        then 'close_friends'
      else 'private' end
  );
end;
$$;
revoke all on function public.get_my_session_visibility(uuid) from public, anon, authenticated;
grant execute on function public.get_my_session_visibility(uuid) to authenticated;

-- p_level null : la séance suit de nouveau les réglages habituels.
create function public.set_my_session_visibility(p_session_id uuid, p_level text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_level is not null and p_level not in ('private','close_friends','friends') then
    raise exception 'invalid_session_visibility' using errcode = '22023';
  end if;
  if not exists(select 1 from public.sessions s where s.id = p_session_id and s.user_id = v_uid) then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;
  if p_level is null then
    delete from public.session_visibility v where v.session_id = p_session_id;
  else
    insert into public.session_visibility(session_id, user_id, level)
    values (p_session_id, v_uid, p_level::public.post_visibility)
    on conflict (session_id) do update set level = excluded.level, updated_at = now();
  end if;
  return public.get_my_session_visibility(p_session_id);
end;
$$;
revoke all on function public.set_my_session_visibility(uuid, text) from public, anon, authenticated;
grant execute on function public.set_my_session_visibility(uuid, text) to authenticated;

-- Export : même méthode que 0143 et 0152, la fonction est complétée en place.
do $patch$
declare
  v_old text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  v_anchor text := $a$    'weekly_contracts',coalesce(($a$;
  v_new text;
begin
  v_new := replace(v_old, v_anchor, $b$    'session_visibility',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.updated_at,x.session_id)
      from public.session_visibility x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

$b$ || v_anchor);
  if v_new = v_old then
    raise exception 'export_my_data : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

-- ---------------------------------------------------------------------------
-- 2. Équipes équilibrées proposées (§5.3)
-- ---------------------------------------------------------------------------
-- Une personne peut changer d'équipe tant que cela ne modifie aucun score : le défi n'a pas
-- commencé, elle n'a pas encore d'équipe, ou elle n'a pas encore accepté.
create function private.challenge_team_is_open(
  c public.challenges, cp public.challenge_participants
)
returns boolean
language sql
stable
set search_path = public, pg_catalog
as $$
  select cp.status in ('invited', 'accepted')
    and (c.starts_on > current_date or cp.team is null or cp.status = 'invited')
$$;
revoke all on function private.challenge_team_is_open(public.challenges, public.challenge_participants)
  from public, anon, authenticated;

-- Propose sans rien enregistrer. Effectifs d'abord (une personne d'écart au plus), puis total des
-- contrats personnels du défi. Les proches sont ceux de la personne qui crée le défi, et elle seule
-- lance la proposition : ni contrat ni amitié d'une autre personne n'est renvoyé.
create function public.suggest_challenge_teams(p_challenge_id uuid, p_affinity text default 'any')
returns table(user_id uuid, team smallint)
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  c public.challenges;
  r record;
  v_size integer[] := array[0, 0];
  v_load numeric[] := array[0, 0];
  v_cap integer;
  v_mean numeric;
  v_mine integer;
  v_team integer;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_affinity is null or p_affinity not in ('any', 'with', 'against') then
    raise exception 'invalid_affinity' using errcode = '22023';
  end if;
  select * into c from public.challenges
  where id = p_challenge_id and creator_user_id = v_uid and format = 'team_vs_team'
    and cancelled_at is null and ends_on >= current_date;
  if not found then raise exception 'challenge_not_found' using errcode = 'P0002'; end if;

  select ceil(count(*) / 2.0)::integer, coalesce(avg(cp.target_value), 1)
    into v_cap, v_mean
  from public.challenge_participants cp
  where cp.challenge_id = c.id and cp.status in ('invited', 'accepted');

  for r in
    select cp.user_id, cp.team, coalesce(cp.target_value, v_mean) as load
    from public.challenge_participants cp
    where cp.challenge_id = c.id and cp.status in ('invited', 'accepted')
      and not private.challenge_team_is_open(c, cp)
  loop
    v_size[r.team] := v_size[r.team] + 1;
    v_load[r.team] := v_load[r.team] + r.load;
    if r.user_id = v_uid then v_mine := r.team; end if;
  end loop;

  for r in
    select cp.user_id, coalesce(cp.target_value, v_mean) as load,
      p_affinity <> 'any' and exists(
        select 1 from public.close_friend_flags f
        where f.owner_user_id = v_uid and f.friend_user_id = cp.user_id and f.enabled) as close
    from public.challenge_participants cp
    where cp.challenge_id = c.id and private.challenge_team_is_open(c, cp)
    order by cp.user_id = v_uid desc, 3 desc, 2 desc, cp.user_id
  loop
    v_team := case
      when r.close and v_mine is not null
        then case when p_affinity = 'with' then v_mine else 3 - v_mine end
      when v_load[1] <> v_load[2] then case when v_load[1] < v_load[2] then 1 else 2 end
      when v_size[2] < v_size[1] then 2
      else 1 end;
    if v_size[v_team] >= v_cap then v_team := 3 - v_team; end if;
    v_size[v_team] := v_size[v_team] + 1;
    v_load[v_team] := v_load[v_team] + r.load;
    if r.user_id = v_uid then v_mine := v_team; end if;
    user_id := r.user_id;
    team := v_team;
    return next;
  end loop;
end;
$$;
revoke all on function public.suggest_challenge_teams(uuid, text) from public, anon, authenticated;
grant execute on function public.suggest_challenge_teams(uuid, text) to authenticated;

-- Enregistre la répartition que la personne a vue. Une place qui n'est plus libre fait tout échouer :
-- une moitié de proposition ne serait plus équilibrée.
create function public.apply_challenge_teams(
  p_challenge_id uuid, p_user_ids uuid[], p_teams smallint[]
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  c public.challenges;
  v_count integer;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if coalesce(cardinality(p_user_ids), 0) = 0
     or cardinality(p_user_ids) <> coalesce(cardinality(p_teams), 0)
     or exists(select 1 from unnest(p_teams) t where t is null or t not in (1, 2)) then
    raise exception 'invalid_team' using errcode = '22023';
  end if;
  select * into c from public.challenges
  where id = p_challenge_id and creator_user_id = v_uid and format = 'team_vs_team'
    and cancelled_at is null and ends_on >= current_date
  for update;
  if not found then raise exception 'challenge_not_found' using errcode = 'P0002'; end if;
  update public.challenge_participants cp set team = t.team
  from unnest(p_user_ids, p_teams) as t(user_id, team)
  where cp.challenge_id = c.id and cp.user_id = t.user_id
    and private.challenge_team_is_open(c, cp);
  get diagnostics v_count = row_count;
  if v_count <> cardinality(p_user_ids) then
    raise exception 'challenge_team_unavailable' using errcode = 'P0002';
  end if;
  return true;
end;
$$;
revoke all on function public.apply_challenge_teams(uuid, uuid[], smallint[])
  from public, anon, authenticated;
grant execute on function public.apply_challenge_teams(uuid, uuid[], smallint[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Encouragements tout prêts en réponse à un Coup de mou (§4.3)
-- ---------------------------------------------------------------------------
-- Aucun ne pousse à faire plus : alléger, décaler et se reposer sont des réponses à part entière.
insert into public.social_reaction_catalog(key,label_fr,sort_order) values
  ('boost_walk','Une marche tranquille, ça compte aussi.',140),
  ('boost_together','On la fait ensemble cette semaine ?',150),
  ('boost_other_day','Et si tu la décalais à un jour plus calme ?',160),
  ('boost_rest','Si tu as besoin de souffler, repose-toi. Ça fait partie du rythme.',170),
  ('boost_listen','Prends ton temps. Je suis là si tu veux en parler.',180);

commit;
