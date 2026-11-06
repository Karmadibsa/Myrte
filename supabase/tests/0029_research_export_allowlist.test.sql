begin;
select plan(12);

-- A participant with research_data_allowed=false must disappear completely from
-- researcher cohort metrics and export payloads.
insert into auth.users(id,email)
values ('cccccccc-1111-4111-8111-111111111111','optout@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone,onboarding_completed_at
) values (
  'cccccccc-1111-4111-8111-111111111111',
  'Opt out',
  'research_optout',
  'Europe/Paris',
  now()
);

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  research_data_allowed
) values (
  'cccccccc-0000-4000-8000-000000000001',
  'POUT01',
  'cccccccc-1111-4111-8111-111111111111',
  'test',
  'test',
  now(),
  false
);

create temporary table _expected_cohort_count as
select count(*)::int as cnt
from private.study_participants sp
where sp.user_id is not null
  and sp.withdrawn_at is null
  and sp.research_data_allowed;
grant select on _expected_cohort_count to authenticated;

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (select participants_count::int from public.admin_cohort_overview()),
  (select cnt from _expected_cohort_count),
  'research cohort count excludes participants without research permission'
);

select is(
  public.admin_export_research()->>'export_version',
  'myrte-research-export-v2',
  'research export schema is version 2'
);

select ok(
  public.admin_export_research()::text not like '%POUT01%',
  'opted-out participant code is absent from research export'
);

select ok(
  public.admin_export_research()::text not like '%helped_or_complicated_text%',
  'weekly review free text key is absent'
);

select ok(
  public.admin_export_research()::text not like '%free_text%',
  'generic reason and adjustment free-text keys are absent'
);

select ok(
  public.admin_export_research()::text not like '%other_text%',
  'adaptation free-text key is absent'
);

select ok(
  public.admin_export_research()::text not like '%user_id%',
  'internal auth user identifiers are absent from research export'
);

select ok(
  public.admin_export_research()::text not like '%email%',
  'e-mail fields are absent from research export'
);

select ok(
  public.admin_export_research()::text not like '%admin_note%',
  'study admin notes are absent from research export'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000001'
      and action_type='research_export_generated'
      and metadata->>'export_version'='myrte-research-export-v2'
  ),
  'version 2 research export remains audited'
);

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where action_type='research_export_generated'
      and metadata ? 'participant_count'
  ),
  'research export audit records aggregate participant count'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select public.admin_export_research()$$,
  '42501',
  'admin_forbidden',
  'technical admin cannot generate research export'
);

select * from finish();
rollback;
