begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  social_handle text unique,
  locale text not null default 'fr-FR',
  timezone text not null default 'Europe/Paris',
  theme_preference text not null default 'system' check (theme_preference in ('system','light','dark')),
  week_starts_on text not null default 'monday' check (week_starts_on = 'monday'),
  review_day_of_week smallint check (review_day_of_week between 1 and 7),
  review_time_local time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

create policy profiles_owner_select on public.profiles
for select to authenticated using ((select auth.uid()) = user_id);
create policy profiles_owner_insert on public.profiles
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy profiles_owner_update on public.profiles
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy profiles_owner_delete on public.profiles
for delete to authenticated using ((select auth.uid()) = user_id);

create table private.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('researcher_admin','technical_admin')),
  created_at timestamptz not null default now()
);

create table private.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action_key text not null,
  target_type text,
  target_key text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

commit;
