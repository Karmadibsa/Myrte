begin;

-- Chiffres clés du Bilan (CDC V2 §7.1, §9.4) : quatre semaines, dont celle en cours, comparées
-- aux quatre précédentes. Lecture seule : contrairement à get_my_week_kpis (0110), ouvrir le
-- Bilan ne fige aucun contrat. Formules de 0110 : le nombre fait est plafonné au contrat de
-- chaque semaine, le repos choisi sort du dénominateur, une semaine en pause ne compte pas.
create function public.get_my_bilan_kpis()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_tz text;
  v_today date;
  v_week date;
  v_from date;
  v_from_at timestamptz;
  v_weeks jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  v_tz := coalesce((select p.timezone from public.profiles p where p.user_id = v_uid), 'Europe/Paris');
  v_today := private.user_today(v_uid);
  v_week := date_trunc('week', v_today)::date;
  v_from := v_week - 21;
  v_from_at := v_from::timestamp at time zone v_tz;

  with planned as (
    select private.session_week_start(s.origin, s.planned_date, s.planned_week_start) as week_start,
      s.result_status::text as status,
      -- Arrivée à échéance : notée, ou jour passé. Une séance flottante l'est à la fin de la semaine.
      s.result_status is not null
        or coalesce(s.planned_date, s.planned_week_start + 6) < v_today as due
    from public.sessions s
    where s.user_id = v_uid and s.origin = 'planned'
  ), counted as (
    select g::date as week_start,
      count(p.week_start) as planned,
      count(*) filter (where p.status = 'rest_decision') as rest,
      count(*) filter (where p.due and p.status is distinct from 'rest_decision') as due,
      count(*) filter (
        where p.status in ('completed_as_planned','completed_plus','completed_adapted')) as done
    from generate_series(v_week - 49, v_week, interval '7 days') g
    left join planned p on p.week_start = g::date
    group by 1
  ), contracted as (
    select k.week_start, k.done,
      -- Semaine en cours : jamais plus que ce qui est déjà arrivé à échéance.
      least(t.target, case when k.week_start = v_week then k.due else 99 end) as contract,
      t.target,
      coalesce(c.paused, false) as paused
    from counted k
    left join public.weekly_contracts c on c.user_id = v_uid and c.week_start = k.week_start
    cross join lateral (
      select greatest(coalesce(c.revised_count, k.planned) - k.rest, 0) as target
    ) t
  )
  select jsonb_agg(jsonb_build_object(
    'week_start', week_start, 'target', target, 'contract', contract,
    'done', least(done, contract), 'paused', paused
  ) order by week_start) into v_weeks
  from contracted;

  return jsonb_build_object(
    'since', v_from,
    'weeks', v_weeks,
    'adapted', (
      select jsonb_build_object(
        'sessions', count(*),
        'minutes', coalesce(sum(s.actual_duration_minutes), 0),
        'meters', coalesce(sum(s.actual_distance_meters), 0),
        -- « Maintenu » n'est écrit que pour une réponse explicite « Annulé la séance » (§7.1).
        'kept', count(*) filter (where s.counterfactual_saved)
      )
      from public.sessions s
      where s.user_id = v_uid and s.result_status = 'completed_adapted'
        and private.session_week_start(s.origin, s.planned_date, s.planned_week_start) >= v_from
    ),
    'volumes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'activity_label', v.label, 'sessions', v.n, 'minutes', v.minutes, 'meters', v.meters
      ) order by v.n desc, v.label)
      from (
        select a.label, count(*) as n,
          coalesce(sum(s.actual_duration_minutes), 0) as minutes,
          coalesce(sum(s.actual_distance_meters), 0) as meters
        from public.sessions s
        join public.activity_types a
          on a.id = coalesce(s.actual_activity_type_id, s.activity_type_id)
        where s.user_id = v_uid
          and s.result_status in (
            'completed_as_planned','completed_plus','completed_adapted','completed_spontaneous')
          and coalesce(
            private.session_week_start(s.origin, s.planned_date, s.planned_week_start),
            (s.actual_started_at at time zone v_tz)::date
          ) >= v_from
        group by a.id, a.label
      ) v
    ), '[]'::jsonb),
    'company', coalesce((
      select jsonb_agg(jsonb_build_object('company', c.company, 'due', c.due, 'done', c.done))
      from (
        select s.company, count(*) as due,
          count(*) filter (
            where s.result_status in ('completed_as_planned','completed_plus','completed_adapted')
          ) as done
        from public.sessions s
        where s.user_id = v_uid and s.origin = 'planned' and s.company is not null
          and s.result_status is distinct from 'rest_decision'
          and (s.result_status is not null
            or coalesce(s.planned_date, s.planned_week_start + 6) < v_today)
          and private.session_week_start(s.origin, s.planned_date, s.planned_week_start)
            between v_from and v_week
        group by s.company
      ) c
    ), '[]'::jsonb),
    'encouragements', jsonb_build_object(
      'sent', (select count(*) from public.encouragements e
        where e.sender_user_id = v_uid and e.created_at >= v_from_at),
      'received', (select count(*) from public.encouragements e
        where e.recipient_user_id = v_uid and e.created_at >= v_from_at)
    )
  );
end;
$$;
revoke all on function public.get_my_bilan_kpis() from public, anon, authenticated;
grant execute on function public.get_my_bilan_kpis() to authenticated;

commit;
