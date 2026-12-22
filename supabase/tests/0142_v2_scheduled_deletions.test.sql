begin;
select plan(41);

-- Chaque compte porte un cas. Les dates d'auth.users sont reculées à la main.
create function pg_temp.uid(p_n integer) returns uuid language sql immutable as
$$select (lpad(p_n::text,8,'0')||'-1111-4111-8111-111111110142')::uuid$$;

insert into auth.users(id,email,created_at,last_sign_in_at)
select pg_temp.uid(n),'n'||n||'_0142@example.com',now()-interval '20 months',now()-interval '14 months'
from generate_series(1,10) n;
insert into public.profiles(user_id,display_name,social_handle)
select pg_temp.uid(n),'Compte '||n,'n'||n||'_0142' from generate_series(1,10) n;

-- 1 : vraiment inactif. 2 : connexion ancienne, session rafraîchie hier.
-- 3 : connexion ancienne, session fermée, mais venu il y a 2 mois.
-- 4 : inactif, administrateur. 5 : inactif depuis 11 mois et demi seulement.
-- 6 : inactif, dans l'étude. 7 : inactif, retiré, a choisi de garder ses réponses.
-- 8 : inactif, retiré sans choix. 9 : inactif, reviendra après l'avertissement.
-- 10 : inactif, dont l'e-mail ne part pas.
insert into auth.sessions(id,user_id,created_at,updated_at,refreshed_at)
values (gen_random_uuid(),pg_temp.uid(2),now()-interval '14 months',now()-interval '14 months',
        (now()-interval '1 day') at time zone 'utc');
insert into private.account_activity(user_id,last_active_on)
values (pg_temp.uid(3),current_date-60);
insert into private.admin_roles(user_id,role,active) values (pg_temp.uid(4),'researcher_admin',true);
update auth.users set last_sign_in_at=now()-interval '11 months 15 days' where id=pg_temp.uid(5);

insert into private.study_participants(participant_code,user_id,study_version,app_version_at_entry,
  enrolled_at,withdrawn_at,withdrawal_data_choice,withdrawal_data_choice_at)
values
 ('P906',pg_temp.uid(6),'v','1',now()-interval '15 months',null,null,null),
 ('P907',pg_temp.uid(7),'v','1',now()-interval '15 months',now()-interval '14 months','keep_pseudonymised',now()-interval '14 months'),
 ('P908',pg_temp.uid(8),'v','1',now()-interval '15 months',now()-interval '14 months',null,null);
insert into private.study_questionnaire_responses(study_participant_id,milestone,kind,study_day,answers,targets,app_version)
select id,'J28','final',28,'{"d1":8,"d2_story":"texte libre"}','{"weekly_sessions":3}','1'
from private.study_participants where participant_code in ('P906','P907','P908');
create temporary table kept as
select r.id,r.answers-'d2_story' as answers,r.targets from private.study_questionnaire_responses r
join private.study_participants sp on sp.id=r.study_participant_id where sp.participant_code='P907';

-- 1. Droits ---------------------------------------------------------------------
select is_empty($q$
  select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.proname in ('touch_account_activity','account_last_activity',
    'inactive_accounts','process_inactive_accounts','study_data_deadline','study_data_is_due',
    'purge_expired_study_data','preview_scheduled_deletions')
    and (has_function_privilege('authenticated',p.oid,'execute') or has_function_privilege('anon',p.oid,'execute'))
$q$, 'no member can call a deletion function');
select ok(not has_table_privilege('authenticated','private.account_activity','select'), 'no member can read the activity days');

-- 2. Essai à blanc ---------------------------------------------------------------
create function pg_temp.state(p_n integer) returns text language sql as
$$select state from private.inactive_accounts() where user_id=pg_temp.uid(p_n)$$;
select is((select provolatile from pg_proc where proname='preview_scheduled_deletions'), 's', 'the dry run is read-only for PostgreSQL');
create temporary table before as
select (select count(*) from auth.users) users,(select count(*) from private.email_outbox) mails,
       (select count(*) from private.study_participants) participants,(select count(*) from private.admin_audit_log) logs;
select is((private.preview_scheduled_deletions()->>'accounts_to_warn')::int, 7, 'the dry run counts the seven accounts to warn');
select is((private.preview_scheduled_deletions()->>'accounts_to_delete')::int, 0, 'nobody can be deleted before a warning');
select is((private.preview_scheduled_deletions()->>'accounts_overdue_without_warning')::int, 6, 'the dry run shows the overdue accounts nobody warned');
select results_eq($q$select (select count(*) from auth.users),(select count(*) from private.email_outbox),
  (select count(*) from private.study_participants),(select count(*) from private.admin_audit_log)$q$,
  'select users,mails,participants,logs from before', 'the dry run changes nothing');

-- 3. Avertissement ---------------------------------------------------------------
select is(private.process_inactive_accounts(), '{"warned":7,"deleted":0,"failed":0}'::jsonb, 'first run: seven warnings, no deletion');
select is_empty($q$select 1 from private.email_outbox where kind='inactivity_warning' and user_id in (pg_temp.uid(2),pg_temp.uid(3),pg_temp.uid(4))$q$, 'no warning for a refreshed session, a recent visit or an administrator');
select is((select last_active_on from private.account_activity where user_id=pg_temp.uid(2)), (now()-interval '1 day')::date, 'the session activity is saved before a sign-out can erase it');
select is(private.process_inactive_accounts()->>'warned', '0', 'a second run warns nobody twice');
select ok((select (payload->>'delete_on')::date from private.email_outbox where user_id=pg_temp.uid(1) and kind='inactivity_warning')>=current_date+30, 'the announced date leaves at least 30 days');

set local role service_role;
create temporary table claimed as select * from public.claim_email_outbox(100);
reset role;
select is((select recipient from claimed where kind='inactivity_warning' and recipient='n1_0142@example.com'), 'n1_0142@example.com', 'the address is read when the message leaves');
grant select on claimed to service_role;
set local role service_role;
create temporary table done as
select public.complete_email_outbox(email_id,claim_token,recipient is distinct from 'n10_0142@example.com','resend_401') st from claimed;
reset role;
select is(private.process_inactive_accounts()->>'deleted', '0', 'nobody is deleted right after the warning');
select is((select count(*)::int from private.account_activity where warning_sent_at is not null), 6, 'only accepted messages count as warnings');
select is(pg_temp.state(10), 'waiting', 'a failed message is not sent again at once');

-- 4. Le temps passe : 29 jours, puis 31 ------------------------------------------
update private.account_activity set warning_sent_at=now()-interval '29 days',warning_queued_at=now()-interval '29 days' where warning_sent_at is not null;
update private.account_activity set warning_queued_at=now()-interval '29 days' where user_id=pg_temp.uid(10);
-- Le numéro d'envoi contient le jour : celui des premiers messages recule aussi.
update private.email_outbox set idempotency_key=idempotency_key||':ancien',created_at=now()-interval '29 days' where kind='inactivity_warning';
select is(private.process_inactive_accounts(), '{"warned":1,"deleted":0,"failed":0}'::jsonb, 'at 29 days nobody is deleted, and the failed warning is queued again');
update private.account_activity set warning_sent_at=now()-interval '31 days',warning_queued_at=now()-interval '31 days' where warning_sent_at is not null;

-- 9 rouvre l'appli sans se reconnecter.
set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000009-1111-4111-8111-111111110142';
select lives_ok($q$select public.get_my_study_overview()$q$, 'account 9 opens the app again');
select is(public.export_my_data()->'account'->>'last_active_on', current_date::text, 'the personal export shows the day of last activity');
reset role;
select is((select warning_sent_at from private.account_activity where user_id=pg_temp.uid(9)), null, 'opening the app cancels the warning');

select is((private.preview_scheduled_deletions()->>'accounts_to_delete')::int, 4, 'the dry run announces four deletions');
select is(private.process_inactive_accounts(), '{"warned":0,"deleted":4,"failed":0}'::jsonb, 'the real run deletes exactly those four');
select results_eq($q$select id from auth.users where id::text like '%0142' order by id$q$,
  $q$select pg_temp.uid(n) from unnest(array[2,3,4,5,9,10]) n order by 1$q$,
  'active, administrator, under 12 months, returned and unwarned accounts are all kept');
select is((select count(*)::int from public.profiles where social_handle like '%\_0142'), 6, 'the profile goes with the account');
select is((select count(*)::int from private.admin_audit_log where action_type='account_deleted' and metadata='{"reason":"inactivity"}' and target_id is null), 4, 'each deletion is logged without identity');

-- 5. Un avertissement ancien ne vaut plus après une visite ------------------------
update private.account_activity set last_active_on=(now()-interval '13 months')::date,
  warning_queued_at=now()-interval '14 months',warning_sent_at=now()-interval '14 months' where user_id=pg_temp.uid(3);
select is(pg_temp.state(3), 'to_warn', 'a warning older than the last visit does not allow a deletion');

-- 6. Message annulé si la personne revient avant l'envoi --------------------------
update auth.users set last_sign_in_at=now() where id=pg_temp.uid(10);
set local role service_role;
select is_empty($q$select 1 from public.claim_email_outbox(100) where recipient='n10_0142@example.com'$q$, 'no warning leaves once the person is back');
reset role;
select is((select count(*)::int from private.email_outbox where user_id=pg_temp.uid(10) and status='cancelled'), 1, 'the queued warning is cancelled');

-- 7. Réponses de l'étude après la suppression d'un compte --------------------------
select is((select user_id from private.study_participants where participant_code='P906'), null, 'study answers stay under their code, without the account');
select is((select r.answers from private.study_questionnaire_responses r join private.study_participants sp on sp.id=r.study_participant_id where sp.participant_code='P906'), '{"d1":8}'::jsonb, 'without free text');
select results_eq($q$select r.id,r.answers,r.targets from private.study_questionnaire_responses r
  join private.study_participants sp on sp.id=r.study_participant_id where sp.participant_code='P907'$q$,
  'select * from kept', 'answers kept by choice after leaving the study are untouched');
select is_empty($q$select 1 from private.study_participants where participant_code='P908'$q$, 'a person who left without choosing leaves nothing');

-- 8. Échéance de l'étude -----------------------------------------------------------
select is(private.study_data_deadline(), date '2028-03-01', 'six months after the defence comes first');
update private.study_settings set defense_on='2027-12-15';
select is(private.study_data_deadline(), date '2028-04-30', 'twelve months after the collection comes first if the defence is late');
select is(private.purge_expired_study_data(), 0, 'nothing is purged before the deadline');
-- Date de soutenance mal saisie, collecte en cours : rien ne part.
update private.study_settings set defense_on=current_date-interval '2 years',
  enrollment_closes_on=current_date-10,collection_ends_on=current_date;
select is(private.purge_expired_study_data(), 0, 'nothing is purged while the collection is running');
update private.study_settings set collection_ends_on=current_date-1;
create temporary table accounts as select count(*) n from auth.users;
select is((private.preview_scheduled_deletions()->>'study_participants_to_delete')::bigint, (select count(*) from private.study_participants), 'the dry run announces every participant once due');
select ok(private.purge_expired_study_data()>=2, 'study data is purged at the deadline');
select is((select count(*)::int from private.study_participants)+(select count(*)::int from private.study_questionnaire_responses)+(select count(*)::int from private.study_event_log), 0, 'participants, answers and events are gone');
select is((select count(*) from auth.users), (select n from accounts), 'no account is touched by the study purge');

-- 9. Planification ------------------------------------------------------------------
select is((select count(*)::int from cron.job where jobname in ('myrte-inactive-accounts','myrte-purge-expired-study')), 2, 'both deletions are scheduled');

select * from finish();
rollback;
