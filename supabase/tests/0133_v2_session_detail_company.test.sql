begin;
select plan(2);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select throws_ok(
  $$select company from public.get_my_session_detail('00000000-0000-4000-8000-0000000000ff')$$,
  'P0002','session_not_found','unknown session is still refused'
);
select has_function('public','get_my_session_detail',array['uuid'],'detail projection exists');

select * from finish();
rollback;
