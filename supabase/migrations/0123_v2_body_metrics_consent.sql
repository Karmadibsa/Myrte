begin;

-- Suivi privé facultatif du poids (kg) et du tour de taille (cm), CDC V2 §2.
-- Données de santé au sens de l'art. 9 RGPD (registre TR-10, AIPD §3) :
--   * consentement explicite, séparé et retirable (table d'historique) ;
--   * aucune lecture ni écriture directe : tout passe par des RPC de l'utilisateur ;
--   * aucun chemin de partage, aucune vue pour l'admin, aucune reprise dans l'export
--     de recherche (0105) ;
--   * le retrait du consentement supprime les mesures ; la suppression du compte
--     les supprime par cascade.

create table public.body_metrics_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null check (scope in ('weight','weight_and_waist')),
  notice_version text not null check (char_length(notice_version) between 1 and 40),
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  constraint body_metrics_consents_dates check (withdrawn_at is null or withdrawn_at >= granted_at)
);
-- Un seul consentement actif par personne.
create unique index body_metrics_consents_one_active
  on public.body_metrics_consents(user_id) where withdrawn_at is null;

create table public.body_metric_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  metric text not null check (metric in ('weight_kg','waist_cm')),
  value numeric(6,1) not null,
  recorded_on date not null,
  created_at timestamptz not null default now(),
  unique(user_id, metric, recorded_on),
  constraint body_metric_entries_range check (
    (metric = 'weight_kg' and value between 20 and 500)
    or (metric = 'waist_cm' and value between 30 and 250)
  )
);
create index body_metric_entries_owner_idx
  on public.body_metric_entries(user_id, metric, recorded_on);

alter table public.body_metrics_consents enable row level security;
alter table public.body_metrics_consents force row level security;
alter table public.body_metric_entries enable row level security;
alter table public.body_metric_entries force row level security;
revoke all on table public.body_metrics_consents from public, anon, authenticated;
revoke all on table public.body_metric_entries from public, anon, authenticated;

create or replace function private.body_metrics_state(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private
as $$
  select jsonb_build_object(
    'consent', (
      select jsonb_build_object(
        'scope', c.scope,
        'notice_version', c.notice_version,
        'granted_at', c.granted_at
      )
      from public.body_metrics_consents c
      where c.user_id = p_user_id and c.withdrawn_at is null
    ),
    'entries', coalesce((
      select jsonb_agg(
        jsonb_build_object('metric', e.metric, 'value', e.value, 'recorded_on', e.recorded_on)
        order by e.recorded_on, e.metric
      )
      from public.body_metric_entries e
      where e.user_id = p_user_id
    ), '[]'::jsonb)
  );
$$;
revoke all on function private.body_metrics_state(uuid) from public, anon, authenticated;

create or replace function public.get_my_body_metrics()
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
  return private.body_metrics_state(v_uid);
end;
$$;

-- Donne ou modifie le consentement. Changer de portée ferme l'ancien consentement et
-- en ouvre un nouveau (historique conservé, sans les mesures).
create or replace function public.grant_my_body_metrics_consent(
  p_scope text,
  p_notice_version text default 'body-metrics-v1'
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
  v_active public.body_metrics_consents;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_scope is null or p_scope not in ('weight','weight_and_waist') then
    raise exception 'invalid_scope' using errcode = '22023';
  end if;
  if p_notice_version is null or char_length(p_notice_version) not between 1 and 40 then
    raise exception 'invalid_notice_version' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('body_metrics:' || v_uid::text, 0));

  select * into v_active
  from public.body_metrics_consents
  where user_id = v_uid and withdrawn_at is null;
  if found and v_active.scope = p_scope and v_active.notice_version = p_notice_version then
    return private.body_metrics_state(v_uid);
  end if;
  if found then
    update public.body_metrics_consents set withdrawn_at = now() where id = v_active.id;
    -- Réduire la portée supprime ce qu'elle ne couvre plus.
    if v_active.scope = 'weight_and_waist' and p_scope = 'weight' then
      delete from public.body_metric_entries
      where user_id = v_uid and metric = 'waist_cm';
    end if;
  end if;
  insert into public.body_metrics_consents(user_id, scope, notice_version)
  values (v_uid, p_scope, p_notice_version);
  return private.body_metrics_state(v_uid);
end;
$$;

-- Retrait du consentement : les mesures sont supprimées dans la même transaction.
create or replace function public.withdraw_my_body_metrics_consent()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('body_metrics:' || v_uid::text, 0));
  update public.body_metrics_consents set withdrawn_at = now()
  where user_id = v_uid and withdrawn_at is null;
  delete from public.body_metric_entries where user_id = v_uid;
  return private.body_metrics_state(v_uid);
end;
$$;

create or replace function public.record_my_body_metric(
  p_metric text,
  p_value numeric,
  p_recorded_on date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
  v_scope text;
  v_day date := coalesce(p_recorded_on, (now() at time zone 'Europe/Paris')::date);
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_metric is null or p_metric not in ('weight_kg','waist_cm') then
    raise exception 'invalid_metric' using errcode = '22023';
  end if;
  select scope into v_scope
  from public.body_metrics_consents
  where user_id = v_uid and withdrawn_at is null;
  if v_scope is null
    or (p_metric = 'waist_cm' and v_scope <> 'weight_and_waist') then
    raise exception 'consent_required' using errcode = '42501';
  end if;
  if p_value is null
    or (p_metric = 'weight_kg' and p_value not between 20 and 500)
    or (p_metric = 'waist_cm' and p_value not between 30 and 250) then
    raise exception 'invalid_value' using errcode = '22023';
  end if;
  if v_day > (now() at time zone 'Europe/Paris')::date
    or v_day < (now() at time zone 'Europe/Paris')::date - 366 then
    raise exception 'invalid_date' using errcode = '22023';
  end if;
  insert into public.body_metric_entries(user_id, metric, value, recorded_on)
  values (v_uid, p_metric, round(p_value, 1), v_day)
  on conflict (user_id, metric, recorded_on) do update set value = excluded.value;
  return private.body_metrics_state(v_uid);
end;
$$;

-- Supprime une mesure sans retirer le consentement.
create or replace function public.delete_my_body_metric(p_metric text, p_recorded_on date)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  delete from public.body_metric_entries
  where user_id = v_uid and metric = p_metric and recorded_on = p_recorded_on;
  return private.body_metrics_state(v_uid);
end;
$$;

revoke all on function public.get_my_body_metrics() from public, anon, authenticated;
grant execute on function public.get_my_body_metrics() to authenticated;
revoke all on function public.grant_my_body_metrics_consent(text, text) from public, anon, authenticated;
grant execute on function public.grant_my_body_metrics_consent(text, text) to authenticated;
revoke all on function public.withdraw_my_body_metrics_consent() from public, anon, authenticated;
grant execute on function public.withdraw_my_body_metrics_consent() to authenticated;
revoke all on function public.record_my_body_metric(text, numeric, date) from public, anon, authenticated;
grant execute on function public.record_my_body_metric(text, numeric, date) to authenticated;
revoke all on function public.delete_my_body_metric(text, date) from public, anon, authenticated;
grant execute on function public.delete_my_body_metric(text, date) to authenticated;

commit;
