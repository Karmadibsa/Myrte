begin;
select plan(3);

select ok(
  exists(
    select 1
    from pg_constraint c
    join pg_class t on t.oid=c.conrelid
    join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='private'
      and t.relname='study_actions'
      and c.conname='study_actions_external_url_https'
  ),
  'study external URL check exists'
);

select ok(
  (
    select pg_get_constraintdef(c.oid)
    from pg_constraint c
    join pg_class t on t.oid=c.conrelid
    join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='private'
      and t.relname='study_actions'
      and c.conname='study_actions_external_url_https'
  ) like '%https://%',
  'study external URL constraint requires HTTPS'
);

insert into auth.users(id,email)
values ('bbbbbbbb-1111-4111-8111-111111111111','study-url@myrte.test');

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at
) values (
  'bbbbbbbb-0000-4000-8000-000000000001',
  'PURL01',
  'bbbbbbbb-1111-4111-8111-111111111111',
  'test',
  'test',
  now()
);

select lives_ok(
  $$insert into private.study_actions(
    study_participant_id,action_type,status,external_url
  ) values (
    'bbbbbbbb-0000-4000-8000-000000000001',
    'initial_form',
    'available',
    'https://example.test/form'
  )$$,
  'valid HTTPS study link is accepted'
);

select * from finish();
rollback;
