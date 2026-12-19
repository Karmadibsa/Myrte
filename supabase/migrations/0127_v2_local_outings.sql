begin;

-- Social V2, lot E (phase 3.5) : sorties collectives locales par commune et rayon
-- en km, sans GPS (CDC V2 §5.3 point 7). L'utilisateur choisit une commune dans une
-- liste et un rayon ; la distance est calculée en base entre centres de communes
-- (formule de haversine, arrondie au km, comme `communeDistanceKm` dans
-- packages/domain). Aucune position n'est jamais collectée.
--
-- Une sortie est hebdomadaire (jour + heure fixes, ex. « Blablarun Lunéville,
-- mercredi 18h30 »). Elle est visible de ses amis, ou de tous les membres si
-- l'organisateur la rend publique (clubs). Le bouton « Je participe » enregistre la
-- participation ; l'ajout à la Semaine-Type est fait par l'interface avec les RPC
-- de planning existantes.
--
-- La liste de communes livrée ici est un amorçage de la zone de l'étude (centres de
-- communes, précision de l'ordre du km). Elle sera complétée par un import de
-- référence (décision à prendre avec Axel).

create table public.communes (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(trim(name)) between 1 and 80),
  department text not null,
  lat numeric(8, 5) not null check (lat between -90 and 90),
  lon numeric(8, 5) not null check (lon between -180 and 180)
);

insert into public.communes(id, name, department, lat, lon) values
  ('nancy', 'Nancy', '54', 48.69210, 6.18440),
  ('luneville', 'Lunéville', '54', 48.59250, 6.49750),
  ('toul', 'Toul', '54', 48.67530, 5.89140),
  ('baccarat', 'Baccarat', '54', 48.45030, 6.74290),
  ('saint-die-des-vosges', 'Saint-Dié-des-Vosges', '88', 48.28500, 6.94900),
  ('epinal', 'Épinal', '88', 48.17360, 6.44960),
  ('metz', 'Metz', '57', 49.11930, 6.17570),
  ('pont-a-mousson', 'Pont-à-Mousson', '54', 48.90500, 6.05390),
  ('vandoeuvre-les-nancy', 'Vandœuvre-lès-Nancy', '54', 48.65850, 6.15360),
  ('laxou', 'Laxou', '54', 48.68740, 6.14030),
  ('dombasle-sur-meurthe', 'Dombasle-sur-Meurthe', '54', 48.62690, 6.34690),
  ('saint-nicolas-de-port', 'Saint-Nicolas-de-Port', '54', 48.62830, 6.29750),
  ('longwy', 'Longwy', '54', 49.52120, 5.76120),
  ('bar-le-duc', 'Bar-le-Duc', '55', 48.77260, 5.16080);

alter table public.communes enable row level security;
revoke all on table public.communes from public, anon, authenticated;
grant select on table public.communes to authenticated;
create policy communes_authenticated_select on public.communes
  for select to authenticated using (true);

create table public.outings (
  id uuid primary key default gen_random_uuid(),
  organizer_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 80),
  commune_id text not null references public.communes(id),
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  activity_type_id uuid not null references public.activity_types(id),
  duration_minutes smallint not null check (duration_minutes between 5 and 600),
  distance_km numeric(5, 1) check (distance_km is null or distance_km between 0 and 500),
  is_public boolean not null default false,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create index outings_commune_idx on public.outings (commune_id) where cancelled_at is null;
create index outings_organizer_idx on public.outings (organizer_user_id);

create table public.outing_participants (
  outing_id uuid not null references public.outings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (outing_id, user_id)
);
create index outing_participants_user_idx on public.outing_participants (user_id);

create or replace function private.commune_distance_km(p_a text, p_b text)
returns integer
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case when p_a = p_b then 0 else (
    select round(2 * 6371 * asin(least(1, sqrt(
      power(sin(radians(b.lat - a.lat) / 2), 2)
      + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(radians(b.lon - a.lon) / 2), 2)
    ))))::integer
    from public.communes a, public.communes b
    where a.id = p_a and b.id = p_b
  ) end
$$;
revoke all on function private.commune_distance_km(text, text) from public, anon, authenticated;

create or replace function private.can_view_outing(p_viewer uuid, p_outing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p_viewer is not null and exists(
    select 1 from public.outings o
    where o.id = p_outing_id
      and (
        o.organizer_user_id = p_viewer
        or (
          o.cancelled_at is null
          and not private.users_blocked(p_viewer, o.organizer_user_id)
          and (o.is_public or private.are_friends(p_viewer, o.organizer_user_id))
        )
      )
  )
$$;
revoke all on function private.can_view_outing(uuid, uuid) from public, anon, authenticated;

create or replace function public.viewer_can_see_outing(p_outing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$ select private.can_view_outing(auth.uid(), p_outing_id) $$;
revoke all on function public.viewer_can_see_outing(uuid) from public, anon, authenticated;
grant execute on function public.viewer_can_see_outing(uuid) to authenticated;

alter table public.outings enable row level security;
alter table public.outing_participants enable row level security;
revoke all on table public.outings, public.outing_participants from public, anon, authenticated;
grant select on table public.outings, public.outing_participants to authenticated;
create policy outings_visible_select on public.outings
  for select to authenticated using (public.viewer_can_see_outing(id));
create policy outing_participants_own_select on public.outing_participants
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.create_outing(
  p_title text,
  p_commune_id text,
  p_weekday smallint,
  p_start_time time,
  p_activity_type_id uuid,
  p_duration_minutes smallint,
  p_distance_km numeric default null,
  p_is_public boolean default false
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
  if not exists(select 1 from public.communes where id = p_commune_id) then
    raise exception 'commune_not_found' using errcode = 'P0002';
  end if;
  if not exists(select 1 from public.activity_types t
                where t.id = p_activity_type_id and t.hidden_at is null
                  and (t.is_system or t.owner_user_id = v_uid)) then
    raise exception 'activity_type_not_found' using errcode = 'P0002';
  end if;
  insert into public.outings(organizer_user_id, title, commune_id, weekday, start_time,
                             activity_type_id, duration_minutes, distance_km, is_public)
  values (v_uid, trim(p_title), p_commune_id, p_weekday, p_start_time,
          p_activity_type_id, p_duration_minutes, p_distance_km, coalesce(p_is_public, false))
  returning id into v_id;
  insert into public.outing_participants(outing_id, user_id) values (v_id, v_uid);
  return v_id;
end;
$$;

create or replace function public.cancel_outing(p_outing_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  update public.outings set cancelled_at = coalesce(cancelled_at, now())
  where id = p_outing_id and organizer_user_id = v_uid;
  if not found then raise exception 'outing_not_found' using errcode = 'P0002'; end if;
  return true;
end;
$$;

create or replace function public.join_outing(p_outing_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not private.can_view_outing(v_uid, p_outing_id)
     or exists(select 1 from public.outings where id = p_outing_id and cancelled_at is not null) then
    raise exception 'outing_not_found' using errcode = 'P0002';
  end if;
  insert into public.outing_participants(outing_id, user_id) values (p_outing_id, v_uid)
  on conflict do nothing;
  return true;
end;
$$;

create or replace function public.leave_outing(p_outing_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  delete from public.outing_participants where outing_id = p_outing_id and user_id = v_uid;
  return found;
end;
$$;

-- Recherche par commune choisie et rayon en km (0 à 100), triée par distance.
create or replace function public.search_outings(p_commune_id text, p_radius_km integer)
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
  if not exists(select 1 from public.communes where id = p_commune_id) then
    raise exception 'commune_not_found' using errcode = 'P0002';
  end if;
  if p_radius_km is null or p_radius_km < 0 or p_radius_km > 100 then
    raise exception 'invalid_radius' using errcode = '22023';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(x)::jsonb order by x.distance_km, x.weekday, x.start_time)
    from (
      select
        o.id,
        o.title,
        c.id as commune_id,
        c.name as commune_name,
        private.commune_distance_km(p_commune_id, o.commune_id) as distance_km,
        o.weekday,
        to_char(o.start_time, 'HH24:MI') as start_time,
        t.canonical_key as activity_key,
        t.label as activity_label,
        o.duration_minutes,
        o.distance_km as route_km,
        o.is_public,
        private.display_short(o.organizer_user_id) as organizer_display,
        o.organizer_user_id = v_uid as is_mine,
        (select count(*) from public.outing_participants op where op.outing_id = o.id) as participants_count,
        exists(select 1 from public.outing_participants op
               where op.outing_id = o.id and op.user_id = v_uid) as joined
      from public.outings o
      join public.communes c on c.id = o.commune_id
      join public.activity_types t on t.id = o.activity_type_id
      where private.can_view_outing(v_uid, o.id)
        and o.cancelled_at is null
        and private.commune_distance_km(p_commune_id, o.commune_id) <= p_radius_km
    ) x
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.create_outing(text,text,smallint,time,uuid,smallint,numeric,boolean) from public, anon, authenticated;
grant execute on function public.create_outing(text,text,smallint,time,uuid,smallint,numeric,boolean) to authenticated;
revoke all on function public.cancel_outing(uuid) from public, anon, authenticated;
grant execute on function public.cancel_outing(uuid) to authenticated;
revoke all on function public.join_outing(uuid) from public, anon, authenticated;
grant execute on function public.join_outing(uuid) to authenticated;
revoke all on function public.leave_outing(uuid) from public, anon, authenticated;
grant execute on function public.leave_outing(uuid) to authenticated;
revoke all on function public.search_outings(text,integer) from public, anon, authenticated;
grant execute on function public.search_outings(text,integer) to authenticated;

commit;
