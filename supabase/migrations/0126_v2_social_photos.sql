begin;

-- Social V2, lot D (phase 3.2) : photos des posts (CDC V2 §5.2, §10.3).
--
-- Bucket privé « post-photos », un seul format (WebP), 100 Ko maximum par fichier
-- (la compression à 1080 px se fait côté navigateur ; ce plafond est la limite dure
-- côté serveur). Les lecteurs n'obtiennent jamais d'URL publique : ils demandent une
-- URL signée, que le stockage n'accorde que si la politique de lecture ci-dessous
-- passe, c'est-à-dire si le lecteur a le droit de voir le post qui porte la photo.
-- Chemin imposé : <uuid de l'auteur>/<uuid>.webp. Une photo ne s'écrase pas (pas de
-- politique UPDATE) et se supprime en un clic par son propriétaire.
--
-- Le projet local réduit peut ne pas démarrer le stockage : tout ce qui touche au
-- schéma storage est donc conditionnel, les RPC et les tables restent utilisables.

create or replace function private.valid_post_photo_path(p_uid uuid, p_path text)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select p_path ~ ('^' || p_uid::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$')
$$;
revoke all on function private.valid_post_photo_path(uuid, text) from public, anon, authenticated;

-- Vérifie que le fichier existe vraiment dans le bucket, en WebP et ≤ 100 Ko.
create or replace function private.assert_post_photo(p_uid uuid, p_path text)
returns void
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_meta jsonb;
begin
  if p_path is null or not private.valid_post_photo_path(p_uid, p_path) then
    raise exception 'invalid_photo_path' using errcode = '22023';
  end if;
  if to_regclass('storage.objects') is null then
    raise exception 'storage_unavailable' using errcode = '55000';
  end if;
  execute 'select metadata from storage.objects where bucket_id = $1 and name = $2'
    into v_meta using 'post-photos', p_path;
  if v_meta is null then
    raise exception 'photo_not_uploaded' using errcode = 'P0002';
  end if;
  if coalesce(v_meta ->> 'mimetype', '') <> 'image/webp' then
    raise exception 'photo_must_be_webp' using errcode = '22023';
  end if;
  if coalesce((v_meta ->> 'size')::bigint, 0) > 102400 then
    raise exception 'photo_too_large' using errcode = '22001';
  end if;
end;
$$;
revoke all on function private.assert_post_photo(uuid, text) from public, anon, authenticated;

-- Remplace create_post (0125) pour accepter une photo déjà téléversée.
drop function public.create_post(text, public.post_visibility);
create or replace function public.create_post(
  p_body text,
  p_visibility public.post_visibility default 'friends',
  p_photo_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if char_length(v_body) > 2000 then raise exception 'post_body_too_long' using errcode = '22001'; end if;
  if p_photo_path is not null then
    perform private.assert_post_photo(v_uid, p_photo_path);
  elsif char_length(v_body) = 0 then
    raise exception 'post_body_required' using errcode = '22023';
  end if;
  insert into public.posts(author_user_id, body, visibility, photo_path)
  values (v_uid, v_body, coalesce(p_visibility, 'friends'), p_photo_path)
  returning id into v_id;
  return v_id;
end;
$$;

-- Ajoute ou remplace la photo d'un post ; retourne l'ancien chemin (à supprimer
-- du stockage par le client) ou null.
create or replace function public.set_post_photo(p_post_id uuid, p_photo_path text)
returns text
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_old text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  perform private.assert_post_photo(v_uid, p_photo_path);
  select photo_path into v_old from public.posts
  where id = p_post_id and author_user_id = v_uid for update;
  if not found then raise exception 'post_not_found' using errcode = 'P0002'; end if;
  update public.posts set photo_path = p_photo_path where id = p_post_id;
  return v_old;
end;
$$;

-- Retire la photo en un clic ; retourne le chemin à supprimer du stockage.
create or replace function public.remove_post_photo(p_post_id uuid)
returns text
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into v_post from public.posts where id = p_post_id and author_user_id = v_uid for update;
  if not found then raise exception 'post_not_found' using errcode = 'P0002'; end if;
  if char_length(trim(v_post.body)) = 0 then
    raise exception 'post_body_required' using errcode = '22023';
  end if;
  update public.posts set photo_path = null where id = p_post_id;
  return v_post.photo_path;
end;
$$;

-- Enveloppe pour la politique de lecture du stockage : seul le point de vue de
-- l'appelant est évalué.
create or replace function public.viewer_can_see_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select exists(
    select 1 from public.posts p
    where p.photo_path = p_path and private.can_view_post(auth.uid(), p.id)
  )
$$;

revoke all on function public.create_post(text,public.post_visibility,text) from public, anon, authenticated;
grant execute on function public.create_post(text,public.post_visibility,text) to authenticated;
revoke all on function public.set_post_photo(uuid,text) from public, anon, authenticated;
grant execute on function public.set_post_photo(uuid,text) to authenticated;
revoke all on function public.remove_post_photo(uuid) from public, anon, authenticated;
grant execute on function public.remove_post_photo(uuid) to authenticated;
revoke all on function public.viewer_can_see_photo(text) from public, anon, authenticated;
grant execute on function public.viewer_can_see_photo(text) to authenticated;

do $$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage absent : bucket post-photos non créé (projet local réduit)';
    return;
  end if;

  insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
  values ('post-photos', 'post-photos', false, 102400, array['image/webp'])
  on conflict (id) do update
    set public = false, file_size_limit = 102400, allowed_mime_types = array['image/webp'];

  execute 'drop policy if exists post_photos_insert_own on storage.objects';
  execute 'drop policy if exists post_photos_select_visible on storage.objects';
  execute 'drop policy if exists post_photos_delete_own on storage.objects';

  execute $p$
    create policy post_photos_insert_own on storage.objects for insert to authenticated
    with check (
      bucket_id = 'post-photos'
      and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$')
    )$p$;
  execute $p$
    create policy post_photos_select_visible on storage.objects for select to authenticated
    using (
      bucket_id = 'post-photos'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or public.viewer_can_see_photo(name)
      )
    )$p$;
  execute $p$
    create policy post_photos_delete_own on storage.objects for delete to authenticated
    using (
      bucket_id = 'post-photos'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )$p$;
end $$;

commit;
