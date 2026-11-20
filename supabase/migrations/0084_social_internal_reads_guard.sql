begin;

revoke select on public.close_friend_flags from authenticated;
revoke select on public.user_blocks from authenticated;
revoke select on public.session_sharing_overrides from authenticated;

commit;
