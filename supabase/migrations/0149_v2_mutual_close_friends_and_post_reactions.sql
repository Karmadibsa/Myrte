begin;

-- Cercle (CDC V2, sections 5.1 et 9.4).
--  1. Ami proche : un accord des deux personnes. `close_friend_flags` ne contient plus que des
--     paires acceptées, une ligne dans chaque sens. Tout ce qui lit cette table (publications,
--     partage, Coup de mou) suit donc l'accord sans changer.
--  2. Réactions prédéfinies sur une publication, une par personne.

-- ---------------------------------------------------------------------------
-- 1. Ami proche réciproque
-- ---------------------------------------------------------------------------
create table public.close_friend_requests (
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (requester_user_id, recipient_user_id),
  constraint close_friend_requests_not_self check (requester_user_id <> recipient_user_id)
);
create index close_friend_requests_recipient_idx
  on public.close_friend_requests(recipient_user_id);
alter table public.close_friend_requests enable row level security;
revoke all on public.close_friend_requests from public, anon, authenticated;

-- Un classement à sens unique avait été promis secret : il est effacé, pas transformé en demande.
delete from public.close_friend_flags f
where not f.enabled
   or not exists (
     select 1 from public.close_friend_flags r
     where r.owner_user_id = f.friend_user_id
       and r.friend_user_id = f.owner_user_id
       and r.enabled
   );

-- Vrai : la personne demande, ou accepte une demande reçue. Faux : elle retire sa demande,
-- refuse celle de l'autre ou met fin à l'accord, pour les deux.
-- Renvoie vrai seulement si l'accord existe à la sortie.
create or replace function public.set_close_friend(
  p_friend_user_id uuid,
  p_enabled boolean
)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_enabled is null then
    raise exception 'enabled_required' using errcode='23502';
  end if;
  if p_friend_user_id=v_user_id then
    raise exception 'cannot_configure_self' using errcode='23514';
  end if;

  perform private.lock_relationship_pair(v_user_id,p_friend_user_id);

  if not exists(
    select 1
    from public.friendships f
    where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_friend_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_friend_user_id)
      and f.status='accepted'
  ) then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;

  if exists(
    select 1
    from public.user_blocks b
    where (b.blocker_user_id=v_user_id and b.blocked_user_id=p_friend_user_id)
       or (b.blocker_user_id=p_friend_user_id and b.blocked_user_id=v_user_id)
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  if not p_enabled then
    perform private.clear_close_friends(v_user_id,p_friend_user_id);
    return false;
  end if;

  if exists(
    select 1 from public.close_friend_flags c
    where c.owner_user_id=v_user_id and c.friend_user_id=p_friend_user_id and c.enabled
  ) then
    return true;
  end if;

  if exists(
    select 1 from public.close_friend_requests r
    where r.requester_user_id=p_friend_user_id and r.recipient_user_id=v_user_id
  ) then
    perform private.clear_close_friends(v_user_id,p_friend_user_id);
    insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
    values (v_user_id,p_friend_user_id,true),(p_friend_user_id,v_user_id,true);
    return true;
  end if;

  insert into public.close_friend_requests(requester_user_id,recipient_user_id)
  values (v_user_id,p_friend_user_id)
  on conflict do nothing;
  return false;
end;
$$;

create function private.clear_close_friends(p_user_a uuid, p_user_b uuid)
returns void
language sql
security definer
set search_path = public, private
as $$
  delete from public.close_friend_flags
  where (owner_user_id=p_user_a and friend_user_id=p_user_b)
     or (owner_user_id=p_user_b and friend_user_id=p_user_a);
  delete from public.close_friend_requests
  where (requester_user_id=p_user_a and recipient_user_id=p_user_b)
     or (requester_user_id=p_user_b and recipient_user_id=p_user_a);
$$;

revoke all on function private.clear_close_friends(uuid,uuid) from public, anon, authenticated;
revoke all on function public.set_close_friend(uuid,boolean) from public, anon, authenticated;
grant execute on function public.set_close_friend(uuid,boolean) to authenticated;

-- Fin d'amitié ou blocage : aucune demande ne survit, quel que soit le chemin emprunté.
create function private.friendship_ended_clears_close_friends()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  perform private.clear_close_friends(old.requester_user_id,old.addressee_user_id);
  return null;
end;
$$;
revoke all on function private.friendship_ended_clears_close_friends()
  from public, anon, authenticated;

create trigger friendships_end_clears_close_friends
after update of status on public.friendships
for each row
when (old.status='accepted' and new.status<>'accepted')
execute function private.friendship_ended_clears_close_friends();

-- Demandes en attente du point de vue de l'appelant.
create function public.get_close_friend_requests()
returns table(other_user_id uuid, direction text, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select
    case when r.requester_user_id=auth.uid() then r.recipient_user_id else r.requester_user_id end,
    case when r.requester_user_id=auth.uid() then 'outgoing' else 'incoming' end,
    r.created_at
  from public.close_friend_requests r
  where auth.uid() in (r.requester_user_id,r.recipient_user_id)
  order by r.created_at desc;
$$;
revoke all on function public.get_close_friend_requests() from public, anon, authenticated;
grant execute on function public.get_close_friend_requests() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Réactions sur une publication
-- ---------------------------------------------------------------------------
create table public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction_key text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id),
  constraint post_reactions_key
    check (reaction_key in ('motivating','steady','well_adapted','milestone'))
);
create index post_reactions_user_idx on public.post_reactions(user_id);
alter table public.post_reactions enable row level security;
revoke all on public.post_reactions from public, anon, authenticated;

-- Une réaction par personne : une autre la remplace, null la retire.
create function public.react_to_post(p_post_id uuid, p_reaction_key text default null)
returns text
language plpgsql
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
  if exists (select 1 from public.posts p where p.id = p_post_id and p.author_user_id = v_uid) then
    raise exception 'cannot_react_to_own_post' using errcode = '23514';
  end if;
  if p_reaction_key is null then
    delete from public.post_reactions r where r.post_id = p_post_id and r.user_id = v_uid;
    return null;
  end if;
  insert into public.post_reactions(post_id, user_id, reaction_key)
  values (p_post_id, v_uid, p_reaction_key)
  on conflict (post_id, user_id)
  do update set reaction_key = excluded.reaction_key, created_at = now()
  where post_reactions.reaction_key <> excluded.reaction_key;
  return p_reaction_key;
end;
$$;
revoke all on function public.react_to_post(uuid,text) from public, anon, authenticated;
grant execute on function public.react_to_post(uuid,text) to authenticated;

-- Le fil donne les totaux et la réaction de l'appelant, jamais qui a réagi. La réaction d'une
-- personne qui n'a plus accès à la publication ne compte plus.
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
          where c.post_id = p.id and private.can_view_comment(v_uid, c.id)) as comment_count,
        coalesce((
          select jsonb_object_agg(t.reaction_key, t.total)
          from (
            select r.reaction_key, count(*) as total
            from public.post_reactions r
            where r.post_id = p.id and private.can_view_post(r.user_id, p.id)
            group by r.reaction_key
          ) t
        ), '{}'::jsonb) as reactions,
        (select r.reaction_key from public.post_reactions r
          where r.post_id = p.id and r.user_id = v_uid) as my_reaction
      from public.posts p
      where private.can_view_post(v_uid, p.id)
        and (p_before is null or p.created_at < p_before)
      order by p.created_at desc
      limit v_limit
    ) x
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.get_feed(integer,timestamptz) from public, anon, authenticated;
grant execute on function public.get_feed(integer,timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Export personnel : demandes envoyées et réactions données
-- ---------------------------------------------------------------------------
do $patch$
declare
  v_old text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  v_new text;
begin
  v_new := regexp_replace(
    v_old,
    '(\n\s*)''blocked_users'',\s*coalesce\(\(',
    E'\\1''close_friend_requests'',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          ''peer_display_name'',p.display_name,
          ''peer_social_handle'',p.social_handle,
          ''created_at'',x.created_at
        )
        order by x.created_at
      )
      from public.close_friend_requests x
      join public.profiles p on p.user_id=x.recipient_user_id
      where x.requester_user_id=v_user_id
    ),''[]''::jsonb),

    ''post_reactions'',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          ''post_id'',x.post_id,
          ''reaction_key'',x.reaction_key,
          ''created_at'',x.created_at
        )
        order by x.created_at
      )
      from public.post_reactions x
      where x.user_id=v_user_id
    ),''[]''::jsonb),\\1''blocked_users'',coalesce(('
  );
  if v_new = v_old then
    raise exception 'export_my_data : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

commit;
