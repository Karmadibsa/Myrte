begin;

-- Étiquettes de séance, trail et dénivelé (CDC V2 §3).
--  1. Le trail devient un sport proposé à tous.
--  2. Catalogue des étiquettes par sport.
--  3. Détails d'une séance ou d'un créneau : étiquettes, étiquettes personnelles, D+ et D−.
--     Une table à part : préciser une étiquette ne change ni la séance, ni son contrat, ni
--     aucune mesure de l'étude.
--  4. Lecture et écriture, reprise par la Semaine-Type, dénivelé du Bilan, export RGPD.

-- ---------------------------------------------------------------------------
-- 1. Trail
-- ---------------------------------------------------------------------------
insert into public.activity_types(canonical_key, label, supports_duration, supports_distance, is_system)
values ('trail_running', 'Trail', true, true, true);

-- ---------------------------------------------------------------------------
-- 2. Catalogue (recopié dans packages/domain/src/session-labels.ts, égalité testée)
-- ---------------------------------------------------------------------------
create table private.session_label_catalog (
  activity_key text not null,
  label_key text not null,
  primary key (activity_key, label_key)
);
alter table private.session_label_catalog enable row level security;
revoke all on private.session_label_catalog from public, anon, authenticated;
insert into private.session_label_catalog(activity_key, label_key) values
  ('running','easy'),('running','intervals'),('running','long'),('running','recovery'),('running','social'),
  ('trail_running','easy'),('trail_running','hills'),('trail_running','long'),('trail_running','run_hike'),('trail_running','recovery'),
  ('cycling','flat'),('cycling','climb'),('cycling','long'),('cycling','recovery'),('cycling','home_trainer'),
  ('swimming','endurance'),('swimming','intervals'),('swimming','technique'),('swimming','recovery'),
  ('walking_hiking','active_walk'),('walking_hiking','hike'),('walking_hiking','stroll'),
  ('strength','full_body'),('strength','upper_body'),('strength','lower_body'),('strength','core'),('strength','bodyweight'),('strength','mobility'),
  ('other','cardio'),('other','technique'),('other','match'),('other','mobility');

-- Étiquettes d'un sport ; tout sport sans liste à lui reçoit celle de « Autre ».
create function private.label_group(p_activity uuid)
returns text
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select coalesce(
    (select a.canonical_key from public.activity_types a
     where a.id = p_activity and a.is_system and exists (
       select 1 from private.session_label_catalog c where c.activity_key = a.canonical_key)),
    'other');
$$;
revoke all on function private.label_group(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Détails
-- ---------------------------------------------------------------------------
create table public.session_details (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  label_keys text[] not null default '{}' check (cardinality(label_keys) <= 6),
  custom_tag_ids uuid[] not null default '{}' check (cardinality(custom_tag_ids) <= 6),
  elevation_gain_meters integer check (elevation_gain_meters between 0 and 20000),
  elevation_loss_meters integer check (elevation_loss_meters between 0 and 20000),
  -- Vrai tant que la ligne vient d'un créneau et que la personne ne l'a pas modifiée.
  from_routine boolean not null default false,
  updated_at timestamptz not null default now()
);
create index session_details_user on public.session_details(user_id);
alter table public.session_details enable row level security;
revoke all on public.session_details from public, anon, authenticated;

create table public.routine_slot_details (
  slot_id uuid primary key references public.routine_slots(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  label_keys text[] not null default '{}' check (cardinality(label_keys) <= 6),
  custom_tag_ids uuid[] not null default '{}' check (cardinality(custom_tag_ids) <= 6),
  elevation_gain_meters integer check (elevation_gain_meters between 0 and 20000),
  elevation_loss_meters integer check (elevation_loss_meters between 0 and 20000),
  updated_at timestamptz not null default now()
);
create index routine_slot_details_user on public.routine_slot_details(user_id);
alter table public.routine_slot_details enable row level security;
revoke all on public.routine_slot_details from public, anon, authenticated;

-- Une étiquette personnelle supprimée quitte les séances qui la portaient.
create function private.forget_custom_tag()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  update public.session_details d set custom_tag_ids = array_remove(d.custom_tag_ids, old.id)
  where d.user_id = old.user_id and old.id = any(d.custom_tag_ids);
  update public.routine_slot_details d set custom_tag_ids = array_remove(d.custom_tag_ids, old.id)
  where d.user_id = old.user_id and old.id = any(d.custom_tag_ids);
  return old;
end;
$$;
revoke all on function private.forget_custom_tag() from public, anon, authenticated;
create trigger forget_custom_tag
after delete on public.user_custom_tags
for each row execute function private.forget_custom_tag();

-- Une séance née d'un créneau reprend ses détails.
create function private.copy_slot_details()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  insert into public.session_details(
    session_id, user_id, label_keys, custom_tag_ids,
    elevation_gain_meters, elevation_loss_meters, from_routine)
  select new.session_id, d.user_id, d.label_keys, d.custom_tag_ids,
    d.elevation_gain_meters, d.elevation_loss_meters, true
  from public.routine_slot_details d where d.slot_id = new.slot_id
  on conflict (session_id) do nothing;
  return new;
end;
$$;
revoke all on function private.copy_slot_details() from public, anon, authenticated;
create trigger copy_slot_details
after update of session_id on private.routine_slot_weeks
for each row when (new.session_id is not null and old.session_id is null)
execute function private.copy_slot_details();

-- Contrôle commun : étiquettes du bon sport, étiquettes personnelles à soi.
create function private.check_session_details(
  p_user uuid, p_activity uuid, p_label_keys text[], p_custom_tag_ids uuid[]
)
returns void
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if exists (
    select 1 from unnest(p_label_keys) k
    where not exists (
      select 1 from private.session_label_catalog c
      where c.activity_key = private.label_group(p_activity) and c.label_key = k)
  ) then
    raise exception 'label_not_available' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(p_custom_tag_ids) t
    where not exists (select 1 from public.user_custom_tags u where u.id = t and u.user_id = p_user)
  ) then
    raise exception 'custom_tag_not_found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function private.check_session_details(uuid,uuid,text[],uuid[])
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Lecture et écriture
-- ---------------------------------------------------------------------------
create function public.get_session_details(p_session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_activity uuid;
  v_row public.session_details;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select coalesce(s.actual_activity_type_id, s.activity_type_id) into v_activity
  from public.sessions s where s.id = p_session_id and s.user_id = v_uid;
  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;
  select * into v_row from public.session_details d where d.session_id = p_session_id;
  return jsonb_build_object(
    'session_id', p_session_id,
    'label_group', private.label_group(v_activity),
    'label_keys', to_jsonb(coalesce(v_row.label_keys, '{}')),
    'custom_tag_ids', to_jsonb(coalesce(v_row.custom_tag_ids, '{}')),
    'elevation_gain_meters', v_row.elevation_gain_meters,
    'elevation_loss_meters', v_row.elevation_loss_meters
  );
end;
$$;
revoke all on function public.get_session_details(uuid) from public, anon, authenticated;
grant execute on function public.get_session_details(uuid) to authenticated;

-- Remplace les détails : renvoyer la même demande donne le même résultat.
create function public.set_session_details(
  p_session_id uuid,
  p_label_keys text[] default '{}',
  p_custom_tag_ids uuid[] default '{}',
  p_elevation_gain_meters integer default null,
  p_elevation_loss_meters integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_activity uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select coalesce(s.actual_activity_type_id, s.activity_type_id) into v_activity
  from public.sessions s where s.id = p_session_id and s.user_id = v_uid for update;
  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;
  perform private.check_session_details(v_uid, v_activity,
    coalesce(p_label_keys, '{}'), coalesce(p_custom_tag_ids, '{}'));
  insert into public.session_details as d(
    session_id, user_id, label_keys, custom_tag_ids, elevation_gain_meters, elevation_loss_meters
  ) values (
    p_session_id, v_uid, coalesce(p_label_keys, '{}'), coalesce(p_custom_tag_ids, '{}'),
    p_elevation_gain_meters, p_elevation_loss_meters
  ) on conflict (session_id) do update set
    label_keys = excluded.label_keys, custom_tag_ids = excluded.custom_tag_ids,
    elevation_gain_meters = excluded.elevation_gain_meters,
    elevation_loss_meters = excluded.elevation_loss_meters,
    from_routine = false, updated_at = now();
  return public.get_session_details(p_session_id);
end;
$$;
revoke all on function public.set_session_details(uuid,text[],uuid[],integer,integer)
  from public, anon, authenticated;
grant execute on function public.set_session_details(uuid,text[],uuid[],integer,integer)
  to authenticated;

create function public.get_my_routine_details()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'slot_id', d.slot_id, 'label_keys', to_jsonb(d.label_keys),
      'custom_tag_ids', to_jsonb(d.custom_tag_ids),
      'elevation_gain_meters', d.elevation_gain_meters,
      'elevation_loss_meters', d.elevation_loss_meters) order by d.slot_id)
    from public.routine_slot_details d where d.user_id = auth.uid()
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.get_my_routine_details() from public, anon, authenticated;
grant execute on function public.get_my_routine_details() to authenticated;

create function public.set_my_routine_slot_details(
  p_slot_id uuid,
  p_label_keys text[] default '{}',
  p_custom_tag_ids uuid[] default '{}',
  p_elevation_gain_meters integer default null,
  p_elevation_loss_meters integer default null
)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_labels text[] := coalesce(p_label_keys, '{}');
  v_tags uuid[] := coalesce(p_custom_tag_ids, '{}');
  v_activity uuid;
  v_old public.routine_slot_details;
  v_fields text[];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select r.activity_type_id into v_activity
  from public.routine_slots r where r.id = p_slot_id and r.user_id = v_uid for update;
  if not found then
    raise exception 'slot_not_found' using errcode = 'P0002';
  end if;
  perform private.check_session_details(v_uid, v_activity, v_labels, v_tags);
  select * into v_old from public.routine_slot_details d where d.slot_id = p_slot_id;

  insert into public.routine_slot_details as d(
    slot_id, user_id, label_keys, custom_tag_ids, elevation_gain_meters, elevation_loss_meters
  ) values (
    p_slot_id, v_uid, v_labels, v_tags, p_elevation_gain_meters, p_elevation_loss_meters
  ) on conflict (slot_id) do update set
    label_keys = excluded.label_keys, custom_tag_ids = excluded.custom_tag_ids,
    elevation_gain_meters = excluded.elevation_gain_meters,
    elevation_loss_meters = excluded.elevation_loss_meters, updated_at = now();

  -- Changer un type de séance déjà choisi est une modification de la routine (Annexe E.2 du
  -- Livrable 2). Préciser pour la première fois n'en est pas une.
  v_fields := array_remove(array[
    case when cardinality(v_old.label_keys) > 0
      and not (v_old.label_keys <@ v_labels and v_labels <@ v_old.label_keys) then 'activity' end,
    case when coalesce(v_old.elevation_gain_meters, v_old.elevation_loss_meters) is not null
      and (v_old.elevation_gain_meters, v_old.elevation_loss_meters)
        is distinct from (p_elevation_gain_meters, p_elevation_loss_meters) then 'measures' end
  ], null);
  if cardinality(v_fields) > 0 then
    perform private.log_routine_event(v_uid, p_slot_id, 'updated', v_fields);
  end if;

  -- Semaines pas encore commencées, séances que la personne n'a pas précisées elle-même.
  insert into public.session_details as d(
    session_id, user_id, label_keys, custom_tag_ids,
    elevation_gain_meters, elevation_loss_meters, from_routine)
  select s.id, v_uid, v_labels, v_tags, p_elevation_gain_meters, p_elevation_loss_meters, true
  from private.routine_slot_weeks l
  join public.sessions s on s.id = l.session_id
  where l.slot_id = p_slot_id and l.week_start >= private.routine_first_week(v_uid)
    and s.result_status is null and s.activity_type_id = v_activity
  on conflict (session_id) do update set
    label_keys = excluded.label_keys, custom_tag_ids = excluded.custom_tag_ids,
    elevation_gain_meters = excluded.elevation_gain_meters,
    elevation_loss_meters = excluded.elevation_loss_meters, updated_at = now()
  where d.from_routine;
end;
$$;
revoke all on function public.set_my_routine_slot_details(uuid,text[],uuid[],integer,integer)
  from public, anon, authenticated;
grant execute on function public.set_my_routine_slot_details(uuid,text[],uuid[],integer,integer)
  to authenticated;

-- Changer de sport rend les anciennes étiquettes fausses : elles partent, le reste demeure.
create function private.drop_foreign_labels()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_group text;
begin
  if tg_table_name = 'sessions' then
    v_group := private.label_group(coalesce(
      (to_jsonb(new)->>'actual_activity_type_id')::uuid, new.activity_type_id));
    update public.session_details d
    set label_keys = array(select k from unnest(d.label_keys) k where exists (
      select 1 from private.session_label_catalog c where c.activity_key = v_group and c.label_key = k))
    where d.session_id = new.id and cardinality(d.label_keys) > 0;
  else
    v_group := private.label_group(new.activity_type_id);
    update public.routine_slot_details d
    set label_keys = array(select k from unnest(d.label_keys) k where exists (
      select 1 from private.session_label_catalog c where c.activity_key = v_group and c.label_key = k))
    where d.slot_id = new.id and cardinality(d.label_keys) > 0;
  end if;
  return new;
end;
$$;
revoke all on function private.drop_foreign_labels() from public, anon, authenticated;
create trigger drop_foreign_labels
after update of activity_type_id, actual_activity_type_id on public.sessions
for each row when (
  coalesce(old.actual_activity_type_id, old.activity_type_id)
    is distinct from coalesce(new.actual_activity_type_id, new.activity_type_id))
execute function private.drop_foreign_labels();
create trigger drop_foreign_labels
after update of activity_type_id on public.routine_slots
for each row when (old.activity_type_id is distinct from new.activity_type_id)
execute function private.drop_foreign_labels();

-- Dénivelé des quatre dernières semaines, par sport. Pour une séance adaptée, le dénivelé
-- prévu ne vaut pas réalisé : il compte s'il a été saisi par la personne le jour même ou après.
create function public.get_my_bilan_elevation()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_from date;
  v_tz text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  v_tz := coalesce((select p.timezone from public.profiles p where p.user_id = v_uid), 'Europe/Paris');
  v_from := date_trunc('week', private.user_today(v_uid))::date - 21;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'activity_label', e.label, 'gain_meters', e.gain, 'loss_meters', e.loss,
      'adapted_gain_meters', e.adapted_gain) order by e.label)
    from (
      select a.label,
        coalesce(sum(d.elevation_gain_meters), 0) as gain,
        coalesce(sum(d.elevation_loss_meters), 0) as loss,
        coalesce(sum(d.elevation_gain_meters)
          filter (where s.result_status = 'completed_adapted'), 0) as adapted_gain
      from public.session_details d
      join public.sessions s on s.id = d.session_id
      join public.activity_types a on a.id = coalesce(s.actual_activity_type_id, s.activity_type_id)
      where d.user_id = v_uid
        and (s.result_status in ('completed_as_planned','completed_plus','completed_spontaneous')
          or (s.result_status = 'completed_adapted' and (
            d.updated_at > s.result_recorded_at
            -- Noté par la personne le jour même, juste avant d'enregistrer sa réponse.
            or (not d.from_routine and (d.updated_at at time zone v_tz)::date
              >= coalesce(s.planned_date, s.planned_week_start)))))
        and coalesce(
          private.session_week_start(s.origin, s.planned_date, s.planned_week_start),
          (s.actual_started_at at time zone v_tz)::date) >= v_from
      group by a.id, a.label
      having coalesce(sum(d.elevation_gain_meters), sum(d.elevation_loss_meters)) is not null
    ) e
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.get_my_bilan_elevation() from public, anon, authenticated;
grant execute on function public.get_my_bilan_elevation() to authenticated;

-- Export : même méthode que 0143, la fonction est complétée en place.
do $patch$
declare
  v_old text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  v_anchor text := $a$    'weekly_contracts',coalesce(($a$;
  v_new text;
begin
  v_new := replace(v_old, v_anchor, $b$    'session_details',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.updated_at,x.session_id)
      from public.session_details x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'routine_slot_details',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.updated_at,x.slot_id)
      from public.routine_slot_details x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

$b$ || v_anchor);
  if v_new = v_old then
    raise exception 'export_my_data : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

commit;
