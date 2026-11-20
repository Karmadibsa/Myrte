begin;
select plan(9);

select has_function('public','create_friend_invite',array['integer'],'create invite RPC exists');
select has_function('public','get_active_friend_invites',array[]::text[],'list invite RPC exists');
select has_function('public','revoke_friend_invite',array['uuid'],'revoke invite RPC exists');
select has_function('public','accept_friend_invite',array['text'],'accept invite RPC exists');
select function_privs_are('public','create_friend_invite',array['integer'],'authenticated',array['EXECUTE'],'authenticated creates invite');
select function_privs_are('public','get_active_friend_invites',array[]::text[],'authenticated',array['EXECUTE'],'authenticated lists own invites');
select function_privs_are('public','revoke_friend_invite',array['uuid'],'authenticated',array['EXECUTE'],'authenticated revokes own invite');
select function_privs_are('public','accept_friend_invite',array['text'],'authenticated',array['EXECUTE'],'authenticated accepts invite');
select isnt_empty($$select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='accept_friend_invite' and p.proconfig::text like '%search_path=public, private%'$$,'accept invite fixes search_path');

select * from finish();
rollback;
