begin;
select plan(8);

select has_function('public','register_push_subscription',array['text','text','text','text'],'register push RPC exists');
select has_function('public','revoke_push_subscription',array['text'],'revoke push RPC exists');
select has_function('public','revoke_all_push_subscriptions',array[]::text[],'revoke all push RPC exists');
select function_privs_are('public','register_push_subscription',array['text','text','text','text'],'authenticated',array['EXECUTE'],'authenticated can execute register RPC');
select function_privs_are('public','revoke_push_subscription',array['text'],'authenticated',array['EXECUTE'],'authenticated can execute revoke RPC');
select function_privs_are('public','revoke_all_push_subscriptions',array[]::text[],'authenticated',array['EXECUTE'],'authenticated can execute revoke all RPC');
select table_privs_are('public','push_subscriptions','authenticated',array[]::text[],'push subscriptions cannot be read or written directly');
select isnt_empty($$select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='register_push_subscription' and p.proconfig::text like '%search_path=public%'$$,'register RPC fixes search_path');

select * from finish();
rollback;
