begin;
select plan(15);

select has_function('public', 'admin_list_feedback_reports', array['text', 'integer'], 'admin_list_feedback_reports RPC exists');
select has_function('public', 'admin_update_feedback_report_status', array['uuid', 'text'], 'admin_update_feedback_report_status RPC exists');

do $$
declare
  v_member uuid := '11111111-1111-4111-8111-111111110102';
  v_researcher uuid := '22222222-2222-4222-8222-222222220102';
  v_tech uuid := '33333333-3333-4333-8333-333333330102';
  v_report uuid := '44444444-4444-4444-8444-444444440102';
begin
  insert into auth.users(id, email) values
    (v_member, 'v2_triage_member@example.com'),
    (v_researcher, 'v2_triage_researcher@example.com'),
    (v_tech, 'v2_triage_tech@example.com')
  on conflict (id) do nothing;

  insert into public.profiles(user_id, display_name, social_handle) values
    (v_member, 'Member Triage', 'member_triage_102'),
    (v_researcher, 'Researcher Triage', 'res_triage_102'),
    (v_tech, 'Tech Triage', 'tech_triage_102')
  on conflict (user_id) do nothing;

  insert into private.admin_roles(user_id, role, active, revoked_at) values
    (v_researcher, 'researcher_admin', true, null),
    (v_tech, 'technical_admin', true, null)
  on conflict do nothing;

  insert into public.feedback_reports(
    id, user_id, kind, route_path, category, severity, summary, status
  ) values (
    v_report, v_member, 'bug', '/accueil', 'Plan B & Carte du jour', 'annoying', 'Bouton Plan B peu lisible', 'new'
  );
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110102';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110102","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select public.admin_list_feedback_reports()$$,
  '42501',
  'admin_forbidden',
  'non-admin member cannot list admin feedback reports'
);

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220102';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220102","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$select public.admin_list_feedback_reports()$$,
  '42501',
  'admin_forbidden',
  'admin at AAL1 cannot list feedback reports'
);

set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220102","role":"authenticated","aal":"aal2"}';

select ok(
  jsonb_array_length(public.admin_list_feedback_reports('new', 20)) >= 1,
  'researcher admin at AAL2 can list new feedback reports'
);

select ok(
  not ((public.admin_list_feedback_reports('new', 20)->0) ? 'user_id'),
  'admin feedback list never exposes user_id'
);

select throws_ok(
  $$select public.admin_list_feedback_reports('invalid_status', 20)$$,
  '22023',
  'invalid_feedback_status',
  'invalid status filter is rejected'
);

set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333330102';
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333330102","role":"authenticated","aal":"aal2"}';

select is(
  (public.admin_update_feedback_report_status('44444444-4444-4444-8444-444444440102'::uuid, 'triaged'))->>'status',
  'triaged',
  'technical admin at AAL2 can update feedback report status'
);

select throws_ok(
  $$select public.admin_update_feedback_report_status('55555555-5555-4555-8555-555555550102'::uuid, 'resolved')$$,
  'P0002',
  'feedback_report_not_found',
  'missing feedback report raises P0002'
);

select throws_ok(
  $$select public.admin_update_feedback_report_status('44444444-4444-4444-8444-444444440102'::uuid, 'bogus')$$,
  '22023',
  'invalid_feedback_status',
  'invalid target status raises 22023'
);

reset role;

select is(
  (
    select count(*)::integer
      from private.admin_audit_log
     where action_type = 'feedback_report_status_updated'
       and target_id = '44444444-4444-4444-8444-444444440102'
  ),
  1,
  'updating feedback report status records an audit log entry'
);

reset role;
set local role anon;
set local request.jwt.claims = '{}';
set local request.jwt.claim.role = 'anon';
set local request.jwt.claim.sub = '';

select throws_ok(
  $$select public.admin_list_feedback_reports()$$,
  '42501',
  null,
  'anon role cannot execute admin_list_feedback_reports'
);

-- Test négatif : un rôle admin révoqué ne lit ni ne modifie plus les retours.
reset role;
update private.admin_roles
   set active = false, revoked_at = now()
 where user_id = '22222222-2222-4222-8222-222222220102';
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220102';

select throws_ok(
  $$select public.admin_list_feedback_reports()$$,
  '42501', 'admin_forbidden', 'revoked admin role cannot list feedback reports'
);
select throws_ok(
  $$select public.admin_update_feedback_report_status('44444444-4444-4444-8444-444444440102','resolved')$$,
  '42501', 'admin_forbidden', 'revoked admin role cannot update feedback report status'
);
select throws_ok(
  $$select count(*) from public.feedback_reports$$,
  '42501', null, 'revoked admin has no direct table access to feedback_reports'
);

select * from finish();
rollback;
