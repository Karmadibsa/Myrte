begin;
select plan(2);

select ok(
  not has_function_privilege('anon','public.purge_waitlist()','execute')
  and not has_function_privilege('authenticated','public.purge_waitlist()','execute'),
  'browser roles cannot run the waitlist purge'
);

-- Le job n'existe que si pg_cron est disponible dans l'environnement de test.
create function pg_temp.purge_job_ok() returns boolean language plpgsql as $f$
declare v boolean;
begin
  if to_regclass('cron.job') is null then
    return true;
  end if;
  execute 'select exists (select 1 from cron.job where jobname = ''myrte-purge-waitlist'')' into v;
  return v;
end
$f$;
select ok(pg_temp.purge_job_ok(), 'the purge is scheduled when pg_cron is available');

select * from finish();
rollback;
