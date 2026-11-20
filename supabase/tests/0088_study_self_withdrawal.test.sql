begin;
select plan(9);

select has_function(
  'public',
  'withdraw_from_study',
  array[]::text[],
  'participant withdrawal RPC exists'
);

insert into auth.users(id,email)
values ('aaaaaaaa-4444-4444-8444-aaaaaaaaaaaa','study-withdraw-rpc@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values (
  'aaaaaaaa-4444-4444-8444-aaaaaaaaaaaa',
  'Study Withdraw RPC',
  'study_withdraw_rpc',
  'Europe/Paris'
);

insert into private.study_participants(
  id,participant_code,user_id,study_version,app_version_at_entry,enrolled_at,
  research_data_allowed
) values (
  'bbbbbbbb-5555-4555-8555-bbbbbbbbbbbb',
  'PWDRPC01',
  'aaaaaaaa-4444-4444-8444-aaaaaaaaaaaa',
  'test',
  'test',
  now()-interval '7 days',
  true
);

insert into private.study_actions(
  id,study_participant_id,action_type,status,external_url
) values
(
  'cccccccc-6666-4666-8666-ccccccccccc1',
  'bbbbbbbb-5555-4555-8555-bbbbbbbbbbbb',
  'interview_mid',
  'available',
  'https://example.test/mid'
),
(
  'cccccccc-6666-4666-8666-ccccccccccc2',
  'bbbbbbbb-5555-4555-8555-bbbbbbbbbbbb',
  'interview_final',
  'upcoming',
  'https://example.test/final'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-4444-4444-8444-aaaaaaaaaaaa';

create temporary table first_withdrawal as
select * from public.withdraw_from_study();

select is(
  (select already_withdrawn from first_withdrawal),
  false,
  'first withdrawal records a new withdrawal'
);

select ok(
  (select withdrawn_at is not null from first_withdrawal),
  'first withdrawal returns its timestamp'
);

reset role;

select is(
  (
    select research_data_allowed
    from private.study_participants
    where id='bbbbbbbb-5555-4555-8555-bbbbbbbbbbbb'
  ),
  true,
  'withdrawal does not silently decide the separate research retention flag'
);

select is(
  (
    select count(*)::int
    from private.study_actions
    where study_participant_id='bbbbbbbb-5555-4555-8555-bbbbbbbbbbbb'
      and status='skipped'
  ),
  2,
  'future study actions become skipped'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-4444-4444-8444-aaaaaaaaaaaa';

select ok(
  not exists(
    select 1
    from public.get_my_study_actions()
    where status in ('available','upcoming')
  ),
  'withdrawn participant has no actionable study step'
);

select is(
  jsonb_array_length(public.get_home_summary()->'study_actions'),
  0,
  'withdrawn participant has no study action on home summary'
);

create temporary table second_withdrawal as
select * from public.withdraw_from_study();

select is(
  (select already_withdrawn from second_withdrawal),
  true,
  'withdrawal is idempotent'
);

select is(
  (select withdrawn_at from second_withdrawal),
  (select withdrawn_at from first_withdrawal),
  'idempotent replay preserves the original withdrawal timestamp'
);

select * from finish();
rollback;
