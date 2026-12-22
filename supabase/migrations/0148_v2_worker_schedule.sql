-- 0148 : appels planifiés des trois fonctions serveur (e-mails, notifications, photos orphelines).
--
-- Sans effet tant que deux secrets n'existent pas dans le coffre de Supabase (Vault) :
--   myrte_functions_url  adresse du projet, https://<ref>.supabase.co
--   myrte_worker_secret  même valeur que le secret de fonction NOTIFICATION_WORKER_SECRET
-- Ils se posent à la main, jamais dans le dépôt (docs/operations/DEPLOIEMENT.md). Une base locale
-- ou restaurée ne les a pas : elle n'envoie donc aucun e-mail par erreur.
begin;

create or replace function private.invoke_worker(p_function text)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_url text;
  v_secret text;
  v_request bigint;
begin
  if p_function is null
     or p_function not in ('send-emails', 'send-notifications', 'purge-orphan-photos') then
    raise exception 'unknown_worker' using errcode = '22023';
  end if;
  if to_regclass('vault.decrypted_secrets') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    return null;
  end if;

  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1'
    into v_url using 'myrte_functions_url';
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1'
    into v_secret using 'myrte_worker_secret';
  -- Le secret ne part que vers Supabase, en HTTPS.
  if coalesce(v_secret, '') = '' or coalesce(v_url, '') !~ '^https://[a-z0-9]+\.supabase\.co/?$' then
    return null;
  end if;

  execute 'select net.http_post(url := $1, body := ''{}''::jsonb, headers := $2, timeout_milliseconds := 30000)'
    into v_request
    using rtrim(v_url, '/') || '/functions/v1/' || p_function,
          jsonb_build_object('Content-Type', 'application/json', 'x-myrte-worker-secret', v_secret);
  return v_request;
end;
$$;
revoke all on function private.invoke_worker(text) from public, anon, authenticated, service_role;

-- Même principe que 0124 et 0137 : la migration n'échoue jamais si une extension manque.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    begin
      create extension if not exists pg_net with schema extensions;
    exception when others then
      raise warning 'pg_net : activation impossible (%)', sqlerrm;
    end;
  else
    raise warning 'pg_net indisponible : fonctions serveur non appelées par la base';
  end if;

  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron;
      perform cron.unschedule(jobid) from cron.job
      where jobname in ('myrte-worker-emails', 'myrte-worker-notifications',
                        'myrte-worker-photos', 'myrte-purge-cron-log');
      perform cron.schedule('myrte-worker-notifications', '*/5 * * * *',
                            'select private.invoke_worker(''send-notifications'')');
      perform cron.schedule('myrte-worker-emails', '2-59/15 * * * *',
                            'select private.invoke_worker(''send-emails'')');
      perform cron.schedule('myrte-worker-photos', '3 4 * * *',
                            'select private.invoke_worker(''purge-orphan-photos'')');
      -- Une ligne de journal par appel : sans purge, ce journal grossit sans fin.
      perform cron.schedule('myrte-purge-cron-log', '23 4 * * *',
                            'delete from cron.job_run_details where end_time < now() - interval ''7 days''');
    exception when others then
      raise warning 'pg_cron : planification des fonctions serveur impossible (%)', sqlerrm;
    end;
  else
    raise warning 'pg_cron indisponible : fonctions serveur non planifiées en base';
  end if;
end
$$;

commit;
