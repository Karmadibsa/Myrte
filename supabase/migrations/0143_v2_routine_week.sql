begin;

-- Semaine-Type (CDC V2 §4.1, §4.2, §8.1).
--  1. Repère de la journée sur une séance (« après le travail ») quand il n'y a pas d'heure.
--  2. Créneaux de la Semaine-Type : à jour fixe ou « selon la semaine », avec Plan B préparé.
--  3. Journal daté des modifications (Annexe E.2 du Livrable 2), sans aucun texte.
--  4. Fabrication des séances : toujours AVANT le lundi, pour que le contrat initial
--     (0110) compte ces séances. Une semaine commencée n'est jamais modifiée.
--  5. Séance unique préparée avec un Plan B ou un repère, et lecture du contrat de la semaine.
--  6. Accueil, export RGPD et planification quotidienne.

-- ---------------------------------------------------------------------------
-- 1. Repère de la journée
-- ---------------------------------------------------------------------------
create domain public.day_moment as text
  check (value in ('morning','midday','after_work','evening','free'));

alter table public.sessions add column planned_moment public.day_moment;

-- Une heure précise remplace le repère : jamais les deux.
create function private.sessions_clear_moment()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if new.planning_precision is distinct from 'date' then
    new.planned_moment := null;
  end if;
  return new;
end;
$$;
revoke all on function private.sessions_clear_moment() from public, anon, authenticated;
create trigger sessions_clear_moment
before insert or update on public.sessions
for each row execute function private.sessions_clear_moment();

-- ---------------------------------------------------------------------------
-- 2. Créneaux
-- ---------------------------------------------------------------------------
create table public.routine_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type_id uuid not null references public.activity_types(id),
  -- NULL : séance flottante, à placer dans la semaine.
  weekday smallint check (weekday between 1 and 7),
  moment public.day_moment,
  fixed_time time,
  planned_duration_minutes integer check (planned_duration_minutes between 1 and 10080),
  planned_distance_meters integer check (planned_distance_meters between 1 and 10000000),
  company public.session_company,
  plan_b_description text check (char_length(plan_b_description) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routine_slots_when check (
    not (moment is not null and fixed_time is not null)
    and (weekday is not null or (moment is null and fixed_time is null))
  )
);
create index routine_slots_user on public.routine_slots(user_id);
create index routine_slots_activity on public.routine_slots(activity_type_id);
alter table public.routine_slots enable row level security;
revoke all on public.routine_slots from public, anon, authenticated;

-- Une ligne par créneau et par semaine déjà fabriquée : une séance retirée par la personne
-- n'est donc jamais recréée. session_updated_at permet de reconnaître une séance non touchée.
create table private.routine_slot_weeks (
  slot_id uuid not null references public.routine_slots(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  session_id uuid references public.sessions(id) on delete set null,
  session_updated_at timestamptz,
  primary key (slot_id, week_start)
);
create index routine_slot_weeks_session on private.routine_slot_weeks(session_id);
alter table private.routine_slot_weeks enable row level security;
revoke all on private.routine_slot_weeks from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Journal des modifications
-- ---------------------------------------------------------------------------
create table public.routine_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  -- Sans clé étrangère : la trace d'un créneau retiré doit rester lisible.
  slot_id uuid not null,
  change_type text not null check (change_type in ('added','updated','removed')),
  -- Ce qui a changé, jamais la valeur.
  changed_fields text[] not null default '{}' check (
    changed_fields <@ array['activity','timing','measures','company','plan_b']::text[]
  ),
  -- Vrai pendant le jour de la première création : ce n'est pas encore un ajustement.
  is_initial boolean not null,
  changed_at timestamptz not null default now()
);
create index routine_events_user on public.routine_events(user_id, changed_at);
alter table public.routine_events enable row level security;
revoke all on public.routine_events from public, anon, authenticated;

create function private.log_routine_event(
  p_user uuid, p_slot uuid, p_type text, p_fields text[]
)
returns void
language sql
security definer
set search_path = public, private, pg_catalog
as $$
  insert into public.routine_events(user_id, slot_id, change_type, changed_fields, is_initial)
  select p_user, p_slot, p_type, p_fields,
    coalesce((select min(e.changed_at) from public.routine_events e where e.user_id = p_user), now())
      at time zone z.tz >= private.user_today(p_user)
  from (select coalesce(
    (select p.timezone from public.profiles p where p.user_id = p_user), 'Europe/Paris'
  ) as tz) z;
$$;
revoke all on function private.log_routine_event(uuid,uuid,text,text[])
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Fabrication des séances
-- ---------------------------------------------------------------------------
-- Première semaine que la Semaine-Type peut remplir : la suivante, ou celle en cours
-- pendant la semaine d'inscription (prorata, même exception que le contrat de 0110).
create function private.routine_first_week(p_user uuid)
returns date
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select case
    when (select date_trunc('week', p.created_at at time zone p.timezone)::date
          from public.profiles p where p.user_id = p_user) = w.week then w.week
    else w.week + 7
  end
  from (select date_trunc('week', private.user_today(p_user))::date as week) w;
$$;
revoke all on function private.routine_first_week(uuid) from public, anon, authenticated;

create function private.materialize_routine(p_user uuid)
returns integer
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_today date := private.user_today(p_user);
  v_current date := date_trunc('week', v_today)::date;
  v_tz text := coalesce(
    (select p.timezone from public.profiles p where p.user_id = p_user), 'Europe/Paris');
  v_week date;
  v_slot public.routine_slots;
  v_date date;
  v_precision public.planning_precision;
  v_session public.sessions;
  v_count integer := 0;
begin
  for v_week in
    select g::date from generate_series(
      private.routine_first_week(p_user), v_current + 14, interval '7 days') g
  loop
    for v_slot in
      select r.* from public.routine_slots r
      join public.activity_types a on a.id = r.activity_type_id and a.hidden_at is null
      where r.user_id = p_user
      order by r.created_at, r.id
    loop
      v_date := v_week + (v_slot.weekday - 1);
      if v_date < v_today then continue; end if;

      insert into private.routine_slot_weeks(slot_id, week_start)
      values (v_slot.id, v_week)
      on conflict do nothing;
      if not found then continue; end if;

      v_precision := case
        when v_slot.weekday is null then 'week'
        when v_slot.fixed_time is not null then 'datetime'
        else 'date' end;
      insert into public.sessions(
        user_id, activity_type_id, origin, planning_precision, planned_date, planned_time,
        planned_week_start, planned_moment, planned_duration_minutes, planned_distance_meters,
        company, plan_b_description, current_planning_state
      ) values (
        p_user, v_slot.activity_type_id, 'planned', v_precision, v_date, v_slot.fixed_time,
        case when v_precision = 'week' then v_week end, v_slot.moment,
        v_slot.planned_duration_minutes, v_slot.planned_distance_meters,
        v_slot.company, v_slot.plan_b_description,
        case when v_precision = 'week' then 'to_place'::public.planning_state
             else 'scheduled'::public.planning_state end
      ) returning * into v_session;

      insert into public.session_planning_events(
        session_id, user_id, event_type, new_precision, new_date, new_time, new_week_start
      ) values (
        v_session.id, p_user, 'created', v_precision,
        v_session.planned_date, v_session.planned_time, v_session.planned_week_start
      );
      if v_precision = 'datetime' then
        insert into private.notification_jobs(user_id, category, session_id, due_at, idempotency_key)
        values (
          p_user, 'session_reminder', v_session.id,
          (v_date + v_slot.fixed_time) at time zone v_tz - interval '30 minutes',
          'session-reminder:' || v_session.id::text
        );
      end if;
      update private.routine_slot_weeks l
      set session_id = v_session.id, session_updated_at = v_session.updated_at
      where l.slot_id = v_slot.id and l.week_start = v_week;
      v_count := v_count + 1;
    end loop;
  end loop;

  -- Une semaine pas encore commencée mise en pause d'avance a déjà un contrat : son
  -- nombre initial suit la Semaine-Type jusqu'au lundi.
  update public.weekly_contracts c
  set initial_count = private.planned_count_in_week(p_user, c.week_start)
  where c.user_id = p_user and c.week_start > v_current;
  return v_count;
end;
$$;
revoke all on function private.materialize_routine(uuid) from public, anon, authenticated;

-- Retire les séances à venir d'un créneau que la personne n'a pas touchées. Une séance
-- déplacée, notée, complétée ou supprimée garde sa ligne : elle ne sera pas refaite.
create function private.release_routine_slot(p_user uuid, p_slot uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_from date := private.routine_first_week(p_user);
  v_ids uuid[];
begin
  select coalesce(array_agg(s.id), '{}') into v_ids
  from private.routine_slot_weeks l
  join public.sessions s on s.id = l.session_id
  where l.slot_id = p_slot and l.week_start >= v_from
    and s.user_id = p_user and s.result_status is null
    and s.updated_at = l.session_updated_at;
  delete from private.routine_slot_weeks l where l.slot_id = p_slot and l.session_id = any(v_ids);
  delete from public.sessions s where s.id = any(v_ids);
  -- Semaine d'inscription : préparer sa Semaine-Type ne doit pas figer le contrat.
  delete from public.weekly_contracts c
  where c.user_id = p_user and c.week_start = v_from and c.frozen_at = now()
    and not c.revised_manual;
end;
$$;
revoke all on function private.release_routine_slot(uuid,uuid) from public, anon, authenticated;

create function private.routine_slot_json(p_slot public.routine_slots)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'id', p_slot.id,
    'activity_type_id', p_slot.activity_type_id,
    'activity_label', (select a.label from public.activity_types a where a.id = p_slot.activity_type_id),
    'weekday', p_slot.weekday,
    'moment', p_slot.moment,
    'fixed_time', to_char(p_slot.fixed_time, 'HH24:MI'),
    'planned_duration_minutes', p_slot.planned_duration_minutes,
    'planned_distance_meters', p_slot.planned_distance_meters,
    'company', p_slot.company,
    'plan_b_description', p_slot.plan_b_description
  );
$$;
revoke all on function private.routine_slot_json(public.routine_slots)
  from public, anon, authenticated;

create function public.get_my_routine()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'starts_on', private.routine_first_week(v_uid),
    'slots', coalesce((
      select jsonb_agg(private.routine_slot_json(r)
        order by r.weekday nulls last, r.fixed_time nulls last, r.created_at, r.id)
      from public.routine_slots r where r.user_id = v_uid
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.get_my_routine() from public, anon, authenticated;
grant execute on function public.get_my_routine() to authenticated;

-- p_id est choisi par l'appareil : renvoyer la même demande ne crée pas deux créneaux.
create function public.save_my_routine_slot(
  p_id uuid,
  p_activity_type_id uuid,
  p_weekday smallint default null,
  p_moment text default null,
  p_fixed_time time default null,
  p_planned_duration_minutes integer default null,
  p_planned_distance_meters integer default null,
  p_company public.session_company default null,
  p_plan_b_description text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_old public.routine_slots;
  v_new public.routine_slots;
  v_plan_b text := nullif(trim(p_plan_b_description), '');
  v_fields text[];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_id is null then
    raise exception 'slot_id_required' using errcode = '22023';
  end if;
  if char_length(v_plan_b) > 200 then
    raise exception 'plan_b_description_too_long' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.activity_types a
    where a.id = p_activity_type_id and a.hidden_at is null
      and (a.is_system or a.owner_user_id = v_uid)
  ) then
    raise exception 'activity_type_not_available' using errcode = '23503';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('routine:' || v_uid::text, 0));

  select * into v_old from public.routine_slots r where r.id = p_id for update;
  if found and v_old.user_id <> v_uid then
    raise exception 'slot_not_found' using errcode = 'P0002';
  end if;

  if v_old.id is null then
    if (select count(*) from public.routine_slots r where r.user_id = v_uid) >= 14 then
      raise exception 'routine_slot_limit_reached' using errcode = '23514';
    end if;
    insert into public.routine_slots(
      id, user_id, activity_type_id, weekday, moment, fixed_time,
      planned_duration_minutes, planned_distance_meters, company, plan_b_description
    ) values (
      p_id, v_uid, p_activity_type_id, p_weekday, p_moment, p_fixed_time,
      p_planned_duration_minutes, p_planned_distance_meters, p_company, v_plan_b
    ) returning * into v_new;
    perform private.log_routine_event(v_uid, p_id, 'added', '{}');
  else
    v_fields := array_remove(array[
      case when v_old.activity_type_id <> p_activity_type_id then 'activity' end,
      case when (v_old.weekday, v_old.moment::text, v_old.fixed_time)
        is distinct from (p_weekday, p_moment, p_fixed_time) then 'timing' end,
      case when (v_old.planned_duration_minutes, v_old.planned_distance_meters)
        is distinct from (p_planned_duration_minutes, p_planned_distance_meters) then 'measures' end,
      case when v_old.company is distinct from p_company then 'company' end,
      case when v_old.plan_b_description is distinct from v_plan_b then 'plan_b' end
    ], null);
    if cardinality(v_fields) = 0 then
      return private.routine_slot_json(v_old);
    end if;
    update public.routine_slots r set
      activity_type_id = p_activity_type_id, weekday = p_weekday, moment = p_moment,
      fixed_time = p_fixed_time, planned_duration_minutes = p_planned_duration_minutes,
      planned_distance_meters = p_planned_distance_meters, company = p_company,
      plan_b_description = v_plan_b, updated_at = now()
    where r.id = p_id
    returning * into v_new;
    perform private.log_routine_event(v_uid, p_id, 'updated', v_fields);
    perform private.release_routine_slot(v_uid, p_id);
  end if;
  perform private.materialize_routine(v_uid);
  return private.routine_slot_json(v_new);
end;
$$;
revoke all on function public.save_my_routine_slot(
  uuid,uuid,smallint,text,time,integer,integer,public.session_company,text
) from public, anon, authenticated;
grant execute on function public.save_my_routine_slot(
  uuid,uuid,smallint,text,time,integer,integer,public.session_company,text
) to authenticated;

create function public.delete_my_routine_slot(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('routine:' || v_uid::text, 0));
  if not exists (select 1 from public.routine_slots r where r.id = p_id and r.user_id = v_uid) then
    raise exception 'slot_not_found' using errcode = 'P0002';
  end if;
  perform private.release_routine_slot(v_uid, p_id);
  delete from public.routine_slots r where r.id = p_id;
  perform private.log_routine_event(v_uid, p_id, 'removed', '{}');
  perform private.materialize_routine(v_uid);
end;
$$;
revoke all on function public.delete_my_routine_slot(uuid) from public, anon, authenticated;
grant execute on function public.delete_my_routine_slot(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Séance unique préparée, contrat de la semaine
-- ---------------------------------------------------------------------------
-- Mêmes garanties que create_planned_session (0010), dont l'envoi répété sans doublon.
create function public.create_prepared_session(
  p_activity_type_id uuid,
  p_planning_precision public.planning_precision,
  p_planned_date date default null,
  p_planned_time time default null,
  p_planned_week_start date default null,
  p_planned_duration_minutes integer default null,
  p_planned_distance_meters integer default null,
  p_intention_note text default null,
  p_client_request_id uuid default null,
  p_planned_moment text default null,
  p_plan_b_description text default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_plan_b text := nullif(trim(p_plan_b_description), '');
  v_row public.sessions;
begin
  if char_length(v_plan_b) > 200 then
    raise exception 'plan_b_description_too_long' using errcode = '22023';
  end if;
  v_row := public.create_planned_session(
    p_activity_type_id, p_planning_precision, p_planned_date, p_planned_time,
    p_planned_week_start, p_planned_duration_minutes, p_planned_distance_meters,
    p_intention_note, p_client_request_id);
  -- created_at = now() : créée par cet appel. Un envoi répété n'écrase pas ce que la
  -- personne aurait changé depuis.
  if v_row.created_at = now() then
    update public.sessions s
    set planned_moment = p_planned_moment, plan_b_description = v_plan_b
    where s.id = v_row.id and s.user_id = auth.uid()
    returning * into v_row;
    -- Semaine d'inscription : une création ne fige pas le contrat (0110).
    delete from public.weekly_contracts c
    where c.user_id = v_row.user_id and c.frozen_at = now() and not c.revised_manual
      and c.week_start = private.routine_first_week(v_row.user_id);
  end if;
  return v_row;
end;
$$;
revoke all on function public.create_prepared_session(
  uuid,public.planning_precision,date,time,date,integer,integer,text,uuid,text,text
) from public, anon, authenticated;
grant execute on function public.create_prepared_session(
  uuid,public.planning_precision,date,time,date,integer,integer,text,uuid,text,text
) to authenticated;

create function public.update_prepared_session(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_activity_type_id uuid,
  p_planning_precision public.planning_precision,
  p_planned_date date default null,
  p_planned_time time default null,
  p_planned_week_start date default null,
  p_planned_duration_minutes integer default null,
  p_planned_distance_meters integer default null,
  p_intention_note text default null,
  p_primary_reason_id smallint default null,
  p_secondary_reason_ids smallint[] default '{}',
  p_reason_free_text text default null,
  p_planned_moment text default null,
  p_plan_b_description text default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_plan_b text := nullif(trim(p_plan_b_description), '');
  v_row public.sessions;
begin
  if char_length(v_plan_b) > 200 then
    raise exception 'plan_b_description_too_long' using errcode = '22023';
  end if;
  v_row := public.update_planned_session(
    p_session_id, p_expected_updated_at, p_activity_type_id, p_planning_precision,
    p_planned_date, p_planned_time, p_planned_week_start, p_planned_duration_minutes,
    p_planned_distance_meters, p_intention_note, p_primary_reason_id,
    p_secondary_reason_ids, p_reason_free_text);
  update public.sessions s
  set planned_moment = p_planned_moment, plan_b_description = v_plan_b
  where s.id = v_row.id and s.user_id = auth.uid()
  returning * into v_row;
  return v_row;
end;
$$;
revoke all on function public.update_prepared_session(
  uuid,timestamptz,uuid,public.planning_precision,date,time,date,integer,integer,text,
  smallint,smallint[],text,text,text
) from public, anon, authenticated;
grant execute on function public.update_prepared_session(
  uuid,timestamptz,uuid,public.planning_precision,date,time,date,integer,integer,text,
  smallint,smallint[],text,text,text
) to authenticated;

-- Ce que l'écran « Adapter ma semaine » a besoin de savoir. Ouvrir sa semaine remplit aussi
-- les suivantes, si la tâche quotidienne s'était arrêtée faute d'activité.
create function public.get_my_week_contract(p_week_start date)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_contract public.weekly_contracts;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start_must_be_monday' using errcode = '22023';
  end if;
  perform private.materialize_routine(v_uid);
  select * into v_contract from public.weekly_contracts c
  where c.user_id = v_uid and c.week_start = p_week_start;
  return jsonb_build_object(
    'week_start', p_week_start,
    'locked', p_week_start < date_trunc('week', private.user_today(v_uid))::date,
    'planned_count', private.planned_count_in_week(v_uid, p_week_start),
    'paused', coalesce(v_contract.paused, false),
    'target_count', case when v_contract.revised_manual and not v_contract.paused
      then v_contract.revised_count end,
    'has_routine', exists(select 1 from public.routine_slots r where r.user_id = v_uid)
  );
end;
$$;
revoke all on function public.get_my_week_contract(date) from public, anon, authenticated;
grant execute on function public.get_my_week_contract(date) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Accueil, export et planification
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_home_summary()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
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
        'id',s.id,'activity_type_id',s.activity_type_id,'activity_label',a.label,
        'planned_date',s.planned_date,
        'planned_time',s.planned_time,'planned_week_start',s.planned_week_start,
        'planned_moment',s.planned_moment,
        'planning_precision',s.planning_precision,
        'plan_b_description',s.plan_b_description
      ) order by coalesce(s.planned_date,s.planned_week_start),s.planned_time nulls last),'[]'::jsonb)
      from public.sessions s
      join public.activity_types a on a.id=s.activity_type_id
      where s.user_id=v_user_id and s.origin='planned' and s.result_status is null
        and coalesce(s.planned_date,s.planned_week_start) between v_today and v_today+7
    ),
    'pending_results',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',s.id,'activity_type_id',s.activity_type_id,'activity_label',a.label,
        'planned_date',s.planned_date,'planned_time',s.planned_time
      ) order by s.planned_date,s.planned_time nulls last),'[]'::jsonb)
      from public.sessions s
      join public.activity_types a on a.id=s.activity_type_id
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
$function$
;
revoke all on function public.get_home_summary() from public, anon, authenticated;
grant execute on function public.get_home_summary() to authenticated;

-- L'export reçoit les créneaux et leur journal. On complète la fonction en place plutôt que
-- de recopier ses 500 lignes : ce que 0142 y a ajouté est conservé, quel que soit l'ordre.
do $patch$
declare
  v_old text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  v_anchor text := $a$    'weekly_contracts',coalesce(($a$;
  v_new text;
begin
  v_new := replace(v_old, v_anchor, $b$    'routine_slots',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at,x.id)
      from public.routine_slots x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'routine_events',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.changed_at,x.id)
      from public.routine_events x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

$b$ || v_anchor);
  if v_new = v_old then
    raise exception 'export_my_data : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

-- Chaque nuit, pour que les séances du lundi existent même si l'appli n'est pas ouverte.
-- S'arrête après quatre semaines sans aucune réponse : pas de séances ni de rappels sans fin.
create function private.materialize_all_routines()
returns integer
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_user uuid;
  v_count integer := 0;
begin
  for v_user in
    select distinct r.user_id from public.routine_slots r
    where exists (
      select 1 from public.routine_slots x
      where x.user_id = r.user_id and x.updated_at > now() - interval '28 days'
    ) or exists (
      select 1 from public.sessions s
      where s.user_id = r.user_id and s.result_recorded_at > now() - interval '28 days'
    )
  loop
    v_count := v_count + private.materialize_routine(v_user);
  end loop;
  return v_count;
end;
$$;
revoke all on function private.materialize_all_routines() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      perform cron.unschedule(jobid) from cron.job where jobname = 'myrte-routine-weeks';
      perform cron.schedule('myrte-routine-weeks', '11 2 * * *',
        'select private.materialize_all_routines()');
    exception when others then
      raise warning 'pg_cron : planification de la Semaine-Type impossible (%)', sqlerrm;
    end;
  else
    raise warning 'pg_cron indisponible : la Semaine-Type se remplit à l''ouverture de l''appli';
  end if;
end;
$$;

commit;
