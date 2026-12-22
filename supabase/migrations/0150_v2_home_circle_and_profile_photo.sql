begin;

-- Cercle sur l'accueil (CDC V2, sections 5.1, 8.5 et 9.2).

-- Trois réponses toutes prêtes à un Coup de mou, aux mots du CDC. Le préfixe les distingue des
-- encouragements ordinaires, proposés sans demande.
insert into public.social_reaction_catalog(key,label_fr,sort_order) values
  ('boost_short','Même 20 min en EF, ça compte !',110),
  ('boost_first_minutes','Lance juste les 5 premières minutes !',120),
  ('boost_with_you','Je suis avec toi. Tu peux aussi adapter la séance si tu en as besoin.',130);

-- Créneau de Semaine-Type ajouté par « Je participe » (voir la fin de cette migration).
alter table public.outing_participants
  add column slot_id uuid references public.routine_slots(id) on delete set null;
create index outing_participants_slot_idx on public.outing_participants(slot_id)
  where slot_id is not null;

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
    'words', coalesce((
      select jsonb_agg(
        jsonb_build_object('name',private.display_short(w.sender),'label',r.label_fr)
        order by w.at desc
      )
      from (
        select rr.recipient_user_id as sender, rr.response_reaction_key as key, rr.responded_at as at
        from public.support_requests sr
        join public.support_request_recipients rr on rr.support_request_id=sr.id
        where sr.requester_user_id=me.user_id
        union all
        select e.sender_user_id, e.quick_reaction_key, e.created_at
        from public.encouragements e
        where e.recipient_user_id=me.user_id
      ) w
      join public.social_reaction_catalog r on r.key=w.key
      where w.at>greatest(me.since,now()-interval '1 day')
        and private.are_friends(me.user_id,w.sender)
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
    -- Sortie annulée par son organisateur, encore dans ma Semaine-Type : à moi de décider.
    'cancelled_outings', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',o.id,'title',o.title,'weekday',o.weekday,
          'start_time',to_char(o.start_time,'HH24:MI')
        ) order by o.cancelled_at desc
      )
      from public.outing_participants op
      join public.outings o on o.id=op.outing_id
      where op.user_id=me.user_id and op.slot_id is not null and o.cancelled_at is not null
        and not exists(
          select 1 from public.outing_participants other
          join public.outings kept on kept.id=other.outing_id and kept.cancelled_at is null
          where other.slot_id=op.slot_id and other.user_id=me.user_id
        )
    ),'[]'::jsonb),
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

-- ---------------------------------------------------------------------------
-- Notifications (CDC V2, section 8.5) : commentaire, réaction et réponse à un Coup de mou.
-- Même réglage que les encouragements, donc même accord, mêmes heures calmes et même refus par
-- personne. Une seule par publication et par jour, dix minutes après le premier geste.
-- ---------------------------------------------------------------------------
alter table private.notification_jobs
  add column post_id uuid references public.posts(id) on delete cascade;
create index notification_jobs_post_idx on private.notification_jobs(post_id)
  where post_id is not null;

alter table private.notification_jobs drop constraint notification_jobs_social_shape;
alter table private.notification_jobs add constraint notification_jobs_social_shape check (
  (category<>'friendship_action' or (source_user_id is not null and friendship_id is not null))
  and (category<>'encouragement_received' or (
    source_user_id is not null
    and num_nonnulls(encouragement_id,post_id,support_request_id)=1
  ))
  and (category<>'support_request_received'
    or (source_user_id is not null and support_request_id is not null))
);

create function private.enqueue_cheer(
  p_recipient uuid, p_source uuid, p_post uuid, p_support uuid, p_due timestamptz, p_key text
)
returns void
language sql
security definer
set search_path = public, private
as $$
  insert into private.notification_jobs(
    user_id,category,source_user_id,post_id,support_request_id,due_at,idempotency_key
  )
  select p_recipient,'encouragement_received',p_source,p_post,p_support,p_due,p_key
  where p_recipient<>p_source
    and exists(
      select 1 from public.notification_preferences np
      where np.user_id=p_recipient and np.category='encouragement_received' and np.enabled
    )
    and not exists(
      select 1 from public.notification_person_preferences npp
      where npp.user_id=p_recipient and npp.source_user_id=p_source
        and npp.category='encouragement_received' and not npp.enabled
    )
  on conflict(idempotency_key) do nothing;
$$;
revoke all on function private.enqueue_cheer(uuid,uuid,uuid,uuid,timestamptz,text)
  from public, anon, authenticated;

create function private.notify_post_activity()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_source uuid := (to_jsonb(new)->>tg_argv[0])::uuid;
  v_author uuid;
begin
  select p.author_user_id into v_author from public.posts p where p.id=new.post_id;
  perform private.enqueue_cheer(
    v_author, v_source, new.post_id, null, now()+interval '10 minutes',
    'post:'||new.post_id||':'||(now() at time zone 'Europe/Paris')::date
  );
  return null;
end;
$$;
revoke all on function private.notify_post_activity() from public, anon, authenticated;

create trigger comments_notify_author after insert on public.comments
for each row execute function private.notify_post_activity('author_user_id');
create trigger post_reactions_notify_author after insert on public.post_reactions
for each row execute function private.notify_post_activity('user_id');

create function private.notify_support_answer()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  perform private.enqueue_cheer(
    (select sr.requester_user_id from public.support_requests sr where sr.id=new.support_request_id),
    new.recipient_user_id, null, new.support_request_id, now(),
    'support-answer:'||new.support_request_id||':'||new.recipient_user_id
  );
  return null;
end;
$$;
revoke all on function private.notify_support_answer() from public, anon, authenticated;

create trigger support_answers_notify_requester
after update of responded_at on public.support_request_recipients
for each row when (old.responded_at is null and new.responded_at is not null)
execute function private.notify_support_answer();

-- Dernière vérification avant l'envoi : le geste existe encore et la personne est toujours amie.
create function private.cheer_still_valid(p_user uuid, p_source uuid, p_post uuid, p_support uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select private.are_friends(p_user,p_source) and case
    when p_post is not null then
      exists(select 1 from public.comments c
        where c.post_id=p_post and c.author_user_id=p_source and private.can_view_comment(p_user,c.id))
      or exists(select 1 from public.post_reactions r
        where r.post_id=p_post and r.user_id=p_source)
    else exists(select 1 from public.support_request_recipients rr
      where rr.support_request_id=p_support and rr.recipient_user_id=p_source
        and rr.responded_at is not null)
  end;
$$;
revoke all on function private.cheer_still_valid(uuid,uuid,uuid,uuid)
  from public, anon, authenticated;

do $patch$
declare
  v_old text := pg_get_functiondef('public.notification_job_still_deliverable(uuid,uuid)'::regprocedure);
  v_new text;
begin
  v_new := regexp_replace(
    v_old,
    'if v_job\.category=''encouragement_received''\s+and not exists\(',
    'if v_job.category=''encouragement_received''
     and v_job.encouragement_id is null
     and not private.cheer_still_valid(
       v_job.user_id,v_job.source_user_id,v_job.post_id,v_job.support_request_id
     ) then
    update private.notification_jobs
    set status=''cancelled'',
        cancelled_at=now(),
        claim_token=null,
        claimed_at=null,
        last_error_code=''cheer_no_longer_valid''
    where id=v_job.id
      and claim_token=p_claim_token;
    return false;
  end if;

  if v_job.category=''encouragement_received''
     and v_job.encouragement_id is not null
     and not exists('
  );
  if v_new = v_old then
    raise exception 'notification_job_still_deliverable : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

-- ---------------------------------------------------------------------------
-- Recherche par nom et amis en commun (CDC V2, section 5.2), décision d'Axel du 22/12 : seules
-- les personnes qui l'ont accepté apparaissent. Rien n'est accepté d'avance et rien n'est gardé
-- de ce qui est cherché. Une ligne = un accord ; le retirer efface la ligne.
-- ---------------------------------------------------------------------------
create table public.name_search_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  accepted_at timestamptz not null default now()
);
alter table public.name_search_consents enable row level security;
revoke all on public.name_search_consents from public, anon, authenticated;

create function public.get_my_name_search()
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists(select 1 from public.name_search_consents c where c.user_id = auth.uid());
$$;
revoke all on function public.get_my_name_search() from public, anon, authenticated;
grant execute on function public.get_my_name_search() to authenticated;

create function public.set_my_name_search(p_accepted boolean)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if coalesce(p_accepted, false) then
    insert into public.name_search_consents(user_id) values (v_uid)
    on conflict (user_id) do nothing;
    return true;
  end if;
  delete from public.name_search_consents where user_id = v_uid;
  return false;
end;
$$;
revoke all on function public.set_my_name_search(boolean) from public, anon, authenticated;
grant execute on function public.set_my_name_search(boolean) to authenticated;

create function private.name_words(p_name text)
returns text[]
language sql
stable
set search_path = extensions, pg_catalog
as $$
  select array_remove(
    regexp_split_to_array(lower(extensions.unaccent(coalesce(p_name, ''))), '[^a-z0-9]+'), ''
  );
$$;
revoke all on function private.name_words(text) from public, anon, authenticated;

-- Avec un texte : chaque mot tapé doit commencer un mot du nom. Sans texte : les personnes avec
-- qui on a des amis en commun. On donne le nombre d'amis en commun, jamais leurs noms.
create function public.find_people(p_query text default null)
returns table(
  user_id uuid, display_name text, image_webp text, mutual_friends integer, relation text
)
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  with input as (
    select private.name_words(left(p_query, 60)) as words,
      nullif(trim(coalesce(p_query, '')), '') is null as suggest
  ),
  my_friends as (
    select case when f.requester_user_id = auth.uid()
      then f.addressee_user_id else f.requester_user_id end as id
    from public.friendships f
    where f.status = 'accepted' and auth.uid() in (f.requester_user_id, f.addressee_user_id)
  ),
  candidates as (
    select p.user_id, p.display_name,
      (select count(*)::integer from my_friends m where private.are_friends(m.id, p.user_id))
        as mutual,
      (select f.status::text || case when f.requester_user_id = auth.uid() then ':me' else '' end
       from public.friendships f
       where least(f.requester_user_id, f.addressee_user_id) = least(auth.uid(), p.user_id)
         and greatest(f.requester_user_id, f.addressee_user_id) = greatest(auth.uid(), p.user_id)
      ) as link
    from public.name_search_consents c
    join public.profiles p on p.user_id = c.user_id
    cross join input i
    where auth.uid() is not null
      and p.user_id <> auth.uid()
      and (i.suggest or (
        length(array_to_string(i.words, '')) >= 2
        and not exists(
          select 1 from unnest(i.words) q
          where not exists(
            select 1 from unnest(private.name_words(p.display_name)) n where starts_with(n, q)
          )
        )
      ))
      and not exists(
        select 1 from public.user_blocks b
        where (b.blocker_user_id = auth.uid() and b.blocked_user_id = p.user_id)
           or (b.blocker_user_id = p.user_id and b.blocked_user_id = auth.uid())
      )
  )
  select c.user_id, c.display_name, ph.image_webp, c.mutual,
    case
      when c.link like 'accepted%' then 'friend'
      when c.link = 'pending:me' then 'sent'
      when c.link = 'pending' then 'received'
      else 'none'
    end
  from candidates c
  cross join input i
  left join public.profile_photos ph on ph.user_id = c.user_id
  -- Une relation refusée ou terminée n'est jamais suggérée.
  where not i.suggest or (c.link is null and c.mutual > 0)
  order by c.mutual desc, c.display_name, c.user_id
  limit case when (select suggest from input) then 3 else 10 end;
$$;
revoke all on function public.find_people(text) from public, anon, authenticated;
grant execute on function public.find_people(text) to authenticated;

-- Le corps de la demande d'ami sert maintenant à deux portes : l'identifiant exact et la recherche.
create function private.request_friendship(v_user_id uuid, v_target_id uuid)
returns public.friendships
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_friendship public.friendships;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if v_target_id is null then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;
  if v_target_id=v_user_id then
    raise exception 'cannot_friend_self' using errcode='23514';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(
      least(v_user_id,v_target_id)::text || ':' ||
      greatest(v_user_id,v_target_id)::text,
      13
    )
  );

  if exists(
    select 1
    from public.user_blocks b
    where b.blocker_user_id=v_user_id
      and b.blocked_user_id=v_target_id
  ) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  if exists(
    select 1
    from public.user_blocks b
    where b.blocker_user_id=v_target_id
      and b.blocked_user_id=v_user_id
  ) then
    raise exception 'profile_not_found' using errcode='P0002';
  end if;

  select * into v_friendship
  from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,v_target_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,v_target_id)
  for update;

  if found then
    if v_friendship.status='accepted' then
      return v_friendship;
    elsif v_friendship.status<>'pending' then
      update public.friendships
      set requester_user_id=v_user_id,
          addressee_user_id=v_target_id,
          status='pending',
          responded_at=null,
          ended_at=null
      where id=v_friendship.id
      returning * into v_friendship;
    end if;
  else
    insert into public.friendships(requester_user_id,addressee_user_id,status)
    values(v_user_id,v_target_id,'pending')
    returning * into v_friendship;
  end if;

  if v_friendship.status='pending'
     and v_friendship.requester_user_id=v_user_id
     and exists(
       select 1 from public.notification_preferences np
       where np.user_id=v_friendship.addressee_user_id
         and np.category='friendship_action'
         and np.enabled
     ) then
    insert into private.notification_jobs(
      user_id,category,source_user_id,friendship_id,due_at,idempotency_key
    ) values (
      v_friendship.addressee_user_id,
      'friendship_action',
      v_friendship.requester_user_id,
      v_friendship.id,
      now(),
      'friendship-action:'||v_friendship.id::text||':'||v_friendship.updated_at::text
    )
    on conflict(idempotency_key) do nothing;
  end if;

  return v_friendship;
end;
$$;
revoke all on function private.request_friendship(uuid,uuid) from public, anon, authenticated;

create or replace function public.request_friendship_by_handle(p_social_handle text)
returns public.friendships
language sql
security definer
set search_path = public, private
as $$
  select private.request_friendship(auth.uid(), (
    select p.user_id from public.profiles p
    where lower(p.social_handle) = lower(trim(p_social_handle))
  ));
$$;

-- Seulement vers une personne qui accepte encore d'être trouvée au moment du geste.
create function public.request_friendship_found(p_user_id uuid)
returns public.friendships
language sql
security definer
set search_path = public, private
as $$
  select private.request_friendship(auth.uid(), (
    select c.user_id from public.name_search_consents c where c.user_id = p_user_id
  ));
$$;
revoke all on function public.request_friendship_found(uuid) from public, anon, authenticated;
grant execute on function public.request_friendship_found(uuid) to authenticated;

do $patch$
declare
  v_old text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  v_new text;
begin
  v_new := regexp_replace(
    v_old,
    '(\n\s*)''blocked_users'',\s*coalesce\(\(',
    E'\\1''name_search_accepted_at'',(
      select x.accepted_at from public.name_search_consents x where x.user_id=v_user_id
    ),\\1''blocked_users'',coalesce(('
  );
  if v_new = v_old then
    raise exception 'export_my_data : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

-- ---------------------------------------------------------------------------
-- « Je participe » ajoute la sortie à la Semaine-Type (CDC V2, section 5.3). Une sortie revient
-- chaque semaine au même jour et à la même heure : c'est un créneau à heure fixe. Les règles de
-- 0143 s'appliquent, donc une semaine commencée ne change pas.
-- ---------------------------------------------------------------------------
-- Vrai si la sortie est dans la semaine de la personne. « Avec qui ? » reste vide : c'est à elle
-- de le dire.
create function private.plan_outing(p_user uuid, p_outing uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_outing public.outings;
  v_slot uuid := gen_random_uuid();
begin
  select * into v_outing from public.outings o where o.id = p_outing;
  perform pg_advisory_xact_lock(hashtextextended('routine:' || p_user::text, 0));
  -- Déjà prévu : rien en double. Si le créneau vient d'une autre sortie, les deux le partagent.
  if exists(
    select 1 from public.routine_slots r
    where r.user_id = p_user and r.activity_type_id = v_outing.activity_type_id
      and r.weekday = v_outing.weekday and r.fixed_time = v_outing.start_time
  ) then
    update public.outing_participants op set slot_id = (
      select r.id from public.routine_slots r
      join public.outing_participants other on other.slot_id = r.id and other.user_id = p_user
      where r.user_id = p_user and r.activity_type_id = v_outing.activity_type_id
        and r.weekday = v_outing.weekday and r.fixed_time = v_outing.start_time
      limit 1
    )
    where op.outing_id = p_outing and op.user_id = p_user and op.slot_id is null;
    return true;
  end if;
  -- Semaine-Type pleine, ou activité créée par l'organisateur pour lui seul.
  if (select count(*) from public.routine_slots r where r.user_id = p_user) >= 14
     or not exists(
       select 1 from public.activity_types a
       where a.id = v_outing.activity_type_id and a.hidden_at is null
         and (a.is_system or a.owner_user_id = p_user)
     ) then
    return false;
  end if;
  perform public.save_my_routine_slot(
    v_slot, v_outing.activity_type_id, v_outing.weekday, null, v_outing.start_time,
    v_outing.duration_minutes, nullif(round(v_outing.distance_km * 1000)::integer, 0), null, null
  );
  -- Origine de la ligne (colonne de 0144) : l'étude ne la confond pas avec un ajustement.
  update public.routine_events e set source = 'outing'
  where e.user_id = p_user and e.slot_id = v_slot;
  update public.outing_participants op set slot_id = v_slot
  where op.outing_id = p_outing and op.user_id = p_user;
  return true;
end;
$$;
revoke all on function private.plan_outing(uuid,uuid) from public, anon, authenticated;

-- Retire le créneau, sauf si la personne l'a changé depuis (il est alors devenu le sien) ou si une
-- autre sortie rejointe l'utilise encore.
create function private.unplan_outing(p_user uuid, p_outing uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_slot uuid;
begin
  select r.id into v_slot
  from public.outing_participants op
  join public.routine_slots r on r.id = op.slot_id
  where op.outing_id = p_outing and op.user_id = p_user and r.user_id = p_user
    and not exists(
      select 1 from public.routine_events e
      where e.user_id = p_user and e.slot_id = r.id and e.source = 'manual'
    )
    and not exists(
      select 1 from public.outing_participants other
      join public.outings o on o.id = other.outing_id and o.cancelled_at is null
      where other.slot_id = r.id and other.user_id = p_user and other.outing_id <> p_outing
    );
  if v_slot is not null then
    perform public.delete_my_routine_slot(v_slot);
    update public.routine_events e set source = 'outing'
    where e.user_id = p_user and e.slot_id = v_slot and e.change_type = 'removed';
  end if;
end;
$$;
revoke all on function private.unplan_outing(uuid,uuid) from public, anon, authenticated;

create or replace function public.join_outing(p_outing_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not private.can_view_outing(v_uid, p_outing_id)
     or exists(select 1 from public.outings where id = p_outing_id and cancelled_at is not null) then
    raise exception 'outing_not_found' using errcode = 'P0002';
  end if;
  insert into public.outing_participants(outing_id, user_id) values (p_outing_id, v_uid)
  on conflict do nothing;
  return private.plan_outing(v_uid, p_outing_id);
end;
$$;
revoke all on function public.join_outing(uuid) from public, anon, authenticated;
grant execute on function public.join_outing(uuid) to authenticated;

-- p_keep_slot : ne plus participer, mais garder le créneau dans sa semaine.
drop function public.leave_outing(uuid);
create function public.leave_outing(p_outing_id uuid, p_keep_slot boolean default false)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not coalesce(p_keep_slot, false) then
    perform private.unplan_outing(v_uid, p_outing_id);
  end if;
  delete from public.outing_participants where outing_id = p_outing_id and user_id = v_uid;
  return found;
end;
$$;
revoke all on function public.leave_outing(uuid,boolean) from public, anon, authenticated;
grant execute on function public.leave_outing(uuid,boolean) to authenticated;

-- L'organisateur annule : le créneau quitte sa semaine. Celle des participants n'est pas changée
-- à leur place, l'accueil le leur propose.
create or replace function public.cancel_outing(p_outing_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  update public.outings set cancelled_at = coalesce(cancelled_at, now())
  where id = p_outing_id and organizer_user_id = v_uid;
  if not found then raise exception 'outing_not_found' using errcode = 'P0002'; end if;
  perform private.unplan_outing(v_uid, p_outing_id);
  update public.outing_participants set slot_id = null
  where outing_id = p_outing_id and user_id = v_uid;
  return true;
end;
$$;
revoke all on function public.cancel_outing(uuid) from public, anon, authenticated;
grant execute on function public.cancel_outing(uuid) to authenticated;

do $patch$
declare
  v_old text := pg_get_functiondef(
    'public.create_outing(text,text,smallint,time,uuid,smallint,numeric,boolean)'::regprocedure);
  v_new text;
begin
  v_new := replace(
    v_old,
    'insert into public.outing_participants(outing_id, user_id) values (v_id, v_uid);',
    'insert into public.outing_participants(outing_id, user_id) values (v_id, v_uid);
  perform private.plan_outing(v_uid, v_id);'
  );
  if v_new = v_old then
    raise exception 'create_outing : point d''insertion introuvable';
  end if;
  execute v_new;
end;
$patch$;

commit;
