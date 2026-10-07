begin;

grant select on public.user_blocks to authenticated;
revoke insert, update, delete on public.user_blocks from authenticated;

commit;
