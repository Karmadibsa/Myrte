begin;

-- Social V2, lot D (phase 3.1) : posts libres et commentaires (CDC V2 §5.1, §10.3).
--
-- Principes :
--  * Les écritures passent uniquement par des RPC (security definer) ; les rôles
--    applicatifs n'ont que SELECT, filtré par RLS.
--  * Visibilité d'un post : lui seul (« privé »), ses amis, ou ses amis proches ★.
--    Un blocage ou le retrait d'une amitié coupe tout, dans les deux sens.
--  * Commentaires : mode « salon » (défaut) ou « cloisonné », choisi par l'auteur
--    du post ; commentaire « privé pour l'auteur » (lisible par son auteur et
--    l'auteur du post seulement). Un lecteur voit « Prénom + Initiale » et jamais
--    l'identifiant d'un auteur de commentaire qui n'est pas son ami.
--  * Aucun plafond ni limitation de débit ici (décision d'Axel, issue #12) : la
--    modération se fait dans l'admin. `hidden_at` permet à l'admin de masquer un
--    contenu sans le supprimer.

create type public.post_visibility as enum ('friends', 'close_friends', 'private');

create table public.social_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  comment_mode text not null default 'salon' check (comment_mode in ('salon', 'cloisonne')),
  updated_at timestamptz not null default now()
);
create trigger social_preferences_set_updated_at before update on public.social_preferences
for each row execute function public.set_updated_at();

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  visibility public.post_visibility not null default 'friends',
  photo_path text check (photo_path is null or char_length(photo_path) between 3 and 300),
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  constraint posts_not_empty check (char_length(trim(body)) > 0 or photo_path is not null)
);
create index posts_author_created_idx on public.posts (author_user_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  private_to_post_author boolean not null default false,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index comments_post_created_idx on public.comments (post_id, created_at);
create index comments_author_idx on public.comments (author_user_id);

-- ---------------------------------------------------------------------------
-- Aides de visibilité (schéma private, jamais appelables par les clients)
-- ---------------------------------------------------------------------------

create or replace function private.users_blocked(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists(
    select 1 from public.user_blocks b
    where (b.blocker_user_id = p_a and b.blocked_user_id = p_b)
       or (b.blocker_user_id = p_b and b.blocked_user_id = p_a)
  )
$$;

create or replace function private.are_friends(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p_a is not null and p_b is not null and p_a <> p_b
    and exists(
      select 1 from public.friendships f
      where f.status = 'accepted'
        and least(f.requester_user_id, f.addressee_user_id) = least(p_a, p_b)
        and greatest(f.requester_user_id, f.addressee_user_id) = greatest(p_a, p_b)
    )
    and not private.users_blocked(p_a, p_b)
$$;

-- « Prénom + Initiale » : Prisca Martin -> « Prisca M. ».
create or replace function private.display_short(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case
    when w is null or cardinality(w) = 0 then 'Membre'
    when cardinality(w) = 1 then w[1]
    else w[1] || ' ' || upper(left(w[cardinality(w)], 1)) || '.'
  end
  from (
    select regexp_split_to_array(trim(p.display_name), '\s+') as w
    from public.profiles p where p.user_id = p_user_id
  ) s
$$;

create or replace function private.can_view_post(p_viewer uuid, p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p_viewer is not null and exists(
    select 1 from public.posts p
    where p.id = p_post_id
      and (
        p.author_user_id = p_viewer
        or (
          p.hidden_at is null
          and p.visibility <> 'private'
          and private.are_friends(p_viewer, p.author_user_id)
          and (
            p.visibility = 'friends'
            or exists(
              select 1 from public.close_friend_flags c
              where c.owner_user_id = p.author_user_id
                and c.friend_user_id = p_viewer
                and c.enabled
            )
          )
        )
      )
  )
$$;

create or replace function private.can_view_comment(p_viewer uuid, p_comment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p_viewer is not null and exists(
    select 1
    from public.comments c
    join public.posts p on p.id = c.post_id
    where c.id = p_comment_id
      and private.can_view_post(p_viewer, p.id)
      and (
        c.author_user_id = p_viewer
        or (
          c.hidden_at is null
          and not private.users_blocked(p_viewer, c.author_user_id)
          -- l'auteur du commentaire doit lui-même pouvoir encore voir le post :
          -- retrait d'amitié, blocage ou changement de visibilité masquent son mot
          and (c.author_user_id = p.author_user_id or private.can_view_post(c.author_user_id, p.id))
          and (
            p_viewer = p.author_user_id
            or (
              not c.private_to_post_author
              and (
                c.author_user_id = p.author_user_id
                or coalesce((select sp.comment_mode from public.social_preferences sp
                             where sp.user_id = p.author_user_id), 'salon') = 'salon'
                or private.are_friends(p_viewer, c.author_user_id)
              )
            )
          )
        )
      )
  )
$$;

revoke all on function private.users_blocked(uuid, uuid) from public, anon, authenticated;
revoke all on function private.are_friends(uuid, uuid) from public, anon, authenticated;
revoke all on function private.display_short(uuid) from public, anon, authenticated;
revoke all on function private.can_view_post(uuid, uuid) from public, anon, authenticated;
revoke all on function private.can_view_comment(uuid, uuid) from public, anon, authenticated;

-- Enveloppes pour les politiques RLS : elles n'évaluent que le point de vue de
-- l'appelant (auth.uid()), donc ne révèlent rien sur un tiers.
create or replace function public.viewer_can_see_post(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$ select private.can_view_post(auth.uid(), p_post_id) $$;

create or replace function public.viewer_can_see_comment(p_comment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$ select private.can_view_comment(auth.uid(), p_comment_id) $$;

revoke all on function public.viewer_can_see_post(uuid) from public, anon, authenticated;
revoke all on function public.viewer_can_see_comment(uuid) from public, anon, authenticated;
grant execute on function public.viewer_can_see_post(uuid) to authenticated;
grant execute on function public.viewer_can_see_comment(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS : lecture filtrée, écriture uniquement par RPC
-- ---------------------------------------------------------------------------

alter table public.social_preferences enable row level security;
alter table public.social_preferences force row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;

revoke all on table public.social_preferences, public.posts, public.comments from public, anon, authenticated;
grant select on table public.social_preferences, public.posts to authenticated;
-- Commentaires : l'identifiant de l'auteur n'est jamais lisible en direct (un
-- commentateur non ami doit rester non cliquable) ; il n'est donné que par
-- get_post_comments, qui le masque pour les non-amis.
grant select (id, post_id, body, private_to_post_author, created_at, edited_at)
  on table public.comments to authenticated;

create policy social_preferences_owner_select on public.social_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy posts_visible_select on public.posts
  for select to authenticated using (public.viewer_can_see_post(id));
create policy comments_visible_select on public.comments
  for select to authenticated using (public.viewer_can_see_comment(id));

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

create or replace function public.set_comment_mode(p_mode text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_mode is null or p_mode not in ('salon', 'cloisonne') then
    raise exception 'invalid_comment_mode' using errcode = '22023';
  end if;
  insert into public.social_preferences(user_id, comment_mode) values (v_uid, p_mode)
  on conflict (user_id) do update set comment_mode = excluded.comment_mode;
  return p_mode;
end;
$$;

create or replace function public.create_post(
  p_body text,
  p_visibility public.post_visibility default 'friends'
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
  if char_length(v_body) = 0 then raise exception 'post_body_required' using errcode = '22023'; end if;
  if char_length(v_body) > 2000 then raise exception 'post_body_too_long' using errcode = '22001'; end if;
  insert into public.posts(author_user_id, body, visibility)
  values (v_uid, v_body, coalesce(p_visibility, 'friends'))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.update_post(
  p_post_id uuid,
  p_body text default null,
  p_visibility public.post_visibility default null
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_body text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.author_user_id <> v_uid then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  v_body := case when p_body is null then v_post.body else trim(p_body) end;
  if char_length(v_body) > 2000 then raise exception 'post_body_too_long' using errcode = '22001'; end if;
  if char_length(v_body) = 0 and v_post.photo_path is null then
    raise exception 'post_body_required' using errcode = '22023';
  end if;
  update public.posts set
    body = v_body,
    visibility = coalesce(p_visibility, v_post.visibility),
    edited_at = case when v_body is distinct from v_post.body then now() else v_post.edited_at end
  where id = p_post_id;
  return true;
end;
$$;

-- Retourne le chemin de la photo à retirer du stockage (le client la supprime).
create or replace function public.delete_post(p_post_id uuid)
returns text
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_path text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  delete from public.posts where id = p_post_id and author_user_id = v_uid returning photo_path into v_path;
  if not found then raise exception 'post_not_found' using errcode = 'P0002'; end if;
  return v_path;
end;
$$;

create or replace function public.create_comment(
  p_post_id uuid,
  p_body text,
  p_private_to_post_author boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_author uuid;
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if char_length(v_body) = 0 then raise exception 'comment_body_required' using errcode = '22023'; end if;
  if char_length(v_body) > 1000 then raise exception 'comment_body_too_long' using errcode = '22001'; end if;
  if not private.can_view_post(v_uid, p_post_id) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  select author_user_id into v_author from public.posts where id = p_post_id;
  if coalesce(p_private_to_post_author, false) and v_author = v_uid then
    raise exception 'private_comment_on_own_post' using errcode = '23514';
  end if;
  insert into public.comments(post_id, author_user_id, body, private_to_post_author)
  values (p_post_id, v_uid, v_body, coalesce(p_private_to_post_author, false))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.update_comment(p_comment_id uuid, p_body text)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_post uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if char_length(v_body) = 0 then raise exception 'comment_body_required' using errcode = '22023'; end if;
  if char_length(v_body) > 1000 then raise exception 'comment_body_too_long' using errcode = '22001'; end if;
  select post_id into v_post from public.comments where id = p_comment_id and author_user_id = v_uid for update;
  if not found or not private.can_view_post(v_uid, v_post) then
    raise exception 'comment_not_found' using errcode = 'P0002';
  end if;
  update public.comments set body = v_body, edited_at = now() where id = p_comment_id;
  return true;
end;
$$;

-- Suppression par l'auteur du commentaire ou par l'auteur du post.
create or replace function public.delete_comment(p_comment_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  delete from public.comments c
  using public.posts p
  where c.id = p_comment_id and p.id = c.post_id
    and (c.author_user_id = v_uid or p.author_user_id = v_uid);
  if not found then raise exception 'comment_not_found' using errcode = 'P0002'; end if;
  return true;
end;
$$;

-- Fil des posts visibles, pagination par date (15 par défaut).
create or replace function public.get_feed(p_limit integer default 15, p_before timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_limit integer := greatest(1, least(coalesce(p_limit, 15), 50));
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return coalesce((
    select jsonb_agg(row_to_json(x)::jsonb order by x.created_at desc)
    from (
      select
        p.id,
        p.author_user_id,
        private.display_short(p.author_user_id) as author_display,
        p.author_user_id = v_uid as is_mine,
        p.body,
        case when p.author_user_id = v_uid then p.visibility::text end as visibility,
        p.photo_path,
        p.created_at,
        p.edited_at,
        (select count(*) from public.comments c
          where c.post_id = p.id and private.can_view_comment(v_uid, c.id)) as comment_count
      from public.posts p
      where private.can_view_post(v_uid, p.id)
        and (p_before is null or p.created_at < p_before)
      order by p.created_at desc
      limit v_limit
    ) x
  ), '[]'::jsonb);
end;
$$;

-- Commentaires visibles d'un post. L'identifiant d'un auteur n'est donné que s'il
-- est l'appelant ou son ami : un non-ami n'est jamais cliquable.
create or replace function public.get_post_comments(p_post_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not private.can_view_post(v_uid, p_post_id) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(x)::jsonb order by x.created_at)
    from (
      select
        c.id,
        case when c.author_user_id = v_uid or private.are_friends(v_uid, c.author_user_id)
             then c.author_user_id end as author_user_id,
        private.display_short(c.author_user_id) as author_display,
        c.author_user_id = v_uid as is_mine,
        c.author_user_id = p.author_user_id as is_post_author,
        c.private_to_post_author,
        c.body,
        c.created_at,
        c.edited_at
      from public.comments c
      join public.posts p on p.id = c.post_id
      where c.post_id = p_post_id and private.can_view_comment(v_uid, c.id)
    ) x
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.set_comment_mode(text) from public, anon, authenticated;
grant execute on function public.set_comment_mode(text) to authenticated;
revoke all on function public.create_post(text,public.post_visibility) from public, anon, authenticated;
grant execute on function public.create_post(text,public.post_visibility) to authenticated;
revoke all on function public.update_post(uuid,text,public.post_visibility) from public, anon, authenticated;
grant execute on function public.update_post(uuid,text,public.post_visibility) to authenticated;
revoke all on function public.delete_post(uuid) from public, anon, authenticated;
grant execute on function public.delete_post(uuid) to authenticated;
revoke all on function public.create_comment(uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.create_comment(uuid,text,boolean) to authenticated;
revoke all on function public.update_comment(uuid,text) from public, anon, authenticated;
grant execute on function public.update_comment(uuid,text) to authenticated;
revoke all on function public.delete_comment(uuid) from public, anon, authenticated;
grant execute on function public.delete_comment(uuid) to authenticated;
revoke all on function public.get_feed(integer,timestamptz) from public, anon, authenticated;
grant execute on function public.get_feed(integer,timestamptz) to authenticated;
revoke all on function public.get_post_comments(uuid) from public, anon, authenticated;
grant execute on function public.get_post_comments(uuid) to authenticated;

commit;
