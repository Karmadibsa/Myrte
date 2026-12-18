-- Lot B (CDC V2 §4.3, §7, §8.1) : états finaux V2, événement « Décalé »,
-- contrat hebdomadaire figé et indicateurs A_initial / A_actif / D_adapt / M_adapt / R.
-- Dépend de 0109 (valeurs d'enum). Aucune donnée existante n'est modifiée.
begin;

-- 1. Contraintes : les nouveaux états ne concernent que les séances planifiées ;
--    « Repos choisi » n'a, comme « Annulé », aucune valeur réalisée.
alter table public.sessions drop constraint sessions_result_origin;
alter table public.sessions add constraint sessions_result_origin check (
  result_status is null
  or (result_status in (
        'completed_as_planned','completed_plus','completed_adapted','rest_decision','cancelled'
      ) and origin = 'planned')
  or (result_status = 'completed_spontaneous' and origin = 'spontaneous')
);

alter table public.sessions drop constraint sessions_cancelled_has_no_actual;
alter table public.sessions add constraint sessions_cancelled_has_no_actual check (
  result_status not in ('cancelled','rest_decision')
  or (actual_started_at is null and actual_duration_minutes is null
      and actual_distance_meters is null and actual_activity_type_id is null)
);

-- 2. « Décalé » : événement intermédiaire horodaté, posé automatiquement quand le
--    créneau d'une séance sans résultat change (jour, heure, semaine ou précision).
alter table public.sessions add column rescheduled_at timestamptz;

create function private.sessions_stamp_rescheduled()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if old.origin = 'planned'
     and old.result_status is null
     and (old.planned_date is not null or old.planned_week_start is not null)
     and (
       old.planned_date is distinct from new.planned_date
       or old.planned_time is distinct from new.planned_time
       or old.planned_week_start is distinct from new.planned_week_start
       or old.planning_precision is distinct from new.planning_precision
     ) then
    new.rescheduled_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.sessions_stamp_rescheduled() from public, anon, authenticated;

create trigger sessions_stamp_rescheduled
before update on public.sessions
for each row execute function private.sessions_stamp_rescheduled();

-- 3. Contrat hebdomadaire : `initial_count` est figé (jamais modifié ensuite),
--    `revised_count` suit la semaine ou la décision de l'utilisateur (pause / allégée).
create table public.weekly_contracts (
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  initial_count smallint not null check (initial_count between 0 and 99),
  revised_count smallint not null check (revised_count between 0 and 99),
  revised_manual boolean not null default false,
  paused boolean not null default false,
  frozen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, week_start)
);
alter table public.weekly_contracts enable row level security;
create policy weekly_contracts_owner_select on public.weekly_contracts
  for select to authenticated using (user_id = auth.uid());
revoke all on public.weekly_contracts from public, anon, authenticated;
grant select on public.weekly_contracts to authenticated;

create function private.session_week_start(
  p_origin public.session_origin, p_date date, p_week date
)
returns date
language sql
immutable
as $$
  select case when p_origin <> 'planned' then null
              else coalesce(p_week, date_trunc('week', p_date)::date) end
$$;

create function private.planned_count_in_week(p_user uuid, p_week date)
returns smallint
language sql
stable
set search_path = public, pg_catalog
as $$
  select count(*)::smallint
  from public.sessions s
  where s.user_id = p_user
    and s.origin = 'planned'
    and private.session_week_start(s.origin, s.planned_date, s.planned_week_start) = p_week
$$;

create function private.user_today(p_user uuid)
returns date
language sql
stable
set search_path = public, pg_catalog
as $$
  select (now() at time zone coalesce(
    (select p.timezone from public.profiles p where p.user_id = p_user), 'Europe/Paris'
  ))::date
$$;

-- Fige le contrat initial d'une semaine déjà commencée (sans effet si déjà figé).
create function private.freeze_weekly_contract(p_user uuid, p_week date)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_count smallint;
begin
  if p_week is null or p_week > private.user_today(p_user) then
    return;
  end if;
  v_count := private.planned_count_in_week(p_user, p_week);
  insert into public.weekly_contracts(user_id, week_start, initial_count, revised_count)
  values (p_user, p_week, v_count, v_count)
  on conflict (user_id, week_start) do nothing;
end;
$$;
revoke all on function private.freeze_weekly_contract(uuid, date) from public, anon, authenticated;

-- Avant toute modification d'une séance planifiée d'une semaine commencée, on fige
-- l'état « du lundi ». Pendant la semaine d'inscription, les créations (génération
-- de la Semaine-Type) ne figent rien : le contrat est figé à la première
-- modification ou lecture suivante, ce qui donne le prorata attendu par le CDC.
create function private.sessions_freeze_contract()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_old date;
  v_new date;
  v_signup_week boolean;
begin
  if tg_op in ('UPDATE','DELETE') and old.origin = 'planned' then
    v_old := private.session_week_start(old.origin, old.planned_date, old.planned_week_start);
    perform private.freeze_weekly_contract(old.user_id, v_old);
  end if;
  if tg_op in ('INSERT','UPDATE') and new.origin = 'planned' then
    v_new := private.session_week_start(new.origin, new.planned_date, new.planned_week_start);
    if tg_op = 'INSERT' then
      select date_trunc('week', p.created_at at time zone p.timezone)::date = v_new
        into v_signup_week
      from public.profiles p where p.user_id = new.user_id;
      if coalesce(v_signup_week, false) then
        return new;
      end if;
    end if;
    perform private.freeze_weekly_contract(new.user_id, v_new);
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function private.sessions_freeze_contract() from public, anon, authenticated;

create trigger sessions_freeze_contract
before insert or update or delete on public.sessions
for each row execute function private.sessions_freeze_contract();

-- Après modification : le contrat révisé suit la semaine, sauf décision manuelle.
create function private.sessions_refresh_contract()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_weeks date[] := '{}';
  v_week date;
begin
  if tg_op in ('UPDATE','DELETE') and old.origin = 'planned' then
    v_weeks := v_weeks || private.session_week_start(old.origin, old.planned_date, old.planned_week_start);
  end if;
  if tg_op in ('INSERT','UPDATE') and new.origin = 'planned' then
    v_weeks := v_weeks || private.session_week_start(new.origin, new.planned_date, new.planned_week_start);
  end if;
  for v_week in select distinct w from unnest(v_weeks) w where w is not null loop
    update public.weekly_contracts c
       set revised_count = private.planned_count_in_week(c.user_id, c.week_start),
           updated_at = now()
     where c.user_id = coalesce(new.user_id, old.user_id)
       and c.week_start = v_week
       and not c.revised_manual;
  end loop;
  return null;
end;
$$;
revoke all on function private.sessions_refresh_contract() from public, anon, authenticated;

create trigger sessions_refresh_contract
after insert or update or delete on public.sessions
for each row execute function private.sessions_refresh_contract();

-- 4. Pause / semaine allégée : réduit le contrat actif sans annuler aucune séance.
create function public.set_my_week_pause(
  p_week_start date,
  p_paused boolean,
  p_target_count integer default null
)
returns public.weekly_contracts
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.weekly_contracts;
  v_current date;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start_must_be_monday' using errcode = '22023';
  end if;
  if p_paused is null then
    raise exception 'paused_required' using errcode = '22023';
  end if;
  if p_target_count is not null and p_target_count not between 0 and 99 then
    raise exception 'invalid_target_count' using errcode = '22023';
  end if;
  v_current := date_trunc('week', private.user_today(v_uid))::date;
  if p_week_start < v_current then
    raise exception 'past_week_locked' using errcode = '23514';
  end if;

  -- Une semaine future n'a pas encore de contrat figé : on le fige à son démarrage.
  insert into public.weekly_contracts(user_id, week_start, initial_count, revised_count)
  values (v_uid, p_week_start,
          private.planned_count_in_week(v_uid, p_week_start),
          private.planned_count_in_week(v_uid, p_week_start))
  on conflict (user_id, week_start) do nothing;

  update public.weekly_contracts c
     set paused = p_paused,
         revised_manual = (p_paused or p_target_count is not null),
         revised_count = case
           when p_paused then coalesce(p_target_count, 0)
           when p_target_count is not null then p_target_count
           else private.planned_count_in_week(v_uid, p_week_start)
         end,
         updated_at = now()
   where c.user_id = v_uid and c.week_start = p_week_start
  returning * into v_row;
  return v_row;
end;
$$;
revoke all on function public.set_my_week_pause(date, boolean, integer) from public, anon, authenticated;
grant execute on function public.set_my_week_pause(date, boolean, integer) to authenticated;

-- 5. Indicateurs de la semaine (CDC §7.1 / §7.2). Taux plafonnés à 1 (100 %),
--    NULL quand le dénominateur est 0 (semaine en pause ou sans contrat).
create function public.get_my_week_kpis(p_week_start date)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_tz text;
  v_contract public.weekly_contracts;
  v_end timestamptz;
  v_fait int; v_plus int; v_adapt int; v_rest int; v_cancel int; v_open int; v_bonus int;
  v_adapt_min int; v_adapt_m int;
  v_resched int; v_resched_done int;
  v_num int; v_den_actif int; v_den_initial int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start_must_be_monday' using errcode = '22023';
  end if;

  select coalesce(p.timezone, 'Europe/Paris') into v_tz from public.profiles p where p.user_id = v_uid;
  v_tz := coalesce(v_tz, 'Europe/Paris');
  v_end := ((p_week_start + 7)::timestamp) at time zone v_tz;

  perform private.freeze_weekly_contract(v_uid, p_week_start);
  select * into v_contract from public.weekly_contracts
   where user_id = v_uid and week_start = p_week_start;

  select
    count(*) filter (where s.result_status = 'completed_as_planned'),
    count(*) filter (where s.result_status = 'completed_plus'),
    count(*) filter (where s.result_status = 'completed_adapted'),
    count(*) filter (where s.result_status = 'rest_decision'),
    count(*) filter (where s.result_status = 'cancelled'),
    count(*) filter (where s.result_status is null),
    coalesce(sum(s.actual_duration_minutes) filter (where s.result_status = 'completed_adapted'), 0),
    coalesce(sum(s.actual_distance_meters) filter (where s.result_status = 'completed_adapted'), 0),
    count(*) filter (where s.rescheduled_at is not null),
    count(*) filter (
      where s.rescheduled_at is not null
        and s.result_status in ('completed_as_planned','completed_plus','completed_adapted')
        and s.result_recorded_at < v_end
    )
  into v_fait, v_plus, v_adapt, v_rest, v_cancel, v_open, v_adapt_min, v_adapt_m, v_resched, v_resched_done
  from public.sessions s
  where s.user_id = v_uid
    and s.origin = 'planned'
    and private.session_week_start(s.origin, s.planned_date, s.planned_week_start) = p_week_start;

  select count(*) into v_bonus
  from public.sessions s
  where s.user_id = v_uid and s.origin = 'spontaneous'
    and (s.actual_started_at at time zone v_tz)::date between p_week_start and p_week_start + 6;

  v_num := v_fait + v_plus + v_adapt;
  v_den_initial := coalesce(v_contract.initial_count, 0);
  v_den_actif := greatest(coalesce(v_contract.revised_count, 0) - v_rest, 0);

  return jsonb_build_object(
    'week_start', p_week_start,
    'paused', coalesce(v_contract.paused, false),
    'initial_contract', v_contract.initial_count,
    'revised_contract', v_contract.revised_count,
    'active_contract', case when v_contract.week_start is null then null else v_den_actif end,
    'completed_as_planned', v_fait,
    'completed_plus', v_plus,
    'completed_adapted', v_adapt,
    'rest_decision', v_rest,
    'cancelled', v_cancel,
    'unresolved', v_open,
    'bonus_sessions', v_bonus,
    'a_initial', case when v_den_initial > 0 then round(least(1, v_num::numeric / v_den_initial), 4) end,
    'a_actif', case when v_den_actif > 0 then round(least(1, v_num::numeric / v_den_actif), 4) end,
    'd_adapt', case when v_den_actif > 0 then round(least(1, v_adapt::numeric / v_den_actif), 4) end,
    'm_adapt_minutes', v_adapt_min,
    'm_adapt_meters', v_adapt_m,
    'rescheduled', v_resched,
    'rescheduled_then_done', v_resched_done,
    'r_replan', case when v_resched > 0 then round(v_resched_done::numeric / v_resched, 4) end
  );
end;
$$;
revoke all on function public.get_my_week_kpis(date) from public, anon, authenticated;
grant execute on function public.get_my_week_kpis(date) to authenticated;

-- 6. Enregistrement d'un résultat : mêmes garanties qu'avant (idempotence,
--    concurrence optimiste), avec « Fait + » et « Repos choisi ».
create or replace function public.record_session_result_idempotent(
  p_session_id uuid,
  p_expected_updated_at timestamptz,
  p_result_status public.session_result_status,
  p_actual_started_at timestamptz default null,
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null,
  p_actual_activity_type_id uuid default null,
  p_feeling_score smallint default null,
  p_primary_reason_id smallint default null,
  p_secondary_reason_ids smallint[] default '{}',
  p_reason_free_text text default null,
  p_changed_duration boolean default false,
  p_changed_distance boolean default false,
  p_changed_activity boolean default false,
  p_changed_timing boolean default false,
  p_changed_perceived_intensity boolean default false,
  p_changed_other boolean default false,
  p_adaptation_other_text text default null,
  p_client_request_id uuid default null
)
returns public.sessions
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.sessions;
  v_secondary smallint;
  v_has_adaptation boolean;
  v_has_reasons boolean;
  v_reason_text text := nullif(trim(p_reason_free_text),'');
  v_adaptation_text text := nullif(trim(p_adaptation_other_text),'');
  v_fingerprint text;
  v_planned_activity_type_id uuid;
  v_planned_duration integer;
  v_planned_distance integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_client_request_id is null then
    raise exception 'client_request_id_required' using errcode='23502';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_user_id::text||':'||p_client_request_id::text,4)
  );

  v_fingerprint:=md5(jsonb_build_object(
    'session_id',p_session_id,
    'expected_updated_at',p_expected_updated_at,
    'result_status',p_result_status,
    'actual_started_at',p_actual_started_at,
    'actual_duration_minutes',p_actual_duration_minutes,
    'actual_distance_meters',p_actual_distance_meters,
    'actual_activity_type_id',p_actual_activity_type_id,
    'feeling_score',p_feeling_score,
    'primary_reason_id',p_primary_reason_id,
    'secondary_reason_ids',coalesce(p_secondary_reason_ids,'{}'::smallint[]),
    'reason_free_text',v_reason_text,
    'changed_duration',p_changed_duration,
    'changed_distance',p_changed_distance,
    'changed_activity',p_changed_activity,
    'changed_timing',p_changed_timing,
    'changed_perceived_intensity',p_changed_perceived_intensity,
    'changed_other',p_changed_other,
    'adaptation_other_text',v_adaptation_text
  )::text);

  select * into v_session
  from public.sessions s
  where s.user_id=v_user_id
    and s.result_client_request_id=p_client_request_id;

  if found then
    if v_session.id<>p_session_id
       or v_session.result_request_fingerprint is distinct from v_fingerprint then
      raise exception 'client_request_id_reused_with_different_payload' using errcode='23514';
    end if;
    return v_session;
  end if;

  if p_result_status not in (
    'completed_as_planned','completed_plus','completed_adapted','rest_decision','cancelled'
  ) then
    raise exception 'invalid_planned_session_result' using errcode='23514';
  end if;

  if coalesce(array_length(p_secondary_reason_ids,1),0)>2 then
    raise exception 'too_many_secondary_reasons' using errcode='23514';
  end if;

  if coalesce(array_length(p_secondary_reason_ids,1),0) <>
     (
       select count(distinct x)
       from unnest(coalesce(p_secondary_reason_ids,'{}'::smallint[])) x
     ) then
    raise exception 'duplicate_secondary_reason' using errcode='23514';
  end if;

  if p_primary_reason_id is not null
     and p_primary_reason_id=any(coalesce(p_secondary_reason_ids,'{}'::smallint[])) then
    raise exception 'reason_cannot_be_primary_and_secondary' using errcode='23514';
  end if;

  if p_primary_reason_id is null and v_reason_text is not null then
    raise exception 'reason_free_text_requires_primary' using errcode='23514';
  end if;

  if p_primary_reason_id is not null and not exists(
    select 1
    from public.reason_catalog r
    where r.id=p_primary_reason_id and r.active
  ) then
    raise exception 'reason_not_available' using errcode='23503';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_secondary_reason_ids,'{}'::smallint[])) x
    where not exists(
      select 1 from public.reason_catalog r
      where r.id=x and r.active
    )
  ) then
    raise exception 'reason_not_available' using errcode='23503';
  end if;

  v_has_reasons :=
    p_primary_reason_id is not null
    or coalesce(array_length(p_secondary_reason_ids,1),0)>0
    or v_reason_text is not null;

  if p_result_status in ('completed_as_planned','completed_plus') and v_has_reasons then
    raise exception 'reasons_not_allowed_for_as_planned' using errcode='23514';
  end if;

  v_has_adaptation :=
    p_changed_duration
    or p_changed_distance
    or p_changed_activity
    or p_changed_timing
    or p_changed_perceived_intensity
    or p_changed_other
    or v_adaptation_text is not null;

  if p_result_status='completed_adapted' and not (
    p_changed_duration
    or p_changed_distance
    or p_changed_activity
    or p_changed_timing
    or p_changed_perceived_intensity
    or p_changed_other
  ) then
    raise exception 'adaptation_required' using errcode='23514';
  end if;

  if p_result_status<>'completed_adapted' and v_has_adaptation then
    raise exception 'adaptation_not_allowed_for_result' using errcode='23514';
  end if;

  if v_adaptation_text is not null and not p_changed_other then
    raise exception 'adaptation_other_text_requires_other' using errcode='23514';
  end if;

  if p_result_status in ('cancelled','rest_decision') and p_feeling_score is not null then
    raise exception 'feeling_not_allowed_for_cancelled' using errcode='23514';
  end if;

  if p_actual_started_at is not null
     and p_actual_started_at>now()+interval '5 minutes' then
    raise exception 'actual_started_at_in_future' using errcode='23514';
  end if;

  if length(coalesce(v_reason_text,''))>280 then
    raise exception 'reason_free_text_too_long' using errcode='22001';
  end if;

  if length(coalesce(v_adaptation_text,''))>280 then
    raise exception 'adaptation_text_too_long' using errcode='22001';
  end if;

  if p_actual_activity_type_id is not null and not exists(
    select 1
    from public.activity_types a
    where a.id=p_actual_activity_type_id
      and a.hidden_at is null
      and (a.is_system or a.owner_user_id=v_user_id)
  ) then
    raise exception 'actual_activity_type_not_available' using errcode='23503';
  end if;

  select s.activity_type_id,s.planned_duration_minutes,s.planned_distance_meters
  into v_planned_activity_type_id,v_planned_duration,v_planned_distance
  from public.sessions s
  where s.id=p_session_id
    and s.user_id=v_user_id
    and s.origin='planned'
    and s.result_status is null;

  if not found then
    raise exception 'conflict_or_not_found' using errcode='40001';
  end if;

  if p_result_status='completed_plus' then
    if p_actual_duration_minutes is null and p_actual_distance_meters is null then
      raise exception 'plus_requires_actual_values' using errcode='23514';
    end if;
    if not (
      (p_actual_duration_minutes is not null
        and (v_planned_duration is null or p_actual_duration_minutes>v_planned_duration))
      or (p_actual_distance_meters is not null
        and (v_planned_distance is null or p_actual_distance_meters>v_planned_distance))
    ) then
      raise exception 'plus_requires_more_than_planned' using errcode='23514';
    end if;
  end if;

  if p_actual_activity_type_id is not null
     and p_actual_activity_type_id is distinct from v_planned_activity_type_id
     and (
       p_result_status<>'completed_adapted'
       or not p_changed_activity
     ) then
    raise exception 'actual_activity_requires_activity_adaptation' using errcode='23514';
  end if;

  update public.sessions
  set
    result_status=p_result_status,
    actual_started_at=case
      when p_result_status in ('cancelled','rest_decision') then null
      else p_actual_started_at
    end,
    actual_duration_minutes=case
      when p_result_status in ('cancelled','rest_decision') then null
      else p_actual_duration_minutes
    end,
    actual_distance_meters=case
      when p_result_status in ('cancelled','rest_decision') then null
      else p_actual_distance_meters
    end,
    actual_activity_type_id=case
      when p_result_status in ('cancelled','rest_decision') then null
      else coalesce(p_actual_activity_type_id,activity_type_id)
    end,
    result_recorded_at=now(),
    result_client_request_id=p_client_request_id,
    result_request_fingerprint=v_fingerprint
  where id=p_session_id
    and user_id=v_user_id
    and updated_at=p_expected_updated_at
    and origin='planned'
    and result_status is null
  returning * into v_session;

  if not found then
    raise exception 'conflict_or_not_found' using errcode='40001';
  end if;

  delete from public.session_result_reasons
  where session_id=p_session_id;

  if p_primary_reason_id is not null then
    insert into public.session_result_reasons(
      session_id,reason_id,priority,free_text
    )
    values(
      p_session_id,p_primary_reason_id,'primary',v_reason_text
    );
  end if;

  foreach v_secondary in array coalesce(p_secondary_reason_ids,'{}') loop
    insert into public.session_result_reasons(
      session_id,reason_id,priority
    )
    values(
      p_session_id,v_secondary,'secondary'
    );
  end loop;

  if p_result_status='completed_adapted' then
    insert into public.session_adaptations(
      session_id,
      changed_duration,
      changed_distance,
      changed_activity,
      changed_timing,
      changed_perceived_intensity,
      changed_other,
      other_text
    )
    values(
      p_session_id,
      p_changed_duration,
      p_changed_distance,
      p_changed_activity,
      p_changed_timing,
      p_changed_perceived_intensity,
      p_changed_other,
      v_adaptation_text
    );
  end if;

  if p_feeling_score is not null then
    insert into public.session_feelings(
      session_id,feeling_score
    )
    values(
      p_session_id,p_feeling_score
    );
  end if;

  update private.notification_jobs
  set status='cancelled',
      cancelled_at=now()
  where session_id=p_session_id
    and category='session_reminder'
    and status='pending';

  return v_session;
end;
$$;

revoke all on function public.record_session_result_idempotent(
  uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,
  uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,
  boolean,boolean,text,uuid
) from public, anon, authenticated;
grant execute on function public.record_session_result_idempotent(
  uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,
  uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,
  boolean,boolean,text,uuid
) to authenticated;


commit;
