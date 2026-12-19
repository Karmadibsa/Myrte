begin;

-- Audit sécurité 2026-12-18 : borne la taille des métadonnées et limite le débit
-- d'envoi de retours (déni de stockage par un compte authentifié).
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
  if pg_column_size(v_meta) > 4096 then
    raise exception 'feedback_metadata_too_large' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('feedback:' || v_uid::text, 0));
  if (select count(*) from public.feedback_reports
       where user_id = v_uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'feedback_rate_limited' using errcode = '54000';
  end if;
  if (select count(*) from public.feedback_reports where user_id = v_uid) >= 500 then
    raise exception 'feedback_quota_reached' using errcode = '54000';
  end if;

  insert into public.feedback_reports (
    user_id, kind, route_path, category, severity, summary, metadata
  ) values (
    v_uid, p_kind, v_route, v_cat, p_severity, v_summary, v_meta
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id, 'kind', v_row.kind, 'route_path', v_row.route_path,
    'category', v_row.category, 'severity', v_row.severity, 'summary', v_row.summary,
    'status', v_row.status, 'created_at', v_row.created_at
  );
end;
$$;

revoke all on function public.submit_feedback_report(text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_feedback_report(text, text, text, text, text, jsonb) to authenticated;

commit;
