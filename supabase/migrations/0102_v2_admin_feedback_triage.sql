begin;

create or replace function public.admin_list_feedback_reports(
  p_status text default null,
  p_limit integer default 50
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_result jsonb;
begin
  if not (
    private.has_active_admin_role('researcher_admin')
    or private.has_active_admin_role('technical_admin')
  ) then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  if p_status is not null and p_status not in ('new', 'triaged', 'resolved', 'wontfix') then
    raise exception 'invalid_feedback_status' using errcode = '22023';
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
      order by
        (case when r.status in ('new', 'triaged') then 0 else 1 end) asc,
        r.created_at desc,
        r.id desc
    ),
    '[]'::jsonb
  )
  into v_result
  from (
    select
      fr.id,
      fr.kind,
      fr.route_path,
      fr.category,
      fr.severity,
      fr.summary,
      fr.status,
      fr.created_at
    from public.feedback_reports fr
    where p_status is null or fr.status = p_status
    order by
      (case when fr.status in ('new', 'triaged') then 0 else 1 end) asc,
      fr.created_at desc,
      fr.id desc
    limit p_limit
  ) r;

  return v_result;
end;
$$;

revoke all on function public.admin_list_feedback_reports(text, integer) from public, anon, authenticated;
grant execute on function public.admin_list_feedback_reports(text, integer) to authenticated;

create or replace function public.admin_update_feedback_report_status(
  p_report_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_row public.feedback_reports%rowtype;
begin
  if not (
    private.has_active_admin_role('researcher_admin')
    or private.has_active_admin_role('technical_admin')
  ) then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  if p_report_id is null then
    raise exception 'feedback_report_id_required' using errcode = '22023';
  end if;

  if p_status is null or p_status not in ('new', 'triaged', 'resolved', 'wontfix') then
    raise exception 'invalid_feedback_status' using errcode = '22023';
  end if;

  update public.feedback_reports
     set status = p_status
   where id = p_report_id
  returning * into v_row;

  if not found then
    raise exception 'feedback_report_not_found' using errcode = 'P0002';
  end if;

  insert into private.admin_audit_log (
    admin_user_id, action_type, target_type, target_id, metadata
  ) values (
    auth.uid(),
    'feedback_report_status_updated',
    'feedback_report',
    p_report_id::text,
    jsonb_build_object('status', p_status)
  );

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

revoke all on function public.admin_update_feedback_report_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_update_feedback_report_status(uuid, text) to authenticated;

commit;
