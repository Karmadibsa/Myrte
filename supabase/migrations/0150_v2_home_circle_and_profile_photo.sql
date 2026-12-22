begin;

-- Cercle sur l'accueil (CDC V2, sections 5.1, 8.5 et 9.2).

-- Trois réponses toutes prêtes à un Coup de mou, aux mots du CDC. Le préfixe les distingue des
-- encouragements ordinaires, proposés sans demande.
insert into public.social_reaction_catalog(key,label_fr,sort_order) values
  ('boost_short','Même 20 min en EF, ça compte !',110),
  ('boost_first_minutes','Lance juste les 5 premières minutes !',120),
  ('boost_with_you','Je suis avec toi. Tu peux aussi adapter la séance si tu en as besoin.',130);

-- Lecture seule. `p_since` vient de l'appareil : le serveur n'enregistre pas quand la personne
-- a ouvert le Cercle. Le partage de chaque ami est respecté séance par séance.
create function public.get_home_circle(p_since timestamptz default null)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  with me as (
    select
      p.user_id,
      coalesce(p.timezone,'Europe/Paris') as tz,
      (now() at time zone coalesce(p.timezone,'Europe/Paris'))::date as today,
      greatest(coalesce(p_since, now()-interval '1 day'), now()-interval '14 days') as since
    from public.profiles p
    where p.user_id=auth.uid()
  ),
  active as (
    select distinct on (s.user_id)
      s.user_id,
      private.display_short(s.user_id) as name,
      case when public.resolve_social_permission(s.user_id,me.user_id,s.id,'activity_type')
        then a.label end as activity_label,
      s.result_recorded_at
    from me
    join public.close_friend_flags c on c.friend_user_id=me.user_id and c.enabled
    join public.sessions s on s.user_id=c.owner_user_id
    join public.activity_types a on a.id=coalesce(s.actual_activity_type_id,s.activity_type_id)
    where private.are_friends(me.user_id,s.user_id)
      and s.result_status in (
        'completed_as_planned','completed_plus','completed_adapted','completed_spontaneous'
      )
      and coalesce(
        (s.actual_started_at at time zone me.tz)::date,
        s.planned_date,
        (s.result_recorded_at at time zone me.tz)::date
      )=me.today
      and public.resolve_social_permission(s.user_id,me.user_id,s.id,'completed_activity')
    order by s.user_id, s.result_recorded_at desc nulls last
  )
  select jsonb_build_object(
    'support', coalesce((
      select jsonb_agg(
        jsonb_build_object('id',sr.id,'name',private.display_short(sr.requester_user_id))
        order by sr.created_at desc
      )
      from public.support_request_recipients rr
      join public.support_requests sr on sr.id=rr.support_request_id
      where rr.recipient_user_id=me.user_id
        and rr.responded_at is null
        and sr.closed_at is null
        and sr.created_at>now()-interval '2 days'
        and private.are_friends(me.user_id,sr.requester_user_id)
    ),'[]'::jsonb),
    'answers', coalesce((
      select jsonb_agg(
        jsonb_build_object('name',private.display_short(rr.recipient_user_id),'label',r.label_fr)
        order by rr.responded_at desc
      )
      from public.support_requests sr
      join public.support_request_recipients rr on rr.support_request_id=sr.id
      join public.social_reaction_catalog r on r.key=rr.response_reaction_key
      where sr.requester_user_id=me.user_id
        and rr.responded_at>greatest(me.since,now()-interval '1 day')
        and private.are_friends(me.user_id,rr.recipient_user_id)
    ),'[]'::jsonb),
    'active', coalesce((
      select jsonb_agg(
        jsonb_build_object('user_id',x.user_id,'name',x.name,'activity_label',x.activity_label)
        order by x.result_recorded_at desc nulls last
      )
      from active x
    ),'[]'::jsonb),
    'new_comments', (
      select count(*)
      from public.comments c
      join public.posts p on p.id=c.post_id
      where p.author_user_id=me.user_id
        and c.author_user_id<>me.user_id
        and c.created_at>me.since
        and private.can_view_comment(me.user_id,c.id)
    ),
    'new_reactions', (
      select count(*)
      from public.post_reactions r
      join public.posts p on p.id=r.post_id
      where p.author_user_id=me.user_id
        and r.created_at>me.since
        and private.can_view_post(r.user_id,p.id)
    ),
    'requests', (
      select count(*) from public.friendships f
      where f.addressee_user_id=me.user_id and f.status='pending'
    ) + (
      select count(*) from public.close_friend_requests r where r.recipient_user_id=me.user_id
    )
  )
  from me;
$$;
revoke all on function public.get_home_circle(timestamptz) from public, anon, authenticated;
grant execute on function public.get_home_circle(timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- Photo de profil, facultative, vue des seuls amis (CDC V2, section 9.1).
-- Une vignette de quelques Ko tient dans la ligne : pas de fichier à part, donc rien à purger.
-- Elle disparaît avec le compte ou d'un geste.
-- ---------------------------------------------------------------------------
create table public.profile_photos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  -- WebP en base64 : « UklGR » est la signature RIFF, 32 000 caractères font 24 Ko.
  image_webp text not null,
  updated_at timestamptz not null default now(),
  constraint profile_photos_webp
    check (length(image_webp) between 40 and 32000 and image_webp ~ '^UklGR[A-Za-z0-9+/]+={0,2}$')
);
alter table public.profile_photos enable row level security;
revoke all on public.profile_photos from public, anon, authenticated;

-- null retire la photo.
create function public.set_my_profile_photo(p_image_webp text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_image_webp is null then
    delete from public.profile_photos where user_id = v_uid;
    return false;
  end if;
  insert into public.profile_photos(user_id, image_webp)
  values (v_uid, p_image_webp)
  on conflict (user_id) do update set image_webp = excluded.image_webp, updated_at = now();
  return true;
end;
$$;
revoke all on function public.set_my_profile_photo(text) from public, anon, authenticated;
grant execute on function public.set_my_profile_photo(text) to authenticated;

-- La mienne et celles de mes amis acceptés, personne d'autre.
create function public.get_circle_photos()
returns table(user_id uuid, image_webp text)
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p.user_id, p.image_webp
  from public.profile_photos p
  where auth.uid() is not null
    and (p.user_id = auth.uid() or private.are_friends(auth.uid(), p.user_id));
$$;
revoke all on function public.get_circle_photos() from public, anon, authenticated;
grant execute on function public.get_circle_photos() to authenticated;

do $patch$
declare
  v_old text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  v_new text;
begin
  v_new := regexp_replace(
    v_old,
    '(\n\s*)''blocked_users'',\s*coalesce\(\(',
    E'\\1''profile_photo'',(
      select jsonb_build_object(''image_webp_base64'',x.image_webp,''updated_at'',x.updated_at)
      from public.profile_photos x
      where x.user_id=v_user_id
    ),\\1''blocked_users'',coalesce(('
  );
  if v_new = v_old then
    raise exception 'export_my_data : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

commit;
