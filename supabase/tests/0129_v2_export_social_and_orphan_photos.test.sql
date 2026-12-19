begin;
select plan(11);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110129','exp_a@example.com'),
 ('b1111111-1111-4111-8111-111111110129','exp_b@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110129','Axel Momper','exp_a_129'),
 ('b1111111-1111-4111-8111-111111110129','Prisca Martin','exp_b_129');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
values ('a1111111-1111-4111-8111-111111110129','b1111111-1111-4111-8111-111111110129','accepted',now());
insert into public.posts(id,author_user_id,body) values ('d1111111-1111-4111-8111-111111110129','a1111111-1111-4111-8111-111111110129','Mon post');
insert into public.comments(post_id,author_user_id,body,private_to_post_author)
values ('d1111111-1111-4111-8111-111111110129','b1111111-1111-4111-8111-111111110129','Mot privé',true);
insert into public.social_preferences(user_id,comment_mode) values ('a1111111-1111-4111-8111-111111110129','cloisonne');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110129';
select is(public.export_my_data()->>'export_version','myrte-user-export-v5','export keeps its schema version');
select is(jsonb_array_length(public.export_my_data()->'posts'), 1, 'export holds my posts');
select is(jsonb_array_length(public.export_my_data()->'comments'), 0, 'export holds only comments I wrote');
select is(public.export_my_data()->'social_preferences'->>'comment_mode','cloisonne','export holds my comment mode');
select is(jsonb_array_length(public.export_my_data()->'challenge_participations'), 0, 'export has an (empty) challenge list');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110129';
select is(jsonb_array_length(public.export_my_data()->'comments'), 1, 'the commenter exports their own private comment');
select is(jsonb_array_length(public.export_my_data()->'posts'), 0, 'a friend does not export someone else post');

-- Photos orphelines
reset role;
insert into storage.objects(bucket_id,name,owner,metadata,created_at) values
 ('post-photos','a1111111-1111-4111-8111-111111110129/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01.webp','a1111111-1111-4111-8111-111111110129','{}', now() - interval '2 days'),
 ('post-photos','a1111111-1111-4111-8111-111111110129/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02.webp','a1111111-1111-4111-8111-111111110129','{}', now() - interval '2 days'),
 ('post-photos','a1111111-1111-4111-8111-111111110129/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03.webp','a1111111-1111-4111-8111-111111110129','{}', now());
update public.posts set photo_path='a1111111-1111-4111-8111-111111110129/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02.webp' where id='d1111111-1111-4111-8111-111111110129';
set local role service_role;
select is((select array_agg(name) from public.list_orphan_post_photos()), array['a1111111-1111-4111-8111-111111110129/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01.webp'], 'only old unattached photos are listed');
select is((select count(*)::int from public.list_orphan_post_photos(interval '3 days')), 0, 'a longer grace period lists nothing');
reset role;
set local role authenticated;
select throws_ok($q$select * from public.list_orphan_post_photos()$q$,'42501',null,'users cannot list orphan photos');
set local role anon;
select throws_ok($q$select * from public.list_orphan_post_photos()$q$,'42501',null,'anon cannot list orphan photos');

select * from finish();
rollback;
