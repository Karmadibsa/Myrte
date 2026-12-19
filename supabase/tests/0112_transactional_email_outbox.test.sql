begin;
select plan(11);

insert into auth.users(id,email) values
  ('bbbbbbbb-0112-4000-8000-000000000001','v2_mail_inviter@example.com'),
  ('bbbbbbbb-0112-4000-8000-000000000002','v2_mail_part@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
  ('bbbbbbbb-0112-4000-8000-000000000001','Inviter','inviter_0112'),
  ('bbbbbbbb-0112-4000-8000-000000000002','Part','part_0112');
insert into private.study_participants(
  participant_code,user_id,study_version,app_version_at_entry,enrolled_at,consent_verified_at,last_seen_on
) values (
  'P95','bbbbbbbb-0112-4000-8000-000000000002','v','1',
  timestamp '2027-01-11 12:00' at time zone 'Europe/Paris',
  timestamp '2027-01-11 12:00' at time zone 'Europe/Paris',date '2027-01-14'
);
-- Only this participant counts here (the seed may hold others, who would fall in the fixed window).
update private.study_participants set research_data_allowed=false where participant_code<>'P95';
-- J1 = Monday 2027-01-11 (Livrable 2 §4.3): the study clock is fixed on J14 so
-- the milestone never depends on the weekday this suite runs on.
create or replace function private.study_today() returns date language sql stable
  as $$ select date '2027-01-24' $$;

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = 'bbbbbbbb-0112-4000-8000-000000000001';

create temporary table invite_token as select token from public.create_friend_invite(24);
grant select on invite_token to authenticated;

select lives_ok(
  $$select public.queue_circle_invite_email((select token from invite_token),'Ami@Example.com')$$,
  'a member can queue an invitation e-mail for their own token'
);
select throws_ok(
  $$select public.queue_circle_invite_email(repeat('a',64),'ami@example.com')$$,
  'P0002', 'invite_not_found', 'a token that is not theirs is refused'
);
select throws_ok(
  $$select public.queue_circle_invite_email((select token from invite_token),'pas-une-adresse')$$,
  '22023', 'invalid_invite_email', 'an invalid address is refused'
);
select throws_ok($$select public.claim_email_outbox()$$, '42501', null, 'members cannot claim the outbox');
select throws_ok($$select public.enqueue_study_milestone_emails()$$, '42501', null, 'members cannot enqueue study e-mails');

select lives_ok(
  $$select public.submit_feedback_report('bug','/today','ui','minor','Bouton illisible','{}'::jsonb)$$,
  'submitting a report succeeds'
);

reset role;
select is(
  (select count(*)::int from private.email_outbox where kind='feedback_admin'),
  1, 'a feedback report queues exactly one admin e-mail'
);

set local role service_role;
select is(public.enqueue_study_milestone_emails(), 1, 'a consenting participant away from the app gets one milestone e-mail');
select is(public.enqueue_study_milestone_emails(), 0, 'the milestone e-mail is never queued twice');
create temporary table claimed as select * from public.claim_email_outbox(10);
select is((select count(*)::int from claimed), 3, 'the worker claims the three queued e-mails');
select is(
  (select count(*)::int from claimed c where public.complete_email_outbox(c.email_id,c.claim_token,true)='sent'),
  3, 'completing marks them sent'
);

select * from finish();
rollback;
