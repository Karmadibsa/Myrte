begin;

create table if not exists public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('bug', 'idea')),
  route_path text not null check (char_length(trim(route_path)) between 1 and 200),
  category text not null check (char_length(trim(category)) between 1 and 60),
  severity text not null check (severity in ('blocking', 'annoying', 'minor', 'suggestion')),
  summary text not null check (char_length(trim(summary)) between 3 and 1000),
  metadata jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'triaged', 'resolved', 'wontfix')),
  created_at timestamptz not null default now()
);

create index if not exists feedback_reports_user_created_idx
  on public.feedback_reports (user_id, created_at desc);

alter table public.feedback_reports enable row level security;
alter table public.feedback_reports force row level security;
revoke all on table public.feedback_reports from public, anon, authenticated;

create table if not exists public.user_custom_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 40),
  tone text not null default 'plum' check (tone in ('plum', 'mint', 'sky', 'amber', 'neutral')),
  created_at timestamptz not null default now()
);

create unique index if not exists user_custom_tags_owner_label_unique
  on public.user_custom_tags (user_id, lower(trim(label)));

alter table public.user_custom_tags enable row level security;
alter table public.user_custom_tags force row level security;
revoke all on table public.user_custom_tags from public, anon, authenticated;

create or replace function public.submit_feedback_report(
  p_kind text,
  p_route_path text,
  p_category text,
  p_severity text,
  p_summary text,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_route text := trim(coalesce(p_route_path, ''));
  v_cat text := trim(coalesce(p_category, ''));
  v_summary text := trim(coalesce(p_summary, ''));
  v_meta jsonb := coalesce(p_metadata, '{}'::jsonb);
  v_row public.feedback_reports%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_kind is null or p_kind not in ('bug', 'idea') then
    raise exception 'invalid_feedback_kind' using errcode = '22023';
  end if;

  if p_severity is null or p_severity not in ('blocking', 'annoying', 'minor', 'suggestion') then
    raise exception 'invalid_feedback_severity' using errcode = '22023';
  end if;

  if char_length(v_route) not between 1 and 200 then
    raise exception 'invalid_feedback_route' using errcode = '22023';
  end if;

  if char_length(v_cat) not between 1 and 60 then
    raise exception 'invalid_feedback_category' using errcode = '22023';
  end if;

  if char_length(v_summary) not between 3 and 1000 then
    raise exception 'invalid_feedback_summary' using errcode = '22023';
  end if;

  if jsonb_typeof(v_meta) <> 'object' then
    raise exception 'invalid_feedback_metadata' using errcode = '22023';
  end if;

  insert into public.feedback_reports (
    user_id, kind, route_path, category, severity, summary, metadata
  ) values (
    v_uid, p_kind, v_route, v_cat, p_severity, v_summary, v_meta
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'kind', v_row.kind,
    'route_path', v_row.route_path,
    'category', v_row.category,
    'severity', v_row.severity,
    'summary', v_row.summary,
    'status', v_row.status,
    'created_at', v_row.created_at
  );
end;
$$;

revoke all on function public.submit_feedback_report(text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_feedback_report(text, text, text, text, text, jsonb) to authenticated;

create or replace function public.get_my_feedback_reports(
  p_limit integer default 20
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 100 then
    raise exception 'invalid_feedback_limit' using errcode = '22023';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'kind', r.kind,
        'route_path', r.route_path,
        'category', r.category,
        'severity', r.severity,
        'summary', r.summary,
        'status', r.status,
        'created_at', r.created_at
      )
      order by r.created_at desc, r.id desc
    ),
    '[]'::jsonb
  )
  into v_result
  from (
    select *
      from public.feedback_reports
     where user_id = v_uid
     order by created_at desc, id desc
     limit p_limit
  ) r;

  return v_result;
end;
$$;

revoke all on function public.get_my_feedback_reports(integer) from public, anon, authenticated;
grant execute on function public.get_my_feedback_reports(integer) to authenticated;

create or replace function public.create_custom_tag(
  p_label text,
  p_tone text default 'plum'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_label text := trim(coalesce(p_label, ''));
  v_tone text := coalesce(p_tone, 'plum');
  v_count integer;
  v_row public.user_custom_tags%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if char_length(v_label) not between 1 and 40 then
    raise exception 'invalid_custom_tag_label' using errcode = '22023';
  end if;

  if v_tone not in ('plum', 'mint', 'sky', 'amber', 'neutral') then
    raise exception 'invalid_custom_tag_tone' using errcode = '22023';
  end if;

  select count(*)::integer
    into v_count
    from public.user_custom_tags
   where user_id = v_uid;

  if v_count >= 30 then
    raise exception 'custom_tag_limit_reached' using errcode = '22023';
  end if;

  insert into public.user_custom_tags (user_id, label, tone)
  values (v_uid, v_label, v_tone)
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'label', v_row.label,
    'tone', v_row.tone,
    'created_at', v_row.created_at
  );
end;
$$;

revoke all on function public.create_custom_tag(text, text) from public, anon, authenticated;
grant execute on function public.create_custom_tag(text, text) to authenticated;

create or replace function public.delete_custom_tag(
  p_tag_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_deleted uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_tag_id is null then
    raise exception 'custom_tag_id_required' using errcode = '22023';
  end if;

  delete from public.user_custom_tags
   where id = p_tag_id
     and user_id = v_uid
  returning id into v_deleted;

  if not found then
    raise exception 'custom_tag_not_found' using errcode = 'P0002';
  end if;

  return jsonb_build_object('deleted_id', v_deleted);
end;
$$;

revoke all on function public.delete_custom_tag(uuid) from public, anon, authenticated;
grant execute on function public.delete_custom_tag(uuid) to authenticated;

create or replace function public.get_my_custom_tags()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'label', t.label,
        'tone', t.tone,
        'created_at', t.created_at
      )
      order by t.created_at asc, t.id asc
    ),
    '[]'::jsonb
  )
  into v_result
  from public.user_custom_tags t
  where t.user_id = v_uid;

  return v_result;
end;
$$;

revoke all on function public.get_my_custom_tags() from public, anon, authenticated;
grant execute on function public.get_my_custom_tags() to authenticated;

commit;
