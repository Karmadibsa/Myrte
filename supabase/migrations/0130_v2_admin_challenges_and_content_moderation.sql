begin;

-- Admin : défis communautaires (création et suivi) et modération des posts et
-- commentaires (CDC V2 §5.3, §10.3 ; décision d'Axel, issue #12 : pas de plafond,
-- la modération se fait dans l'admin).
--
-- Défis communautaires : seule l'administration les crée (créateur nul, 0128).
-- Le suivi est collectif : séances cumulées et jauge, jamais de nom ni de classement.
--
-- Modération : l'admin ne voit jamais un contenu que son auteur a gardé pour lui
-- (post « privé », commentaire « privé pour l'auteur ») ni la photo elle-même.
-- Masquer est réversible (`hidden_at`) et journalisé sans copier le texte.
-- Identité affichée = code participant (P01…) ou pseudonyme court (U-xxxxxx).

create or replace function public.admin_create_community_challenge(
  p_title text, p_starts_on date, p_ends_on date, p_target_sessions integer
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_id uuid;
  v_title text := trim(coalesce(p_title, ''));
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if char_length(v_title) not between 3 and 80 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;
  if p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on
     or p_ends_on - p_starts_on > 92 then
    raise exception 'invalid_dates' using errcode = '22023';
  end if;
  if p_target_sessions is null or p_target_sessions not between 1 and 100000 then
    raise exception 'invalid_target' using errcode = '22023';
  end if;

  insert into public.challenges(creator_user_id, format, title, starts_on, ends_on, metric, mode,
                                target_sessions)
  values (null, 'community', v_title, p_starts_on, p_ends_on, 'sessions', 'coop', p_target_sessions)
  returning id into v_id;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type, target_id, metadata)
  values (auth.uid(), 'community_challenge_created', 'challenge', v_id,
          jsonb_build_object('starts_on', p_starts_on, 'ends_on', p_ends_on,
                             'target_sessions', p_target_sessions));
  return v_id;
end;
$$;

create or replace function public.admin_list_community_challenges()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_result jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_to_json(t)::jsonb order by t.starts_on desc, t.created_at desc), '[]'::jsonb)
    into v_result
  from (
    select c.id, c.title, c.starts_on, c.ends_on, c.target_sessions, c.created_at,
           c.cancelled_at is not null as cancelled,
           case when c.cancelled_at is not null then 'cancelled'
                when v_today < c.starts_on then 'upcoming'
                when v_today > c.ends_on then 'ended'
                else 'active' end as status,
           (select count(*) from public.challenge_participants cp
             where cp.challenge_id = c.id and cp.status = 'accepted')::integer as participants_count,
           s.total_sessions,
           least(110, round(s.total_sessions * 100.0 / c.target_sessions))::integer as collective_pct
    from public.challenges c
    cross join lateral (
      select coalesce(sum(private.challenge_actual(cp.user_id, c.starts_on, c.ends_on, 'sessions')), 0)::integer
             as total_sessions
      from public.challenge_participants cp
      where cp.challenge_id = c.id and cp.status = 'accepted'
    ) s
    where c.format = 'community'
  ) t;

  return jsonb_build_object('challenges', v_result);
end;
$$;

create or replace function public.admin_cancel_community_challenge(p_challenge_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  update public.challenges set cancelled_at = coalesce(cancelled_at, now())
  where id = p_challenge_id and format = 'community';
  if not found then
    raise exception 'challenge_not_found' using errcode = 'P0002';
  end if;
  insert into private.admin_audit_log(admin_user_id, action_type, target_type, target_id)
  values (auth.uid(), 'community_challenge_cancelled', 'challenge', p_challenge_id);
  return true;
end;
$$;

-- Pagination par curseur (date de création) : chaque liste a le sien, pour atteindre les
-- contenus plus anciens, masqués ou non.
create or replace function public.admin_list_social_content(
  p_limit integer default 50,
  p_posts_before timestamptz default null,
  p_comments_before timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_posts jsonb;
  v_posts_more boolean;
  v_comments jsonb;
  v_comments_more boolean;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  with page as (
    select * from public.posts
    where visibility <> 'private'
      and (p_posts_before is null or created_at < p_posts_before)
    order by created_at desc limit v_limit + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'author', private.admin_actor_label(p.author_user_id), 'body', p.body,
      'has_photo', p.photo_path is not null, 'visibility', p.visibility,
      'created_at', p.created_at, 'hidden', p.hidden_at is not null
    ) order by p.created_at desc) filter (where p.rn <= v_limit), '[]'::jsonb),
    coalesce(bool_or(p.rn > v_limit), false)
    into v_posts, v_posts_more
  from (select page.*, row_number() over (order by page.created_at desc) as rn from page) p;

  with page as (
    select c.* from public.comments c
    join public.posts p on p.id = c.post_id
    where not c.private_to_post_author and p.visibility <> 'private'
      and (p_comments_before is null or c.created_at < p_comments_before)
    order by c.created_at desc limit v_limit + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'post_id', c.post_id, 'author', private.admin_actor_label(c.author_user_id),
      'body', c.body, 'created_at', c.created_at, 'hidden', c.hidden_at is not null
    ) order by c.created_at desc) filter (where c.rn <= v_limit), '[]'::jsonb),
    coalesce(bool_or(c.rn > v_limit), false)
    into v_comments, v_comments_more
  from (select page.*, row_number() over (order by page.created_at desc) as rn from page) c;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'social_content_viewed', 'platform');

  return jsonb_build_object('posts', v_posts, 'posts_more', v_posts_more,
                            'comments', v_comments, 'comments_more', v_comments_more);
end;
$$;

create or replace function public.admin_set_content_hidden(
  p_kind text, p_id uuid, p_hidden boolean
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_hidden is null or p_kind not in ('post', 'comment') then
    raise exception 'invalid_content_kind' using errcode = '22023';
  end if;

  if p_kind = 'post' then
    update public.posts set hidden_at = case when p_hidden then coalesce(hidden_at, now()) end
    where id = p_id and visibility <> 'private';
  else
    update public.comments c set hidden_at = case when p_hidden then coalesce(c.hidden_at, now()) end
    from public.posts p
    where c.id = p_id and p.id = c.post_id and not c.private_to_post_author
      and p.visibility <> 'private';
  end if;
  if not found then
    raise exception 'content_not_found' using errcode = 'P0002';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type, target_id, metadata)
  values (auth.uid(), 'social_content_visibility_changed', p_kind, p_id,
          jsonb_build_object('hidden', p_hidden));
  return p_hidden;
end;
$$;

revoke all on function public.admin_create_community_challenge(text, date, date, integer) from public, anon;
grant execute on function public.admin_create_community_challenge(text, date, date, integer) to authenticated;
revoke all on function public.admin_list_community_challenges() from public, anon;
grant execute on function public.admin_list_community_challenges() to authenticated;
revoke all on function public.admin_cancel_community_challenge(uuid) from public, anon;
grant execute on function public.admin_cancel_community_challenge(uuid) to authenticated;
revoke all on function public.admin_list_social_content(integer, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_list_social_content(integer, timestamptz, timestamptz) to authenticated;
revoke all on function public.admin_set_content_hidden(text, uuid, boolean) from public, anon;
grant execute on function public.admin_set_content_hidden(text, uuid, boolean) to authenticated;

commit;
