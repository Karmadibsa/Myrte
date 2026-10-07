begin;
select plan(4);

select has_function(
  'public','record_session_result_idempotent',
  array[
    'uuid','timestamptz','public.session_result_status','timestamptz',
    'integer','integer','uuid','smallint','smallint','smallint[]','text',
    'boolean','boolean','boolean','boolean','boolean','boolean','text','uuid'
  ],
  'distinct idempotent result RPC exists'
);

select function_privs_are(
  'public','record_session_result_idempotent',
  array[
    'uuid','timestamptz','public.session_result_status','timestamptz',
    'integer','integer','uuid','smallint','smallint','smallint[]','text',
    'boolean','boolean','boolean','boolean','boolean','boolean','text','uuid'
  ],
  'authenticated',
  array['EXECUTE'],
  'authenticated can use explicit idempotent result RPC'
);

select ok(
  to_regprocedure(
    'public.record_session_result(uuid,timestamptz,public.session_result_status,timestamptz,integer,integer,uuid,smallint,smallint,smallint[],text,boolean,boolean,boolean,boolean,boolean,boolean,text,uuid)'
  ) is null,
  'ambiguous 19-argument overload is removed'
);

select lives_ok(
  $$select public.record_session_result(
    '00000000-0000-4000-8000-000000000000'::uuid,
    now(),
    'completed_as_planned'
  )$$,
  'legacy signature resolves unambiguously'
);

select * from finish();
rollback;
