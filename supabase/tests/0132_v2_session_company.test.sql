begin;
select plan(7);

select has_column('public','sessions','company','sessions.company exists');
select has_function('public','set_my_session_company',array['uuid','session_company'],'setter exists');
select function_privs_are('public','set_my_session_company',array['uuid','session_company'],'authenticated',array['EXECUTE'],'authenticated can call setter');
select function_privs_are('public','set_my_session_company',array['uuid','session_company'],'anon',array[]::text[],'anon cannot call setter');

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select throws_ok(
  $$select public.set_my_session_company('00000000-0000-4000-8000-0000000000ff','solo')$$,
  'P0002','session_not_found','unknown session is refused'
);
select lives_ok($$select * from public.get_my_session_history(10)$$,'history still readable');
select lives_ok($$select company from public.get_my_session_history(10)$$,'history exposes company');

select * from finish();
rollback;
