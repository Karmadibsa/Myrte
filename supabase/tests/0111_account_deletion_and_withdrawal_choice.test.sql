begin;
select plan(13);

insert into auth.users(id,email) values
  ('aaaaaaaa-0111-4000-8000-000000000001','v2_del_a@example.com'),
  ('aaaaaaaa-0111-4000-8000-000000000002','v2_del_b@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
  ('aaaaaaaa-0111-4000-8000-000000000001','Del A','del_a_0107'),
  ('aaaaaaaa-0111-4000-8000-000000000002','Del B','del_b_0107');
insert into private.study_participants(participant_code,user_id,study_version,app_version_at_entry,enrolled_at) values
  ('P91','aaaaaaaa-0111-4000-8000-000000000001','v','1',now()-interval '40 days'),
  ('P92','aaaaaaaa-0111-4000-8000-000000000002','v','1',now()-interval '40 days');
insert into private.study_questionnaire_responses(study_participant_id,milestone,kind,study_day,answers,targets,app_version)
select id,'J0','initial',0,'{}','{}','1' from private.study_participants where participant_code in ('P91','P92');

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = 'aaaaaaaa-0111-4000-8000-000000000001';

select lives_ok($$select * from public.withdraw_from_study()$$, 'withdrawal is immediate');
select throws_ok($$select public.choose_study_withdrawal_data('maybe')$$, '22023', 'invalid_withdrawal_choice', 'unknown choice is rejected');
select is((public.get_my_withdrawal_status()->>'choice'), null, 'no choice is pre-selected after withdrawal');
select lives_ok($$select public.choose_study_withdrawal_data('keep_pseudonymised')$$, 'keeping pseudonymised answers is accepted');

reset role;
select is((select count(*)::int from private.study_questionnaire_responses r join private.study_participants s on s.id=r.study_participant_id where s.participant_code='P91'), 1, 'answers are kept when the person chose to keep them');

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0111-4000-8000-000000000001';
select lives_ok($$select public.choose_study_withdrawal_data('delete')$$, 'the person can switch to deletion');
reset role;
select is((select count(*)::int from private.study_questionnaire_responses r join private.study_participants s on s.id=r.study_participant_id where s.participant_code='P91'), 0, 'deletion choice removes the answers');

update private.study_participants set withdrawn_at = now() - interval '31 days' where participant_code = 'P92';
set local role service_role;
select is(public.purge_unanswered_study_withdrawals(), 1, 'unanswered withdrawals are purged after 30 days');
reset role;
select is((select count(*)::int from private.study_questionnaire_responses r join private.study_participants s on s.id=r.study_participant_id where s.participant_code='P92'), 0, 'purge removed the answers');

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0111-4000-8000-000000000001';
select throws_ok($$select public.purge_unanswered_study_withdrawals()$$, '42501', null, 'members cannot run the purge');
select throws_ok($$select public.delete_my_account('oui')$$, '22023', 'account_deletion_confirmation_required', 'account deletion needs the written confirmation');
select lives_ok($$select public.delete_my_account('SUPPRIMER')$$, 'account deletion succeeds');
reset role;
select is(
  (select count(*)::int from auth.users where id='aaaaaaaa-0111-4000-8000-000000000001')
  + (select count(*)::int from public.profiles where user_id='aaaaaaaa-0111-4000-8000-000000000001')
  + (select count(*)::int from private.study_participants where participant_code='P91'),
  0, 'no account, profile or study row remains'
);

select * from finish();
rollback;
