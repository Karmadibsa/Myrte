begin;
select plan(38);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110137','h_a@example.com'),
 ('b1111111-1111-4111-8111-111111110137','h_b@example.com'),
 ('c1111111-1111-4111-8111-111111110137','h_c@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110137','Alice Test','h_a_0137'),
 ('b1111111-1111-4111-8111-111111110137','Bruno Test','h_b_0137'),
 ('c1111111-1111-4111-8111-111111110137','Chloe Test','h_c_0137');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at) values
 ('a1111111-1111-4111-8111-111111110137','b1111111-1111-4111-8111-111111110137','accepted',now()),
 ('a1111111-1111-4111-8111-111111110137','c1111111-1111-4111-8111-111111110137','accepted',now());
create table public.zz_ids(k text primary key, v uuid);
grant select,insert on public.zz_ids to authenticated;

-- 1. Export personnel complet --------------------------------------------------
-- Garde durable : toute nouvelle table rattachée à une personne doit entrer dans
-- l'export, ou être ajoutée ici avec sa raison.
select is_empty($q$
  select c.table_schema||'.'||c.table_name
  from information_schema.columns c
  join information_schema.tables t using (table_schema,table_name)
  where c.table_schema in ('public','private') and t.table_type='BASE TABLE'
    and c.column_name ~ '(user_id|email|participant_id)$'
    and c.table_name not in (
      'admin_audit_log',   -- journal des actions de l'administrateur
      'admin_roles',       -- rôle interne, compte non supprimable en libre-service
      'email_outbox',      -- file technique vidée à l'envoi, purgée à 30 jours
      'waitlist_entries'   -- recueillie sans compte, accès sur demande écrite
    )
    and not exists (
      select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname='export_my_data'
        and p.prosrc ~ (c.table_schema||'\.'||c.table_name||'\M')
    )
$q$, 'every table holding personal data is in the personal export or explicitly excluded');

insert into public.push_subscriptions(user_id,endpoint,p256dh,auth,user_agent_summary)
values ('a1111111-1111-4111-8111-111111110137','https://push.example.com/secret-endpoint-0137','p256dh-secret-0137','auth-secret-0137','Firefox');

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110137';
select lives_ok($q$select public.grant_my_body_metrics_consent()$q$, 'weight consent is given');
select lives_ok($q$select public.record_my_body_metric('weight_kg',70.5)$q$, 'a weight is recorded');
insert into public.zz_ids select 'ch', public.create_challenge('relative_effort','Effort relatif',current_date-1,current_date+4,'km','coop',25);
create temporary table inv as select token from public.create_friend_invite(24);
select is((public.export_my_data()->'body_metrics'->'entries'->0->>'value')::numeric, 70.5, 'export holds my weight');
select is(public.export_my_data()->'body_metrics'->'consents'->0->>'notice_version', 'body-metrics-v1', 'export holds my weight consent');
select is(public.export_my_data()->'account'->>'email', 'h_a@example.com', 'export holds my own e-mail');
select is(public.export_my_data()->'challenges_created'->0->>'title', 'Effort relatif', 'export holds the challenges I created');
select is(public.export_my_data()->'push_devices'->0->>'device', 'Firefox', 'export lists my push devices');
select is(jsonb_array_length(public.export_my_data()->'friend_invites'), 1, 'export lists my invitations');
select ok(public.export_my_data()::text !~ 'secret-endpoint-0137|p256dh-secret-0137|auth-secret-0137|token_hash', 'export never holds push secrets nor token hashes');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110137';
select is(jsonb_array_length(public.export_my_data()->'body_metrics'->'entries'), 0, 'a friend export never holds my weight');

-- 2. Blocage et défis ----------------------------------------------------------
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110137';
select ok(public.invite_to_challenge((select v from public.zz_ids where k='ch'),'b1111111-1111-4111-8111-111111110137'), 'B is invited');
select ok(public.invite_to_challenge((select v from public.zz_ids where k='ch'),'c1111111-1111-4111-8111-111111110137'), 'C is invited');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110137';
select ok(public.respond_challenge((select v from public.zz_ids where k='ch'),true,10), 'B accepts');
select is(jsonb_array_length(public.get_challenge((select v from public.zz_ids where k='ch'))->'participants'), 3, 'B sees the three participants');
select ok(public.block_user('c1111111-1111-4111-8111-111111110137'), 'B blocks another participant');
select is(jsonb_array_length(public.get_challenge((select v from public.zz_ids where k='ch'))->'participants'), 2, 'B no longer sees the blocked participant');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110137';
select is(jsonb_array_length(public.get_challenge((select v from public.zz_ids where k='ch'))->'participants'), 2, 'the blocked participant no longer sees B');
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110137';
select is(jsonb_array_length(public.get_challenge((select v from public.zz_ids where k='ch'))->'participants'), 3, 'the creator, who blocked nobody, sees everyone');
select ok(public.block_user('c1111111-1111-4111-8111-111111110137'), 'the creator blocks C');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110137';
select throws_ok($q$select public.get_challenge((select v from public.zz_ids where k='ch'))$q$, 'P0002', 'challenge_not_found', 'a person blocked by the creator cannot open the challenge');
select is(jsonb_array_length(public.list_my_challenges()), 0, 'the challenge leaves their list');
select throws_ok($q$select public.respond_challenge((select v from public.zz_ids where k='ch'),true,10)$q$, 'P0002', 'invitation_not_found', 'an invitation from before the block cannot be accepted');

-- 3. Colonnes internes ---------------------------------------------------------
select throws_ok($q$select visibility from public.posts$q$, '42501', null, 'post visibility is not readable directly');
select throws_ok($q$select hidden_at from public.posts$q$, '42501', null, 'moderation state is not readable directly');
select throws_ok($q$select organizer_user_id from public.outings$q$, '42501', null, 'the organizer of an outing is not readable directly');
select throws_ok($q$select creator_user_id from public.challenges$q$, '42501', null, 'the creator of a challenge is not readable directly');

-- 4. File d'e-mails ------------------------------------------------------------
select lives_ok($q$select public.submit_feedback_report('bug','/today','ui','minor','Texte libre 0137','{}'::jsonb)$q$, 'C sends a report');
reset role;
select is((select user_id from private.email_outbox where kind='feedback_admin' and payload->>'summary'='Texte libre 0137'), 'c1111111-1111-4111-8111-111111110137'::uuid, 'the queued report belongs to its author');
set local role service_role;
create temporary table claimed as select * from public.claim_email_outbox(100);
create temporary table done as select public.complete_email_outbox(email_id,claim_token,true) as st from claimed;
reset role;
select is((select count(*)::int from private.email_outbox where status='sent' and (payload<>'{}'::jsonb or to_email is not null)), 0, 'nothing readable is kept once sent');
update private.email_outbox set created_at=now()-interval '31 days' where status='sent';
select ok(private.purge_email_outbox()>=1, 'sent e-mails are purged after 30 days');

-- 5. Retrait de l'étude : garder sans les textes libres -------------------------
insert into private.study_participants(participant_code,user_id,study_version,app_version_at_entry,enrolled_at,withdrawn_at)
values ('P97','b1111111-1111-4111-8111-111111110137','v','1',now()-interval '20 days',now());
insert into private.study_questionnaire_responses(study_participant_id,milestone,kind,study_day,answers,targets,app_version)
select id,'J28','final',28,
 '{"d1":8,"c5":"texte","d2_story":"texte","d3_detail":"texte","d5_keep":"texte","d5_improve":"texte","e1_text":"texte"}',
 '{"weekly_sessions":3,"goals":[{"id":"g1","category":"sport_cap","title":"Courir avec Zoe","target_value":10}]}','1'
from private.study_participants where participant_code='P97';
set local role authenticated;
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110137';
select lives_ok($q$select public.choose_study_withdrawal_data('keep_pseudonymised')$q$, 'the person keeps their answers under a code');
reset role;
select is((select answers from private.study_questionnaire_responses r join private.study_participants s on s.id=r.study_participant_id where s.participant_code='P97'), '{"d1":8}'::jsonb, 'free texts are erased, scores are kept');
select is((select targets->'goals'->0 from private.study_questionnaire_responses r join private.study_participants s on s.id=r.study_participant_id where s.participant_code='P97'), '{"id":"g1","category":"sport_cap","target_value":10}'::jsonb, 'goal titles are erased, targets are kept');

-- 6. Photos d'un compte supprimé, purges planifiées, RLS ------------------------
insert into storage.objects(bucket_id,name,metadata,created_at) values
 ('post-photos','c1111111-1111-4111-8111-111111110137/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa37.webp','{}',now()),
 ('post-photos','a1111111-1111-4111-8111-111111110137/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa37.webp','{}',now());
set local role authenticated;
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110137';
select lives_ok($q$select public.delete_my_account('SUPPRIMER')$q$, 'C deletes their account');
reset role;
select is((select array_agg(name) from public.list_orphan_post_photos() where name like '%0137/%'), array['c1111111-1111-4111-8111-111111110137/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa37.webp'], 'photos of a deleted account are due at once, recent uploads of others are not');
select is((select count(*)::int from cron.job where jobname in ('myrte-purge-study-withdrawals','myrte-purge-email-outbox')), 2, 'both purges are scheduled in the database');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r','p') and not c.relrowsecurity and c.relname<>'zz_ids'), 0, 'every table has row level security');

select * from finish();
rollback;
