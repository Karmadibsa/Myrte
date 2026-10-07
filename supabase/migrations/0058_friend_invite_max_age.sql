begin;

create or replace function public.create_friend_invite(
  p_expires_hours integer default 168
)
returns table(token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public, private, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_token text;
  v_expires_at timestamptz;
begin
  if v_user_id is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if p_expires_hours < 1 or p_expires_hours > 168 then
    raise exception 'invalid_invite_expiry' using errcode='23514';
  end if;

  v_token := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  v_expires_at := now() + make_interval(hours => p_expires_hours);

  insert into private.invite_tokens(creator_user_id,token_hash,expires_at,max_uses)
  values(v_user_id,private.hash_invite_token(v_token),v_expires_at,1);

  return query select v_token,v_expires_at;
end;
$$;
revoke all on function public.create_friend_invite(integer) from public;
grant execute on function public.create_friend_invite(integer) to authenticated;

commit;
