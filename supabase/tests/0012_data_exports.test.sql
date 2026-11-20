begin;
select plan(8);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
select is((public.export_my_data()->>'export_version'),'myrte-user-export-v4','user export has current explicit v4 schema version');
select ok(public.export_my_data() ? 'sessions','user export includes own sessions');
select ok(not (public.export_my_data() ? 'push_subscriptions'),'user export excludes Push subscription secrets');

set local request.jwt.claim.sub = '90000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","aal":"aal2"}';
select lives_ok($$select public.admin_export_research()$$,'AAL2 researcher can generate research export');
select is((public.admin_export_research()->>'export_version'),'myrte-research-export-v2','research export has current explicit schema version');
select ok(public.admin_export_research()::text not like '%@myrte.local%','research export contains no synthetic e-mail addresses');
select ok(public.admin_export_research()::text not like '%helped_or_complicated_text%','research export excludes weekly free-text field');
reset role;
select ok(exists(select 1 from private.admin_audit_log where admin_user_id='90000000-0000-4000-8000-000000000001' and action_type='research_export_generated'),'research export is audited');

select * from finish();
rollback;
