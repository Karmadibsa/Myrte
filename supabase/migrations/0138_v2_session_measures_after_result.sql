begin;

-- Ressenti, durée et distance donnés juste après « Fait comme prévu » (enregistré en un geste).
-- La fonction complète seulement des champs encore vides : elle n'écrase jamais une réponse et
-- peut être rejouée sans effet supplémentaire. Elle est limitée à l'heure qui suit
-- l'enregistrement : un ressenti donné longtemps après n'a pas le même sens pour l'étude.
create function public.add_my_session_measures(
  p_session_id uuid,
  p_feeling_score smallint default null,
  p_actual_duration_minutes integer default null,
  p_actual_distance_meters integer default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_session public.sessions;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  if p_feeling_score is null
     and p_actual_duration_minutes is null
     and p_actual_distance_meters is null then
    raise exception 'measures_required' using errcode='23514';
  end if;

  if p_feeling_score is not null and p_feeling_score not between -5 and 5 then
    raise exception 'invalid_feeling_score' using errcode='23514';
  end if;

  -- Verrou : deux onglets ne peuvent pas remplir le même champ vide en même temps.
  select * into v_session
  from public.sessions s
  where s.id=p_session_id
    and s.user_id=v_user_id
  for update;

  -- Même réponse pour une séance absente ou appartenant à quelqu'un d'autre.
  if not found then
    raise exception 'session_not_found' using errcode='P0002';
  end if;

  if v_session.origin<>'planned'
     or v_session.result_status is null
     or v_session.result_status not in ('completed_as_planned','completed_plus','completed_adapted') then
    raise exception 'measures_not_allowed_for_result' using errcode='23514';
  end if;

  if v_session.result_recorded_at is null
     or v_session.result_recorded_at<now()-interval '1 hour' then
    raise exception 'measures_window_closed' using errcode='23514';
  end if;

  update public.sessions
  set actual_duration_minutes=coalesce(actual_duration_minutes,p_actual_duration_minutes),
      actual_distance_meters=coalesce(actual_distance_meters,p_actual_distance_meters)
  where id=p_session_id
    and (
      (actual_duration_minutes is null and p_actual_duration_minutes is not null)
      or (actual_distance_meters is null and p_actual_distance_meters is not null)
    );

  if p_feeling_score is not null then
    insert into public.session_feelings(session_id,feeling_score)
    values(p_session_id,p_feeling_score)
    on conflict (session_id) do nothing;
  end if;
end;
$$;

revoke all on function public.add_my_session_measures(uuid,smallint,integer,integer)
  from public, anon, authenticated;
grant execute on function public.add_my_session_measures(uuid,smallint,integer,integer)
  to authenticated;

commit;
