begin;

alter table public.friendships
  add constraint friendships_state_timestamps_consistent
  check (
    (status='pending' and responded_at is null and ended_at is null)
    or
    (status='accepted' and responded_at is not null and ended_at is null)
    or
    (status='declined' and responded_at is not null and ended_at is not null)
    or
    (status='removed' and ended_at is not null)
  );

alter table private.invite_tokens
  add constraint invite_tokens_expire_after_creation
  check (expires_at>created_at),
  add constraint invite_tokens_revoked_not_before_creation
  check (revoked_at is null or revoked_at>=created_at);

commit;
