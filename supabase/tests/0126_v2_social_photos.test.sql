begin;
select plan(28);

-- Nécessite le stockage (présent dans `supabase start` complet).
insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110126','ph_a@example.com'),
 ('b1111111-1111-4111-8111-111111110126','ph_p@example.com'),
 ('c1111111-1111-4111-8111-111111110126','ph_s@example.com');
insert into public.profiles(user_id,display_name,social_handle) values
 ('a1111111-1111-4111-8111-111111110126','Axel Momper','ph_a_126'),
 ('b1111111-1111-4111-8111-111111110126','Prisca Martin','ph_p_126'),
 ('c1111111-1111-4111-8111-111111110126','Sam Etranger','ph_s_126');
insert into public.friendships(requester_user_id,addressee_user_id,status,responded_at)
values ('a1111111-1111-4111-8111-111111110126','b1111111-1111-4111-8111-111111110126','accepted',now());

create table public.zz_ids(k text primary key, v uuid);
grant all on table public.zz_ids to authenticated;

-- 1. Bucket
select is((select public from storage.buckets where id='post-photos'), false, 'bucket is private');
select is((select file_size_limit from storage.buckets where id='post-photos'), 102400::bigint, 'bucket limit is 100 KB');
select is((select allowed_mime_types from storage.buckets where id='post-photos'), array['image/webp'], 'bucket accepts WebP only');

-- 2. Fichiers téléversés par le « stockage » (insérés en administrateur)
insert into storage.objects(bucket_id,name,owner,metadata) values
 ('post-photos','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp','a1111111-1111-4111-8111-111111110126','{"mimetype":"image/webp","size":80000}'),
 ('post-photos','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2.webp','a1111111-1111-4111-8111-111111110126','{"mimetype":"image/webp","size":90000}'),
 ('post-photos','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3.webp','a1111111-1111-4111-8111-111111110126','{"mimetype":"image/jpeg","size":50000}'),
 ('post-photos','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4.webp','a1111111-1111-4111-8111-111111110126','{"mimetype":"image/webp","size":102401}'),
 ('post-photos','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5.webp','a1111111-1111-4111-8111-111111110126','{"mimetype":"image/webp","size":60000}'),
 ('post-photos','b1111111-1111-4111-8111-111111110126/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1.webp','b1111111-1111-4111-8111-111111110126','{"mimetype":"image/webp","size":1000}');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110126';

-- 3. Politique d'écriture du stockage
select lives_ok($q$insert into storage.objects(bucket_id,name,owner,metadata) values ('post-photos','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9.webp',auth.uid(),'{}')$q$,'owner uploads in own folder');
select throws_ok($q$insert into storage.objects(bucket_id,name,owner,metadata) values ('post-photos','b1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8.webp',auth.uid(),'{}')$q$,'42501',null,'cannot upload into someone else folder');
select throws_ok($q$insert into storage.objects(bucket_id,name,owner,metadata) values ('post-photos','a1111111-1111-4111-8111-111111110126/photo.png',auth.uid(),'{}')$q$,'42501',null,'path must be <uid>/<uuid>.webp');
select throws_ok($q$insert into storage.objects(bucket_id,name,owner,metadata) values ('post-photos','a1111111-1111-4111-8111-111111110126/sub/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa7.webp',auth.uid(),'{}')$q$,'42501',null,'no nested folders');

-- 4. Validation à la création
select throws_ok($q$select public.create_post('x','friends','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa00.webp')$q$,'P0002',null,'photo not uploaded is refused');
select throws_ok($q$select public.create_post('x','friends','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3.webp')$q$,'22023',null,'non-WebP photo is refused');
select throws_ok($q$select public.create_post('x','friends','a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4.webp')$q$,'22001',null,'photo over 100 KB is refused');
select throws_ok($q$select public.create_post('x','friends','b1111111-1111-4111-8111-111111110126/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1.webp')$q$,'22023',null,'someone else photo cannot be attached');
select throws_ok($q$select public.create_post('x','friends','../etc/passwd')$q$,'22023',null,'malformed path is refused');
select throws_ok($q$select public.create_post('','friends')$q$,'22023',null,'empty post without photo is refused');
insert into public.zz_ids select 'p1', public.create_post('Sortie au lac', 'friends', 'a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp');
insert into public.zz_ids select 'p2', public.create_post('', 'friends', 'a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2.webp');
select is((select count(*)::int from public.posts where photo_path is not null), 2, 'posts with a photo exist (photo-only post allowed)');

-- 5. Lecture des fichiers : suit la visibilité du post
select is((select count(*)::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp'), 1, 'owner reads own photo');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110126';
select is((select count(*)::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp'), 1, 'a friend reads the photo of a visible post (signed URL allowed)');
select is((select count(*)::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3.webp'), 0, 'a file attached to no post stays private');
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110126';
select is((select count(*)::int from storage.objects where bucket_id='post-photos'), 0, 'a stranger reads nothing');

reset role;
update public.posts set visibility='private' where id=(select v from public.zz_ids where k='p1');
set local role authenticated;
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110126';
select is((select count(*)::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp'), 0, 'private post: the friend loses the photo');
reset role;
update public.posts set visibility='friends' where id=(select v from public.zz_ids where k='p1');
insert into public.user_blocks(blocker_user_id,blocked_user_id) values ('a1111111-1111-4111-8111-111111110126','b1111111-1111-4111-8111-111111110126');
set local role authenticated;
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110126';
select is((select count(*)::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp'), 0, 'blocked: the photo is no longer readable');
reset role;
delete from public.user_blocks;
set local role authenticated;

-- 6. Suppression : propriétaire seulement ; pas d'écrasement
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110126';
delete from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp';
update storage.objects set name = name where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp';
reset role;
select is((select count(*)::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp'), 1, 'a friend cannot delete someone else photo');
set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110126';
update storage.objects set metadata = '{"size":1}' where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp';
reset role;
select is((select (metadata->>'size')::int from storage.objects where name like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp'), 80000, 'a photo cannot be overwritten (no UPDATE policy)');
set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110126';

-- 7. Remplacer / retirer la photo en un clic
select is(public.set_post_photo((select v from public.zz_ids where k='p1'),'a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5.webp'), 'a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1.webp', 'set_post_photo returns the previous path') ;
select throws_ok($q$select public.remove_post_photo((select v from public.zz_ids where k='p2'))$q$,'22023',null,'a photo-only post keeps its photo (would be empty)');
select is(public.remove_post_photo((select v from public.zz_ids where k='p1')), 'a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5.webp', 'remove_post_photo returns the path to delete');
select is((select photo_path from public.posts where id=(select v from public.zz_ids where k='p1')), null, 'photo is detached from the post');
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110126';
select throws_ok($q$select public.set_post_photo((select v from public.zz_ids where k='p1'),'b1111111-1111-4111-8111-111111110126/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1.webp')$q$,'P0002',null,'only the author can set a photo');
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110126';
select is(public.delete_post((select v from public.zz_ids where k='p2')), 'a1111111-1111-4111-8111-111111110126/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2.webp', 'delete_post returns the photo path to remove');

select * from finish();
rollback;
