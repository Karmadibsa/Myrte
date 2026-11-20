begin;
select plan(13);

select ok(
  (select relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='sessions'),
  'sessions has RLS enabled'
);
select ok(
  (select relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='practice_profiles'),
  'practice_profiles has RLS enabled'
);
select ok(
  not has_schema_privilege('authenticated','private','USAGE'),
  'authenticated has no private schema usage'
);
select ok(
  not has_table_privilege('authenticated','private.study_participants','SELECT'),
  'authenticated cannot select study_participants directly'
);
select ok(
  has_table_privilege('authenticated','public.sessions','SELECT'),
  'authenticated receives SELECT on sessions, bounded by RLS'
);
select ok(
  not has_table_privilege('authenticated','public.sessions','INSERT'),
  'session inserts require the guarded RPC'
);
select ok(
  not has_table_privilege('authenticated','public.sessions','UPDATE'),
  'session updates require the guarded RPC'
);
select ok(
  not has_table_privilege('authenticated','public.sessions','DELETE'),
  'session deletes require the guarded RPC'
);
select ok(
  not has_table_privilege('authenticated','public.session_planning_events','INSERT'),
  'planning events cannot be inserted directly'
);
select ok(
  not has_table_privilege('authenticated','public.session_result_reasons','INSERT'),
  'result reasons cannot be inserted directly'
);
select ok(
  has_function_privilege('authenticated','public.create_planned_session(uuid,public.planning_precision,date,time,date,integer,integer,text,uuid)','EXECUTE'),
  'authenticated can execute create_planned_session RPC'
);
select ok(
  not has_function_privilege('anon','public.create_planned_session(uuid,public.planning_precision,date,time,date,integer,integer,text,uuid)','EXECUTE'),
  'anon cannot execute create_planned_session RPC'
);
select ok(
  not has_table_privilege('anon','public.sessions','SELECT'),
  'anon has no sessions SELECT'
);

select * from finish();
rollback;
