begin;

-- Dénivelé positif des séances adaptées dans M_adapt (CDC V2 §7.1 : « durée, distance et
-- dénivelé effectivement réalisés »). Le dénivelé vient de session_details (0152).

-- Même règle que le Bilan de la personne (get_my_bilan_elevation, 0152) : pour une séance
-- adaptée, le dénivelé prévu ne vaut pas réalisé. Il compte s'il a été noté après la réponse,
-- ou par la personne le jour même ou plus tard. Sinon, la fonction rend une valeur vide.
create function private.adapted_elevation_gain(p_session uuid)
returns integer
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select d.elevation_gain_meters
  from public.session_details d
  join public.sessions s on s.id = d.session_id
  left join public.profiles p on p.user_id = s.user_id
  where s.id = p_session and s.result_status = 'completed_adapted'
    and (d.updated_at > s.result_recorded_at
      or (not d.from_routine
        and (d.updated_at at time zone coalesce(p.timezone, 'Europe/Paris'))::date
          >= coalesce(s.planned_date, s.planned_week_start)))
$$;
revoke all on function private.adapted_elevation_gain(uuid) from public, anon, authenticated;

-- Même méthode que 0144 : la fonction de 0146 est complétée en place.
do $patch$
declare
  v_patch record;
  v_def text := pg_get_functiondef('public.admin_adaptation_metrics()'::regprocedure);
  v_new text;
begin
  for v_patch in select * from (values
    ('s.actual_distance_meters as meters',
      's.actual_distance_meters as meters, private.adapted_elevation_gain(s.id) as gain'),
    ($a$coalesce(sum(meters) filter (where status = 'completed_adapted'), 0) as adapted_meters$a$,
      $b$coalesce(sum(meters) filter (where status = 'completed_adapted'), 0) as adapted_meters,
        coalesce(sum(gain), 0) as adapted_gain_meters$b$),
    ('sum(adapted_meters) as adapted_meters,',
      'sum(adapted_meters) as adapted_meters, sum(adapted_gain_meters) as adapted_gain_meters,'),
    ($a$'adapted_meters', coalesce(adapted_meters, 0),$a$,
      $b$'adapted_meters', coalesce(adapted_meters, 0),
      'adapted_gain_meters', coalesce(adapted_gain_meters, 0),$b$)
  ) v(old_text, new_text) loop
    v_new := replace(v_def, v_patch.old_text, v_patch.new_text);
    if v_new = v_def then
      raise exception 'admin_adaptation_metrics : texte introuvable (%)', v_patch.old_text;
    end if;
    v_def := v_new;
  end loop;
  execute v_def;
end;
$patch$;

commit;
