begin;

-- Modération et gestion de la plateforme depuis l'admin : demandes d'ami en
-- attente, invitations actives, encouragements, signaux d'activité inhabituelle,
-- annulation d'une demande ou d'une invitation, interrupteur des inscriptions à
-- l'étude. Aucune limite n'est imposée aux utilisateurs : l'admin observe et
-- peut agir. Identité affichée = code participant (P01…) ou pseudonyme court
-- dérivé (U-xxxxxx) ; jamais d'e-mail, de nom ni de handle. Pas de classement ni
-- de score. Chaque action est journalisée.
-- Seuils d'« activité inhabituelle » : hypothèses de départ (N6), modifiables.

create or replace function private.admin_actor_label(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select coalesce(
    (select sp.participant_code from private.study_participants sp where sp.user_id = p_user_id),
    case when exists(select 1 from auth.users u where u.id = p_user_id)
         then 'U-' || substr(md5(p_user_id::text), 1, 6) end,
    'compte supprimé'
  )
$$;
revoke all on function private.admin_actor_label(uuid) from public, anon, authenticated;

create or replace function public.admin_platform_activity()
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_result jsonb;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'platform_activity_viewed', 'platform');

  with req as (
    select requester_user_id as uid, count(*) n from public.friendships
    where created_at >= now() - interval '24 hours' group by 1
  ),
  enc as (
    select sender_user_id as uid, count(*) n from public.encouragements
    where created_at >= now() - interval '24 hours' group by 1
  ),
  inv as (
    select creator_user_id as uid, count(*) n from private.invite_tokens
    where created_at >= now() - interval '24 hours' group by 1
  ),
  actors as (
    select uid from req union select uid from enc union select uid from inv
  ),
  flagged as (
    select a.uid,
      coalesce(r.n, 0) as requests_24h,
      coalesce(e.n, 0) as encouragements_24h,
      coalesce(i.n, 0) as invites_24h,
      (coalesce(r.n, 0) > 20 or coalesce(e.n, 0) > 30 or coalesce(i.n, 0) > 10) as unusual
    from actors a
    left join req r on r.uid = a.uid
    left join enc e on e.uid = a.uid
    left join inv i on i.uid = a.uid
  )
  select jsonb_build_object(
    'enrollment_open', (select enrollment_open from private.study_settings),
    'max_participants', (select max_participants from private.study_settings),
    'participants', (select count(*) from private.study_participants where withdrawn_at is null),
    'friend_requests_pending', (select count(*) from public.friendships where status = 'pending'),
    'friend_requests_24h', (select count(*) from public.friendships where created_at >= now() - interval '24 hours'),
    'invites_active', (select count(*) from private.invite_tokens
                       where revoked_at is null and expires_at > now() and used_count < max_uses),
    'encouragements_24h', (select count(*) from public.encouragements where created_at >= now() - interval '24 hours'),
    'thresholds', jsonb_build_object('requests_24h', 20, 'encouragements_24h', 30, 'invites_24h', 10),
    'to_review', coalesce((
      select jsonb_agg(jsonb_build_object(
        'actor', private.admin_actor_label(f.uid),
        'requests_24h', f.requests_24h,
        'encouragements_24h', f.encouragements_24h,
        'invites_24h', f.invites_24h
      ) order by private.admin_actor_label(f.uid))
      from flagged f where f.unusual), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.admin_platform_activity() from public, anon;
grant execute on function public.admin_platform_activity() to authenticated;

create or replace function public.admin_list_pending_social(p_limit integer default 50)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 100 then
    raise exception 'invalid_limit' using errcode = '22023';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type)
  values (auth.uid(), 'platform_pending_social_viewed', 'platform');

  return jsonb_build_object(
    'friend_requests', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'created_at', f.created_at,
        'from', private.admin_actor_label(f.requester_user_id),
        'to', private.admin_actor_label(f.addressee_user_id)
      ) order by f.created_at desc)
      from (select * from public.friendships where status = 'pending'
            order by created_at desc limit p_limit) f), '[]'::jsonb),
    'invitations', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'created_at', t.created_at, 'expires_at', t.expires_at,
        'used_count', t.used_count, 'max_uses', t.max_uses,
        'creator', private.admin_actor_label(t.creator_user_id)
      ) order by t.created_at desc)
      from (select * from private.invite_tokens
            where revoked_at is null and expires_at > now() and used_count < max_uses
            order by created_at desc limit p_limit) t), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_list_pending_social(integer) from public, anon;
grant execute on function public.admin_list_pending_social(integer) to authenticated;

create or replace function public.admin_cancel_friend_request(p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_done integer;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  update public.friendships
     set status = 'removed', ended_at = now()
   where id = p_request_id and status = 'pending';
  get diagnostics v_done = row_count;
  if v_done = 0 then
    raise exception 'request_not_pending' using errcode = '22023';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type, target_id)
  values (auth.uid(), 'platform_friend_request_cancelled', 'friendship', p_request_id::text);
  return true;
end;
$$;
revoke all on function public.admin_cancel_friend_request(uuid) from public, anon;
grant execute on function public.admin_cancel_friend_request(uuid) to authenticated;

create or replace function public.admin_revoke_invitation(p_invitation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_done integer;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;

  update private.invite_tokens
     set revoked_at = greatest(now(), created_at)
   where id = p_invitation_id and revoked_at is null;
  get diagnostics v_done = row_count;
  if v_done = 0 then
    raise exception 'invitation_not_active' using errcode = '22023';
  end if;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type, target_id)
  values (auth.uid(), 'platform_invitation_revoked', 'invite_token', p_invitation_id::text);
  return true;
end;
$$;
revoke all on function public.admin_revoke_invitation(uuid) from public, anon;
grant execute on function public.admin_revoke_invitation(uuid) to authenticated;

create or replace function public.admin_set_enrollment_open(p_open boolean)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if p_open is null then
    raise exception 'invalid_enrollment_flag' using errcode = '22023';
  end if;

  update private.study_settings set enrollment_open = p_open, updated_at = now();

  insert into private.admin_audit_log(admin_user_id, action_type, target_type, metadata)
  values (auth.uid(), 'study_enrollment_toggled', 'study_settings',
          jsonb_build_object('enrollment_open', p_open));
  return p_open;
end;
$$;
revoke all on function public.admin_set_enrollment_open(boolean) from public, anon;
grant execute on function public.admin_set_enrollment_open(boolean) to authenticated;

commit;
