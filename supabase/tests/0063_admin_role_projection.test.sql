begin;
select plan(4);

insert into auth.users(id,email)
values ('cccccccc-7777-4777-8777-777777777777','admin-role-state@myrte.test');

insert into private.admin_roles(user_id,role,active,revoked_at)
values (
  'cccccccc-7777-4777-8777-777777777777',
  'researcher_admin',
  true,
  null
);

set local role authenticated;
set local request.jwt.claims='{"sub":"cccccccc-7777-4777-8777-777777777777","role":"authenticated","aal":"aal2"}';

select is(
  (select count(*)::int from public.get_my_admin_roles()),
  1,
  'AAL2 active non-revoked role is visible'
);

reset role;

update private.admin_roles
set revoked_at=now()
where user_id='cccccccc-7777-4777-8777-777777777777'
  and role='researcher_admin';

set local role authenticated;
set local request.jwt.claims='{"sub":"cccccccc-7777-4777-8777-777777777777","role":"authenticated","aal":"aal2"}';

select is(
  (select count(*)::int from public.get_my_admin_roles()),
  0,
  'revoked role is not exposed even if active flag is stale'
);

reset role;

select is(
  private.has_active_admin_role('researcher_admin'),
  false,
  'server role helper agrees with projected roles'
);

set local request.jwt.claims='{"sub":"cccccccc-7777-4777-8777-777777777777","role":"authenticated","aal":"aal1"}';

select is(
  (select count(*)::int from public.get_my_admin_roles()),
  0,
  'AAL1 never receives admin roles'
);

select * from finish();
rollback;
