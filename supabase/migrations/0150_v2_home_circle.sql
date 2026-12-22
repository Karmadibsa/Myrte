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
create or replace function public.get_home_circle(p_since timestamptz default null)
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

commit;
