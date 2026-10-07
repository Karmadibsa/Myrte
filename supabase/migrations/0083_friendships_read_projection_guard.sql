begin;

-- Relationship rows expose both internal user UUIDs and transition timestamps.
-- Browser flows already use get_circle_relationships(), so keep the raw table
-- server-side/RPC-only.
revoke select on public.friendships from authenticated;

commit;
