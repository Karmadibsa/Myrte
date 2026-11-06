begin;
select plan(2);

select ok(
  pg_get_functiondef(
    'public.complete_onboarding(text,text,public.current_situation,text,text,smallint,smallint,uuid[],text)'::regprocedure
  ) like '%pg_advisory_xact_lock%',
  'onboarding completion serializes concurrent calls per user'
);

select function_privs_are(
  'public','complete_onboarding',
  array['text','text','public.current_situation','text','text','smallint','smallint','uuid[]','text'],
  'authenticated',
  array['EXECUTE'],
  'authenticated keeps access to guarded onboarding RPC'
);

select * from finish();
rollback;
