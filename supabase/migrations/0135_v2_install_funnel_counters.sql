begin;

-- Compteurs agrégés de l'installation sur téléphone (décision d'Axel du 20/12/2026).
-- Objectif : compter combien de personnes voient l'écran « Installez Myrte » et combien ouvrent
-- ensuite l'appli installée, pour noter les abandons comme limite de l'étude dans le L3.
-- Aucun identifiant, aucune adresse IP, aucune donnée de compte : un total par jour et par
-- événement. La fonction n'est appelable que par le rôle de service, via la fonction serveur
-- `install-event` (comme la liste d'attente : `anon` n'a aucun EXECUTE direct sur les RPC).
-- Un plafond quotidien limite l'effet d'un appel en boucle (les compteurs restent indicatifs,
-- ils ne servent pas de preuve).

create table private.install_event_counts (
  day date not null,
  event text not null check (event in ('gate_shown', 'installed')),
  total integer not null default 0 check (total >= 0),
  primary key (day, event)
);
alter table private.install_event_counts enable row level security;
alter table private.install_event_counts force row level security;
revoke all on table private.install_event_counts from public, anon, authenticated;

create or replace function public.record_install_event(p_event text)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if p_event is null or p_event not in ('gate_shown', 'installed') then
    raise exception 'invalid_event' using errcode = '22023';
  end if;
  -- Plafond : au-delà de 2000 par jour et par événement, l'appel est ignoré sans erreur.
  insert into private.install_event_counts as c (day, event, total)
  values ((now() at time zone 'Europe/Paris')::date, p_event, 1)
  on conflict (day, event) do update set total = c.total + 1 where c.total < 2000;
end;
$$;
revoke all on function public.record_install_event(text) from public, anon, authenticated;
grant execute on function public.record_install_event(text) to service_role;

create or replace function public.admin_install_funnel()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'gate_shown', coalesce((select sum(total) from private.install_event_counts where event = 'gate_shown'), 0),
    'installed', coalesce((select sum(total) from private.install_event_counts where event = 'installed'), 0),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'event', event, 'total', total)
        order by day, event) from private.install_event_counts), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_install_funnel() from public, anon;
grant execute on function public.admin_install_funnel() to authenticated;

commit;
