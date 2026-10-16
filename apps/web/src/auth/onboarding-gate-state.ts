/** Auth route decisions are private account-scoped data. */
export type OnboardingState = 'loading' | 'pending' | 'complete' | 'error';

export type ScopedOnboardingState = {
  userId: string | null;
  phase: OnboardingState;
  error: string | null;
};

/**
 * Prevent a previous account's completed/pending gate from being rendered
 * while React schedules its next useEffect fetch.
 */
export function currentOnboardingGateState(
  stored: ScopedOnboardingState,
  userId: string | null,
): ScopedOnboardingState {
  return userId && stored.userId === userId
    ? stored
    : { userId, phase: 'loading', error: null };
}
