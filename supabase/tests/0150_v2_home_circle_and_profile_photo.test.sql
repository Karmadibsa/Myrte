begin;
select plan(82);

insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-111111110150','hc_a@example.com'),
 ('21111111-1111-4111-8111-111111110150','hc_b@example.com'),
 ('31111111-1111-4111-8111-111111110150','hc_c@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('11111111-1111-4111-8111-111111110150','Alix Test','hc_a_150'),
 ('21111111-1111-4111-8111-111111110150','Bo Test','hc_b_150'),
 ('31111111-1111-4111-8111-111111110150','Charlie Test','hc_c_150');
-- B est ami proche de A, C simple ami de A.
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at) values
 ('11111111-1111-4111-8111-111111110150','21111111-1111-4111-8111-111111110150','accepted',now()),
 ('11111111-1111-4111-8111-111111110150','31111111-1111-4111-8111-111111110150','accepted',now());
insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled) values
 ('11111111-1111-4111-8111-111111110150','21111111-1111-4111-8111-111111110150',true),
 ('21111111-1111-4111-8111-111111110150','11111111-1111-4111-8111-111111110150',true);
insert into public.sessions(user_id,activity_type_id,actual_activity_type_id,origin,current_planning_state,result_status,actual_started_at,result_recorded_at)
select u.id,a.id,a.id,'spontaneous','none','completed_spontaneous',now(),now()
from public.activity_types a,
  (values ('21111111-1111-4111-8111-111111110150'::uuid),('31111111-1111-4111-8111-111111110150'::uuid)) u(id)
where a.canonical_key='cycling';
insert into public.sharing_presets(owner_user_id,audience,permission_key,allowed) values
 ('21111111-1111-4111-8111-111111110150','close_friend','completed_activity',false),
 ('21111111-1111-4111-8111-111111110150','close_friend','activity_type',false),
 ('31111111-1111-4111-8111-111111110150','friend','completed_activity',true)
on conflict (owner_user_id,audience,permission_key) do update set allowed=excluded.allowed;

insert into public.notification_preferences(user_id,category,enabled) values
 ('11111111-1111-4111-8111-111111110150','encouragement_received',true),
 ('21111111-1111-4111-8111-111111110150','encouragement_received',true)
on conflict (user_id,category) do update set enabled=true;

set local role anon;
select throws_ok($q$select public.get_home_circle()$q$, '42501', null, 'anon cannot read the home circle');
reset role; set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
select is(public.get_home_circle()->'active', '[]'::jsonb, 'an activity that is not shared stays hidden');

reset role;
update public.sharing_presets set allowed=true
where owner_user_id='21111111-1111-4111-8111-111111110150' and permission_key='completed_activity';
set local role authenticated;
select is(jsonb_array_length(public.get_home_circle()->'active'), 1, 'only the close friend appears, not the simple friend');
select is(public.get_home_circle()->'active'->0->>'name', 'Bo T.', 'the close friend is named briefly');
select ok(public.get_home_circle()->'active'->0->>'activity_label' is null, 'the sport follows its own permission');

reset role;
update public.sharing_presets set allowed=true
where owner_user_id='21111111-1111-4111-8111-111111110150' and permission_key='activity_type';
insert into public.support_requests(id,requester_user_id) values
 ('51111111-1111-4111-8111-111111110150','21111111-1111-4111-8111-111111110150');
insert into public.support_request_recipients(support_request_id,recipient_user_id) values
 ('51111111-1111-4111-8111-111111110150','11111111-1111-4111-8111-111111110150');
set local role authenticated;
select ok(public.get_home_circle()->'active'->0->>'activity_label' is not null, 'the sport shows once shared');
select is(public.get_home_circle()->'support'->0->>'name', 'Bo T.', 'an open Coup de mou reaches the home');
select lives_ok($q$select public.respond_support_request('51111111-1111-4111-8111-111111110150','boost_with_you')$q$, 'a ready-made boost answers it');
select is(public.get_home_circle()->'support', '[]'::jsonb, 'an answered request leaves the home');
select is(public.get_home_circle()->'words', '[]'::jsonb, 'the helper does not see their own answer as news');
select isnt(public.create_post('Bonjour','friends'), null, 'A publishes');

set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110150';
select is(public.get_home_circle()->'words'->0->>'name', 'Alix T.', 'the requester reads who answered');
select is(public.get_home_circle(now()+interval '1 minute')->'words', '[]'::jsonb, 'already seen answers do not come back');
select lives_ok($q$select public.react_to_post((public.get_feed()->0->>'id')::uuid,'steady')$q$, 'B reacts');
select lives_ok($q$select public.create_comment((public.get_feed()->0->>'id')::uuid,'Bravo')$q$, 'B comments');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
select is((public.get_home_circle()->>'new_reactions')::int, 1, 'the author sees the new reaction');
select is((public.get_home_circle()->>'new_comments')::int, 1, 'the author sees the new comment');

-- Notifications : une seule par publication et par jour, et seulement si c'est permis.
reset role;
select is((select count(*)::int from private.notification_jobs
  where user_id='11111111-1111-4111-8111-111111110150' and post_id is not null), 1, 'a reaction and a comment make one notification');
select is((select count(*)::int from private.notification_jobs
  where user_id='21111111-1111-4111-8111-111111110150' and category='encouragement_received'
    and support_request_id='51111111-1111-4111-8111-111111110150'), 1, 'an answered Coup de mou notifies the requester');
update private.notification_jobs set status='processing', claim_token='61111111-1111-4111-8111-111111110150'
where user_id='11111111-1111-4111-8111-111111110150' and post_id is not null;
select ok(private.cheer_still_valid(j.user_id,j.source_user_id,j.post_id,null), 'it can be sent')
from private.notification_jobs j where j.claim_token='61111111-1111-4111-8111-111111110150';
delete from public.comments; delete from public.post_reactions;
select set_config('request.jwt.claim.role','service_role',true);
select set_config('request.jwt.claims','{"role":"service_role"}',true);
select is(public.notification_job_still_deliverable(j.id,j.claim_token), false, 'nothing is sent once the gesture is withdrawn')
from private.notification_jobs j where j.claim_token='61111111-1111-4111-8111-111111110150';
select is((select last_error_code from private.notification_jobs
  where user_id='11111111-1111-4111-8111-111111110150' and post_id is not null), 'cheer_no_longer_valid', 'and the reason is kept');
select set_config('request.jwt.claims','',true);
select set_config('request.jwt.claim.role','authenticated',true);
insert into public.notification_person_preferences(user_id,source_user_id,category,enabled) values
 ('11111111-1111-4111-8111-111111110150','21111111-1111-4111-8111-111111110150','encouragement_received',false);
delete from private.notification_jobs;
set local role authenticated;
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110150';
select lives_ok($q$select public.create_comment((public.get_feed()->0->>'id')::uuid,'Encore')$q$, 'B comments again');
select lives_ok($q$select public.send_encouragement_idempotent('11111111-1111-4111-8111-111111110150','bravo',null,gen_random_uuid())$q$, 'B sends a Bravo');
reset role;
select is((select count(*)::int from private.notification_jobs), 0, 'a refused person never notifies');
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';

-- Photo de profil : soi et ses amis seulement.
select throws_ok($q$select * from public.profile_photos$q$, '42501', null, 'photos are not readable directly');
select throws_ok($q$select public.set_my_profile_photo('PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+')$q$, '23514', null, 'only a WebP image is accepted');
select throws_ok($q$select public.set_my_profile_photo('UklGR'||repeat('A',32000))$q$, '23514', null, 'a heavy image is refused');
select is(public.set_my_profile_photo('UklGR'||repeat('A',60)), true, 'A sets a photo');
select is((public.export_my_data()->'profile_photo'->>'image_webp_base64') like 'UklGR%', true, 'the export holds the photo');
set local request.jwt.claim.sub = '31111111-1111-4111-8111-111111110150';
select is((select count(*)::int from public.get_circle_photos()), 1, 'a friend sees it');
reset role;
update public.friendships set status='removed', ended_at=now()
where addressee_user_id='31111111-1111-4111-8111-111111110150';
set local role authenticated;
select is((select count(*)::int from public.get_circle_photos()), 0, 'someone who is not a friend does not');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
select is(public.set_my_profile_photo(null), false, 'A removes it');
select is((select count(*)::int from public.get_circle_photos()), 0, 'nothing is left');

-- Recherche par nom : seulement les personnes qui l'ont accepté.
reset role;
insert into auth.users(id,email) values ('71111111-1111-4111-8111-111111110150','hc_d@example.com');
insert into public.profiles(user_id,display_name) values ('71111111-1111-4111-8111-111111110150','Éloïse Du-Pré');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at) values
 ('71111111-1111-4111-8111-111111110150','21111111-1111-4111-8111-111111110150','accepted',now());
set local role authenticated;
select is((select count(*)::int from public.find_people('Éloïse')), 0, 'nobody is found by default');
select is((select count(*)::int from public.find_people()), 0, 'nor suggested by default');
select throws_ok($q$select public.request_friendship_found('71111111-1111-4111-8111-111111110150')$q$, 'P0002', null, 'nor requested without the handle');
select throws_ok($q$select * from public.name_search_consents$q$, '42501', null, 'consents are not readable directly');
set local request.jwt.claim.sub = '71111111-1111-4111-8111-111111110150';
select is(public.get_my_name_search(), false, 'nothing is accepted in advance');
select is(public.set_my_name_search(true), true, 'D accepts to be found');
select is(public.export_my_data()->>'name_search_accepted_at' is not null, true, 'the export holds the agreement');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
select is((select display_name||' '||mutual_friends||' '||relation from public.find_people('eloi')), 'Éloïse Du-Pré 1 none', 'accents and case do not matter');
select is((select count(*)::int from public.find_people('pre  ELO')), 1, 'words match in any order');
select is((select count(*)::int from public.find_people('loise')), 0, 'the middle of a word does not match');
select is((select count(*)::int from public.find_people('e')) + (select count(*)::int from public.find_people('%%')), 0, 'one letter or a wildcard lists nobody');
select is((select count(*)::int from public.find_people()), 1, 'a mutual friend makes a suggestion');
select is((public.request_friendship_found('71111111-1111-4111-8111-111111110150')).status::text, 'pending', 'A sends a request');
select is((select relation from public.find_people('eloise')), 'sent', 'the result says so');
select is((select count(*)::int from public.find_people()), 0, 'and the suggestion goes away');
set local request.jwt.claim.sub = '71111111-1111-4111-8111-111111110150';
select is((select count(*)::int from public.find_people('Alix')), 0, 'being asked does not make A findable');
select is(public.set_my_name_search(false), false, 'D changes their mind');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
select is((select count(*)::int from public.find_people('eloise')), 0, 'D is no longer found');
reset role;
insert into public.name_search_consents(user_id) values ('71111111-1111-4111-8111-111111110150');
insert into public.user_blocks(blocker_user_id,blocked_user_id) values ('71111111-1111-4111-8111-111111110150','11111111-1111-4111-8111-111111110150');
set local role authenticated;
select is((select count(*)::int from public.find_people('eloise')), 0, 'someone who blocked A is not found');
select throws_ok($q$select public.request_friendship_found('71111111-1111-4111-8111-111111110150')$q$, 'P0002', null, 'nor requested, without a hint');

-- « Je participe » ajoute la sortie à la Semaine-Type.
reset role;
delete from public.user_blocks;
create table public.zz_out(k text primary key, v uuid);
grant all on table public.zz_out to authenticated;
insert into public.activity_types(owner_user_id,label,is_system) values ('11111111-1111-4111-8111-111111110150','Slackline 150',false);
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
insert into public.zz_out select 'run', public.create_outing('Footing du midi','54329',3::smallint,'18:30',(select id from public.activity_types where canonical_key='running'),45::smallint,7);
insert into public.zz_out select 'own', public.create_outing('Slackline','54329',4::smallint,'10:00',(select id from public.activity_types where label='Slackline 150'),30::smallint);
select is(jsonb_array_length(public.get_my_routine()->'slots'), 2, 'the organizer has both outings in their week');
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110150';
select is(public.join_outing((select v from public.zz_out where k='run')), true, 'B joins and the week follows');
select is(public.get_my_routine()->'slots'->0->>'fixed_time', '18:30', 'at the time of the outing');
select is(public.get_my_routine()->'slots'->0->>'planned_distance_meters', '7000', 'with its distance');
select is(public.get_my_routine()->'slots'->0->>'company', null, 'and nobody answers « Avec qui ? » for B');
select is(public.join_outing((select v from public.zz_out where k='run')), true, 'joining twice is harmless');
select is(jsonb_array_length(public.get_my_routine()->'slots'), 1, 'and adds nothing');
select is(public.join_outing((select v from public.zz_out where k='own')), false, 'an activity private to the organizer cannot enter the week');
select is(public.leave_outing((select v from public.zz_out where k='run')), true, 'B leaves');
select is(jsonb_array_length(public.get_my_routine()->'slots'), 0, 'the week follows again');
reset role;
select is((select string_agg(change_type||':'||source,' ' order by id) from public.routine_events where user_id='21111111-1111-4111-8111-111111110150'), 'added:outing removed:outing', 'the journal says the outing did it');
select is((select count(*)::int from public.sessions s where s.user_id='21111111-1111-4111-8111-111111110150' and s.origin='planned'), 0, 'no session is left behind');
set local role authenticated;
select lives_ok($q$select public.join_outing((select v from public.zz_out where k='run'))$q$, 'B joins again');
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
select is(public.cancel_outing((select v from public.zz_out where k='run')), true, 'the organizer cancels');
select is(jsonb_array_length(public.get_my_routine()->'slots'), 1, 'it leaves the organizer''s week');
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110150';
select is(jsonb_array_length(public.get_my_routine()->'slots'), 1, 'B''s week is not changed for them');
select is(public.get_home_circle()->'cancelled_outings'->0->>'title', 'Footing du midi', 'the home page tells B');
select is(public.leave_outing((select v from public.zz_out where k='run'), true), true, 'B keeps the slot');
select is(jsonb_array_length(public.get_my_routine()->'slots') || ' ' || jsonb_array_length(public.get_home_circle()->'cancelled_outings'), '1 0', 'the slot stays and the message goes');
select lives_ok($q$select public.delete_my_routine_slot((public.get_my_routine()->'slots'->0->>'id')::uuid)$q$, 'B then removes the slot by hand');
select is(public.export_my_data()->'routine_events'->-1->>'source', 'manual', 'which is an ordinary change, and the export shows the origin');

-- Deux sorties au même moment partagent un créneau ; un créneau modifié devient celui de la personne.
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110150';
insert into public.zz_out select k, public.create_outing('Sortie '||k,'54329',5::smallint,'12:15',(select id from public.activity_types where canonical_key='running'),40::smallint) from (values ('one'),('two')) x(k);
set local request.jwt.claim.sub = '21111111-1111-4111-8111-111111110150';
select is((select bool_and(public.join_outing(v)) from public.zz_out where k in ('one','two')), true, 'B joins two outings at the same time');
select is(jsonb_array_length(public.get_my_routine()->'slots'), 1, 'they share one slot');
select lives_ok($q$select public.leave_outing((select v from public.zz_out where k='one'))$q$, 'B leaves the first');
select is(jsonb_array_length(public.get_my_routine()->'slots'), 1, 'the slot stays for the second');
select lives_ok($q$select public.save_my_routine_slot(id,activity_type_id,weekday,null,fixed_time,60,null,null,null)
  from jsonb_to_record(public.get_my_routine()->'slots'->0) as x(id uuid,activity_type_id uuid,weekday smallint,fixed_time time)$q$, 'B makes it longer by hand');
select lives_ok($q$select public.leave_outing((select v from public.zz_out where k='two'))$q$, 'B leaves the second');
select is(public.get_my_routine()->'slots'->0->>'planned_duration_minutes', '60', 'the customised slot is theirs');

select * from finish();
rollback;
