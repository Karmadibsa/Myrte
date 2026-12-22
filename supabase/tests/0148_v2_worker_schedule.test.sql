begin;
select plan(13);

-- Les planifications existent, une seule fois chacune.
select is((select string_agg(jobname || ' ' || schedule, ', ' order by jobname) from cron.job
  where jobname like 'myrte-worker-%' or jobname = 'myrte-purge-cron-log'),
  'myrte-purge-cron-log 23 4 * * *, myrte-worker-emails 2-59/15 * * * *, myrte-worker-notifications */5 * * * *, myrte-worker-photos 3 4 * * *',
  'the three workers and the log purge are scheduled once');
select ok(to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is not null, 'pg_net is available to call the functions');

-- Personne d'autre que la base ne peut déclencher un envoi.
select ok(not has_function_privilege('anon','private.invoke_worker(text)','execute'), 'anon cannot call a worker');
select ok(not has_function_privilege('authenticated','private.invoke_worker(text)','execute'), 'members cannot call a worker');
select ok(not has_function_privilege('service_role','private.invoke_worker(text)','execute'), 'service_role cannot call a worker');

-- Sans secrets (base locale ou restaurée), rien ne part.
select is(private.invoke_worker('send-emails'), null, 'no secret: nothing is sent');
select throws_ok($q$select private.invoke_worker('waitlist')$q$, '22023', 'unknown_worker', 'only the three workers can be called');
select throws_ok($q$select private.invoke_worker(null)$q$, '22023', 'unknown_worker', 'a missing name is refused');

select vault.create_secret('secret-de-test', 'myrte_worker_secret');
select is(private.invoke_worker('send-emails'), null, 'no address: nothing is sent');
create temp table url_id as select vault.create_secret('https://exemple.invalid', 'myrte_functions_url') as id;
select is(private.invoke_worker('send-emails'), null, 'the secret never leaves for another host');
select vault.update_secret((select id from url_id), 'https://abcdefghij.supabase.co/');
select isnt(private.invoke_worker('send-emails'), null, 'with both secrets the call is queued');
select is((select url from net.http_request_queue order by id desc limit 1),
  'https://abcdefghij.supabase.co/functions/v1/send-emails', 'the right function is called');
select is((select headers->>'x-myrte-worker-secret' from net.http_request_queue order by id desc limit 1),
  'secret-de-test', 'the worker secret is sent as a header');

select * from finish();
rollback;
