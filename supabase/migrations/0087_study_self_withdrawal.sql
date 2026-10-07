begin;

create or replace function public.withdraw_from_study()
returns table(
  withdrawn_at timestamptz,
  already_withdrawn boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_participant private.study_participants;
  v_already boolean;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select *
  into v_participant
  from private.study_participants sp
  where sp.user_id=v_user_id
  for update;

  if not found then
    raise exception 'study_participation_not_found' using errcode='P0002';
  end if;

  v_already:=v_participant.withdrawn_at is not null;

  if not v_already then
    update private.study_participants
    set withdrawn_at=now()
    where id=v_participant.id
    returning * into v_participant;
  end if;

  update private.study_actions
  set status='skipped',
      completed_at=null
  where study_participant_id=v_participant.id
    and status in ('upcoming','available');

  return query
  select v_participant.withdrawn_at,v_already;
end;
$$;

revoke all on function public.withdraw_from_study()
  from public, anon, authenticated;
grant execute on function public.withdraw_from_study()
  to authenticated;

commit;
