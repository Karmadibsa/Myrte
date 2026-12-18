begin;

-- Liste d'attente : consentement explicite, désinscription par jeton, adresse
-- supprimée dès la désinscription. Stockée en base privée ; l'admin ne voit que
-- des adresses masquées. L'envoi du message « c'est ouvert » (file Resend de la
-- PR #68) est un lot à part : il a besoin de cette table et de la file d'envoi.
-- La double confirmation par e-mail (double opt-in) arrive avec ce lot d'envoi ;
-- d'ici là, la personne a coché un consentement explicite et peut se retirer.

create table private.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) <= 254),
  source text not null check (source in ('signup_closed', 'landing')),
  consent_notice_version text not null check (char_length(consent_notice_version) between 1 and 40),
  study_interest boolean,
  consented_at timestamptz not null default now(),
  unsubscribe_token uuid not null default gen_random_uuid(),
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index waitlist_entries_email_key on private.waitlist_entries (lower(email));
create unique index waitlist_entries_token_key on private.waitlist_entries (unsubscribe_token);
alter table private.waitlist_entries enable row level security;
alter table private.waitlist_entries force row level security;
revoke all on table private.waitlist_entries from public, anon, authenticated;

create or replace function public.join_waitlist(
  p_email text,
  p_consent boolean,
  p_source text default 'signup_closed',
  p_notice_version text default 'notice-v2',
  p_study_interest boolean default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if p_consent is distinct from true then
    raise exception 'consent_required' using errcode = '22023';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  if p_source not in ('signup_closed', 'landing') then
    raise exception 'invalid_source' using errcode = '22023';
  end if;
  if p_notice_version is null or char_length(p_notice_version) not between 1 and 40 then
    raise exception 'invalid_notice_version' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('waitlist', 0));
  if (select count(*) from private.waitlist_entries) >= 5000 then
    raise exception 'waitlist_full' using errcode = '54000';
  end if;

  -- Même réponse que l'adresse soit nouvelle ou déjà inscrite : on ne révèle
  -- pas qui est sur la liste.
  insert into private.waitlist_entries(email, source, consent_notice_version, study_interest)
  values (v_email, p_source, p_notice_version, p_study_interest)
  on conflict (lower(email)) do nothing;

  return jsonb_build_object('ok', true);
end;
$$;
-- Pas d'EXECUTE direct pour anon (règle du projet) : l'appel public passe par la
-- fonction serveur `waitlist` (supabase/functions/waitlist), qui utilise le rôle
-- de service.
revoke all on function public.join_waitlist(text, boolean, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.join_waitlist(text, boolean, text, text, boolean) to service_role;

create or replace function public.leave_waitlist(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if p_token is null then
    raise exception 'invalid_token' using errcode = '22023';
  end if;
  delete from private.waitlist_entries where unsubscribe_token = p_token;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.leave_waitlist(uuid) from public, anon, authenticated;
grant execute on function public.leave_waitlist(uuid) to service_role;

create or replace function private.mask_email(p_email text)
returns text
language sql
immutable
as $$
  select left(split_part(p_email, '@', 1), 1) || '***@'
      || left(split_part(p_email, '@', 2), 1) || '***.'
      || regexp_replace(split_part(p_email, '@', 2), '^.*\.', '')
$$;
revoke all on function private.mask_email(text) from public, anon, authenticated;

create or replace function public.admin_waitlist_overview(p_limit integer default 100)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 200 then
    raise exception 'invalid_limit' using errcode = '22023';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'waitlist_viewed', 'waitlist');

  return jsonb_build_object(
    'total', (select count(*) from private.waitlist_entries),
    'study_interested', (select count(*) from private.waitlist_entries where study_interest is true),
    'not_notified', (select count(*) from private.waitlist_entries where notified_at is null),
    'by_source', coalesce((select jsonb_object_agg(source, n)
        from (select source, count(*) n from private.waitlist_entries group by 1) s), '{}'::jsonb),
    'entries', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'email', private.mask_email(e.email), 'source', e.source,
        'created_at', e.created_at, 'notified', e.notified_at is not null
      ) order by e.created_at)
      from (select * from private.waitlist_entries order by created_at limit p_limit) e), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_waitlist_overview(integer) from public, anon;
grant execute on function public.admin_waitlist_overview(integer) to authenticated;

commit;
