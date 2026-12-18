begin;

-- Interrupteur d'inscription à l'application elle-même, piloté depuis l'admin.
-- Le hook Supabase Auth « Before User Created » lit ce réglage et refuse la
-- création de compte quand il est fermé. Les comptes existants ne sont pas
-- touchés. Le hook s'ouvre par défaut (fail-open) si le réglage est absent ou
-- illisible, pour ne jamais verrouiller l'application par accident.
-- À activer une fois : Dashboard > Authentication > Auth Hooks > Before User
-- Created > fonction Postgres public.hook_before_user_created (en local :
-- section [auth.hook.before_user_created] de supabase/config.toml).

create table private.platform_settings (
  singleton boolean primary key default true check (singleton),
  account_signup_open boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into private.platform_settings default values;
alter table private.platform_settings enable row level security;
revoke all on private.platform_settings from public, anon, authenticated;

create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, pg_catalog
as $$
declare
  v_open boolean;
begin
  select account_signup_open into v_open from private.platform_settings;
  if coalesce(v_open, true) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', 'Les inscriptions à Myrte sont fermées pour le moment.'));
end;
$$;
revoke all on function public.hook_before_user_created(jsonb) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
  end if;
end;
$$;

create or replace function public.admin_set_account_signup_open(p_open boolean)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_open is null then
    raise exception 'invalid_signup_flag' using errcode = '22023';
  end if;
  update private.platform_settings set account_signup_open = p_open, updated_at = now();
  insert into private.admin_audit_log(admin_user_id, action_type, target_type, metadata)
  values (auth.uid(), 'platform_account_signup_toggled', 'platform_settings',
          jsonb_build_object('account_signup_open', p_open));
  return p_open;
end;
$$;
revoke all on function public.admin_set_account_signup_open(boolean) from public, anon;
grant execute on function public.admin_set_account_signup_open(boolean) to authenticated;

create or replace function public.admin_get_account_signup_open()
returns boolean
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  return (select account_signup_open from private.platform_settings);
end;
$$;
revoke all on function public.admin_get_account_signup_open() from public, anon;
grant execute on function public.admin_get_account_signup_open() to authenticated;

commit;
