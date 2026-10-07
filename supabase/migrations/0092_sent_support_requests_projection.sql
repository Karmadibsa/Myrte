begin;

create or replace function public.get_my_sent_support_requests(
  p_limit integer default 20
)
returns table(
  support_request_id uuid,
  created_at timestamptz,
  closed_at timestamptz,
  recipient_count bigint,
  responded_count bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v_user_id uuid:=auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_limit < 1 or p_limit > 100 then
    raise exception 'invalid_limit' using errcode='22023';
  end if;

  return query
  select
    sr.id,
    sr.created_at,
    sr.closed_at,
    count(rr.recipient_user_id),
    count(rr.responded_at)
  from public.support_requests sr
  left join public.support_request_recipients rr
    on rr.support_request_id=sr.id
  where sr.requester_user_id=v_user_id
  group by sr.id,sr.created_at,sr.closed_at
  order by sr.created_at desc
  limit p_limit;
end;
$$;

revoke all on function public.get_my_sent_support_requests(integer)
  from public, anon, authenticated;
grant execute on function public.get_my_sent_support_requests(integer)
  to authenticated;

commit;
