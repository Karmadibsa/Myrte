begin;

alter table private.study_actions
  add constraint study_actions_completed_at_matches_status
  check (
    (status='completed' and completed_at is not null)
    or
    (status<>'completed' and completed_at is null)
  );

alter table private.study_participants
  add constraint study_participants_consent_not_before_enrollment
  check (
    consent_verified_at is null
    or consent_verified_at>=enrolled_at
  ),
  add constraint study_participants_withdrawal_not_before_enrollment
  check (
    withdrawn_at is null
    or withdrawn_at>=enrolled_at
  ),
  add constraint study_participants_completion_not_before_enrollment
  check (
    study_completed_at is null
    or study_completed_at>=enrolled_at
  ),
  add constraint study_participants_completion_not_after_withdrawal
  check (
    withdrawn_at is null
    or study_completed_at is null
    or study_completed_at<=withdrawn_at
  );

commit;
