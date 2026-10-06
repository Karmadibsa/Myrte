begin;

-- Profiles stay directly readable by their owner, but all writes go through
-- onboarding/settings RPCs so validation and change history cannot be bypassed.
grant select on public.profiles to authenticated;
revoke insert, update, delete on public.profiles from authenticated;

grant select on public.practice_profiles to authenticated;
revoke insert, update, delete on public.practice_profiles from authenticated;

-- Social relationship side effects live in RPCs. Direct writes could otherwise
-- create stale friendships/close-friend flags after a block or classify a user
-- outside the accepted-friendship workflow.
grant select on public.close_friend_flags to authenticated;
revoke insert, update, delete on public.close_friend_flags from authenticated;

grant select on public.user_blocks to authenticated;
revoke insert, update, delete on public.user_blocks from authenticated;

commit;
