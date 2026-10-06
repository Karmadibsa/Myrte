begin;
select plan(7);

-- Research admin with AAL1: role is deliberately hidden and admin read model is forbidden.
set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select count(*)::int from public.get_my_admin_roles()),0,'AAL1 receives no admin role');
select throws_ok($$select * from public.admin_cohort_overview()$$,'42501','admin_forbidden','AAL1 cannot read research dashboard');

-- Same account at AAL2 becomes researcher_admin.
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.get_my_admin_roles()),1,'AAL2 researcher receives one admin role');
select lives_ok($$select * from public.admin_cohort_overview()$$,'AAL2 researcher reads cohort overview');
select lives_ok($$select * from public.admin_h1_weekly_metrics((current_date-(extract(isodow from current_date)::int-1))::date)$$,'AAL2 researcher reads H1 metrics');

-- Technical role does not inherit research access.
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select lives_ok($$select * from public.admin_technical_summary()$$,'technical admin reads technical summary');
select throws_ok($$select * from public.admin_cohort_overview()$$,'42501','admin_forbidden','technical admin cannot read research cohort');

select * from finish();
rollback;
