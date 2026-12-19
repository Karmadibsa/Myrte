begin;

-- Planification quotidienne de la purge de la liste d'attente (0118, registre TR-09).
-- Sans HTTP ni secret : pg_cron appelle la fonction dans la base. La purge reste aussi
-- appelée par la fonction `send-emails` à chaque passage ; les deux chemins sont
-- idempotents (supprimer deux fois la même ligne n'a pas d'effet).
-- La migration ne doit jamais échouer si pg_cron est absent : elle avertit, et la
-- planification doit alors être activée à la main (docs/operations/AUTH-EMAIL-SECURITY.md).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron;
      perform cron.unschedule(jobid) from cron.job where jobname = 'myrte-purge-waitlist';
      perform cron.schedule('myrte-purge-waitlist', '23 3 * * *', 'select public.purge_waitlist()');
    exception when others then
      raise warning 'pg_cron : planification de la purge de la liste d''attente impossible (%)', sqlerrm;
    end;
  else
    raise warning 'pg_cron indisponible : purge de la liste d''attente non planifiée en base';
  end if;
end
$$;

commit;
