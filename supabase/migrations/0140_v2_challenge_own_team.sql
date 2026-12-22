begin;

-- « Équipe contre équipe » : create_challenge n'attribue pas d'équipe au créateur, qui ne comptait
-- donc dans aucune moyenne. Chacun choisit la sienne, une seule fois : changer d'équipe en cours
-- de défi modifierait le score des autres. Les défis déjà créés se complètent de la même façon.
create function public.choose_my_challenge_team(p_challenge_id uuid, p_team smallint)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_team is null or p_team not in (1, 2) then
    raise exception 'invalid_team' using errcode = '22023';
  end if;
  update public.challenge_participants cp set team = p_team
  from public.challenges c
  where cp.challenge_id = p_challenge_id and cp.user_id = v_uid and cp.status = 'accepted'
    and (cp.team is null or cp.team = p_team)
    and c.id = cp.challenge_id and c.format = 'team_vs_team'
    and c.cancelled_at is null and c.ends_on >= current_date;
  if not found then raise exception 'challenge_team_unavailable' using errcode = 'P0002'; end if;
  return true;
end;
$$;

revoke all on function public.choose_my_challenge_team(uuid, smallint) from public, anon, authenticated;
grant execute on function public.choose_my_challenge_team(uuid, smallint) to authenticated;

commit;
