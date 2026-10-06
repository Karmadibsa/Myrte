begin;
select plan(8);

select ok(
  exists(
    select 1 from pg_constraint c
    join pg_class t on t.oid=c.conrelid
    join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='private'
      and t.relname='study_actions'
      and c.conname='study_actions_completed_at_matches_status'
  ),
  'study action completion constraint exists'
);

insert into auth.users(id,email)
values ('cccccccc-1111-4111-8111-111111111111','study-state@myrte.test');

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at
) values (
  'cccccccc-0000-4000-8000-000000000001',
  'PSTATE01',
  'cccccccc-1111-4111-8111-111111111111',
  'test',
  'test',
  now()-interval '1 day'
);

select throws_ok(
  $$insert into private.study_actions(
    study_participant_id,action_type,status
  ) values (
    'cccccccc-0000-4000-8000-000000000001',
    'initial_form',
    'completed'
  )$$,
  '23514',
  null,
  'completed study action requires completed_at'
);

select throws_ok(
  $$insert into private.study_actions(
    study_participant_id,action_type,status,completed_at
  ) values (
    'cccccccc-0000-4000-8000-000000000001',
    'initial_form',
    'available',
    now()
  )$$,
  '23514',
  null,
  'non-completed action cannot carry completed_at'
);

select lives_ok(
  $$insert into private.study_actions(
    study_participant_id,action_type,status,completed_at
  ) values (
    'cccccccc-0000-4000-8000-000000000001',
    'initial_form',
    'completed',
    now()
  )$$,
  'completed action with timestamp is coherent'
);

select throws_ok(
  $$insert into private.study_participants(
    id,participant_code,study_version,app_version_at_entry,enrolled_at,consent_verified_at
  ) values (
    'cccccccc-0000-4000-8000-000000000002',
    'PSTATE02',
    'test',
    'test',
    now(),
    now()-interval '1 hour'
  )$$,
  '23514',
  null,
  'consent cannot predate enrollment'
);

select throws_ok(
  $$insert into private.study_participants(
    id,participant_code,study_version,app_version_at_entry,enrolled_at,withdrawn_at
  ) values (
    'cccccccc-0000-4000-8000-000000000003',
    'PSTATE03',
    'test',
    'test',
    now(),
    now()-interval '1 hour'
  )$$,
  '23514',
  null,
  'withdrawal cannot predate enrollment'
);

select throws_ok(
  $$insert into private.study_participants(
    id,participant_code,study_version,app_version_at_entry,enrolled_at,study_completed_at
  ) values (
    'cccccccc-0000-4000-8000-000000000004',
    'PSTATE04',
    'test',
    'test',
    now(),
    now()-interval '1 hour'
  )$$,
  '23514',
  null,
  'study completion cannot predate enrollment'
);

select throws_ok(
  $$insert into private.study_participants(
    id,participant_code,study_version,app_version_at_entry,enrolled_at,study_completed_at,withdrawn_at
  ) values (
    'cccccccc-0000-4000-8000-000000000005',
    'PSTATE05',
    'test',
    'test',
    now()-interval '3 days',
    now()-interval '1 day',
    now()-interval '2 days'
  )$$,
  '23514',
  null,
  'completion cannot be recorded after withdrawal'
);

select lives_ok(
  $$insert into private.study_participants(
    id,participant_code,study_version,app_version_at_entry,enrolled_at,consent_verified_at,study_completed_at
  ) values (
    'cccccccc-0000-4000-8000-000000000006',
    'PSTATE06',
    'test',
    'test',
    now()-interval '3 days',
    now()-interval '2 days',
    now()-interval '1 day'
  )$$,
  'coherent study chronology is accepted'
);

select * from finish();
rollback;
