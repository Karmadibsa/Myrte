begin;
select plan(4);

select has_function(
  'public','record_session_result_idempotent',
  array[
    'uuid','timestamptz','public.session_result_status','timestamptz',
    'integer','integer','uuid','smallint','smallint','smallint[]','text',
    'boolean','boolean','boolean','boolean','boolean','boolean','text','uuid','text[]'
  ],
  'distinct idempotent result RPC exists'
);

select function_privs_are(
  'public','record_session_result_idempotent',
  array[
    'uuid','timestamptz','public.session_result_status','timestamptz',
    'integer','integer','uuid','smallint','smallint','smallint[]','text',
    'boolean','boolean','boolean','boolean','boolean','boolean','text','uuid','text[]'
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

select has_function(
  'public','record_session_result',
  array[
    'uuid','timestamptz','public.session_result_status','timestamptz',
    'integer','integer','uuid','smallint','smallint','smallint[]','text',
    'boolean','boolean','boolean','boolean','boolean','boolean','text'
  ],
  'legacy result signature remains available without overload ambiguity'
);

select * from finish();
rollback;
