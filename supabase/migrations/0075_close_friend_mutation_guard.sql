begin;

grant select on public.close_friend_flags to authenticated;
revoke insert, update, delete on public.close_friend_flags from authenticated;

commit;
