begin;
select plan(4);
select has_function('public','update_profile_settings',array['text','text','current_situation','text','text','smallint','smallint','smallint','time without time zone','text'],'profile settings RPC exists');
select function_privs_are('public','update_profile_settings',array['text','text','current_situation','text','text','smallint','smallint','smallint','time without time zone','text'],'authenticated',array['EXECUTE'],'authenticated can update profile settings');
select isnt_empty($$select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='update_profile_settings' and p.proconfig::text like '%search_path=public%'$$,'profile settings fixes search_path');
select ok(exists(select 1 from information_schema.tables where table_schema='public' and table_name='practice_profile_changes'),'profile change history exists');
select * from finish();
rollback;
