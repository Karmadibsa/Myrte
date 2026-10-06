begin;

create table public.social_reaction_catalog (
  key text primary key,
  label_fr text not null,
  active boolean not null default true,
  sort_order smallint not null
);
alter table public.social_reaction_catalog enable row level security;
revoke all on public.social_reaction_catalog from anon, authenticated;
grant select on public.social_reaction_catalog to authenticated;
create policy social_reaction_catalog_authenticated_select on public.social_reaction_catalog
for select to authenticated using (true);

insert into public.social_reaction_catalog(key,label_fr,sort_order) values
  ('bravo','Bravo',10),
  ('courage','Courage',20),
  ('bien_joue','Bien joué',30);

alter table public.encouragements
  add constraint encouragements_reaction_fk foreign key (quick_reaction_key)
  references public.social_reaction_catalog(key) on delete restrict;

alter table public.support_request_recipients
  add constraint support_request_recipients_reaction_fk foreign key (response_reaction_key)
  references public.social_reaction_catalog(key) on delete restrict;

create or replace function public.request_friendship_by_handle(p_social_handle text)
returns public.friendships
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_id uuid;
  v_friendship public.friendships;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;

  select p.user_id into v_target_id
  from public.profiles p
  where lower(p.social_handle)=lower(trim(p_social_handle));

  if v_target_id is null then raise exception 'profile_not_found' using errcode='P0002'; end if;
  if v_target_id=v_user_id then raise exception 'cannot_friend_self' using errcode='23514'; end if;
  if exists(select 1 from public.user_blocks b where
      (b.blocker_user_id=v_user_id and b.blocked_user_id=v_target_id)
      or (b.blocker_user_id=v_target_id and b.blocked_user_id=v_user_id)) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;

  select * into v_friendship from public.friendships f
  where least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,v_target_id)
    and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,v_target_id)
  for update;

  if found then
    if v_friendship.status='accepted' or v_friendship.status='pending' then return v_friendship; end if;
    update public.friendships set
      requester_user_id=v_user_id,
      addressee_user_id=v_target_id,
      status='pending', responded_at=null, ended_at=null
    where id=v_friendship.id returning * into v_friendship;
  else
    insert into public.friendships(requester_user_id,addressee_user_id,status)
    values(v_user_id,v_target_id,'pending') returning * into v_friendship;
  end if;

  return v_friendship;
end;
$$;
revoke all on function public.request_friendship_by_handle(text) from public;
grant execute on function public.request_friendship_by_handle(text) to authenticated;

create or replace function public.respond_friendship(p_friendship_id uuid,p_accept boolean)
returns public.friendships
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_friendship public.friendships;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  update public.friendships set
    status=case when p_accept then 'accepted'::public.friendship_status else 'declined'::public.friendship_status end,
    responded_at=now(),
    ended_at=case when p_accept then null else now() end
  where id=p_friendship_id and addressee_user_id=v_user_id and status='pending'
  returning * into v_friendship;
  if not found then raise exception 'friendship_not_actionable' using errcode='P0002'; end if;
  return v_friendship;
end;
$$;
revoke all on function public.respond_friendship(uuid,boolean) from public;
grant execute on function public.respond_friendship(uuid,boolean) to authenticated;

create or replace function public.remove_friendship(p_friendship_id uuid)
returns public.friendships
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_friendship public.friendships;
  v_other_id uuid;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  select * into v_friendship from public.friendships
  where id=p_friendship_id and status in ('pending','accepted','declined')
    and v_user_id in (requester_user_id,addressee_user_id)
  for update;
  if not found then raise exception 'friendship_not_found' using errcode='P0002'; end if;
  v_other_id := case when v_friendship.requester_user_id=v_user_id then v_friendship.addressee_user_id else v_friendship.requester_user_id end;
  update public.friendships set status='removed',ended_at=now()
  where id=p_friendship_id returning * into v_friendship;
  delete from public.close_friend_flags where (owner_user_id=v_user_id and friend_user_id=v_other_id)
    or (owner_user_id=v_other_id and friend_user_id=v_user_id);
  return v_friendship;
end;
$$;
revoke all on function public.remove_friendship(uuid) from public;
grant execute on function public.remove_friendship(uuid) to authenticated;

create or replace function public.set_close_friend(p_friend_user_id uuid,p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if not exists(select 1 from public.friendships f where
      least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_friend_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_friend_user_id)
      and f.status='accepted') then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;
  insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
  values(v_user_id,p_friend_user_id,p_enabled)
  on conflict(owner_user_id,friend_user_id) do update set enabled=excluded.enabled;
  return p_enabled;
end;
$$;
revoke all on function public.set_close_friend(uuid,boolean) from public;
grant execute on function public.set_close_friend(uuid,boolean) to authenticated;

create or replace function public.block_user(p_target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if p_target_user_id=v_user_id then raise exception 'cannot_block_self' using errcode='23514'; end if;
  insert into public.user_blocks(blocker_user_id,blocked_user_id)
  values(v_user_id,p_target_user_id) on conflict do nothing;
  update public.friendships set status='removed',ended_at=now()
  where least(requester_user_id,addressee_user_id)=least(v_user_id,p_target_user_id)
    and greatest(requester_user_id,addressee_user_id)=greatest(v_user_id,p_target_user_id)
    and status <> 'removed';
  delete from public.close_friend_flags
  where (owner_user_id=v_user_id and friend_user_id=p_target_user_id)
     or (owner_user_id=p_target_user_id and friend_user_id=v_user_id);
  return true;
end;
$$;
revoke all on function public.block_user(uuid) from public;
grant execute on function public.block_user(uuid) to authenticated;

create or replace function public.unblock_user(p_target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  delete from public.user_blocks where blocker_user_id=v_user_id and blocked_user_id=p_target_user_id;
  return found;
end;
$$;
revoke all on function public.unblock_user(uuid) from public;
grant execute on function public.unblock_user(uuid) to authenticated;

create or replace function public.send_encouragement(
  p_recipient_user_id uuid,
  p_reaction_key text,
  p_session_id uuid default null
)
returns public.encouragements
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item public.encouragements;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if not exists(select 1 from public.social_reaction_catalog r where r.key=p_reaction_key and r.active) then
    raise exception 'invalid_reaction' using errcode='23514';
  end if;
  if not exists(select 1 from public.friendships f where
      least(f.requester_user_id,f.addressee_user_id)=least(v_user_id,p_recipient_user_id)
      and greatest(f.requester_user_id,f.addressee_user_id)=greatest(v_user_id,p_recipient_user_id)
      and f.status='accepted') then
    raise exception 'accepted_friendship_required' using errcode='23514';
  end if;
  if exists(select 1 from public.user_blocks b where
      (b.blocker_user_id=v_user_id and b.blocked_user_id=p_recipient_user_id)
      or (b.blocker_user_id=p_recipient_user_id and b.blocked_user_id=v_user_id)) then
    raise exception 'relationship_blocked' using errcode='42501';
  end if;
  if p_session_id is not null and not public.resolve_social_permission(p_recipient_user_id,v_user_id,p_session_id,'completed_activity') then
    raise exception 'session_not_visible' using errcode='42501';
  end if;
  insert into public.encouragements(sender_user_id,recipient_user_id,session_id,quick_reaction_key)
  values(v_user_id,p_recipient_user_id,p_session_id,p_reaction_key)
  returning * into v_item;
  return v_item;
end;
$$;
revoke all on function public.send_encouragement(uuid,text,uuid) from public;
grant execute on function public.send_encouragement(uuid,text,uuid) to authenticated;

commit;
