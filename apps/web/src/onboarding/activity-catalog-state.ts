/** The activity catalog includes account-owned custom activity names. */
export type ScopedOnboardingActivityCatalog = {
  userId: string | null;
  status: 'loading' | 'ready' | 'error';
  activities: Array<{ id: string; label: string }>;
  error: string | null;
};

export function currentOnboardingActivityCatalog(
  stored: ScopedOnboardingActivityCatalog,
  userId: string | null,
): ScopedOnboardingActivityCatalog {
  return userId && stored.userId === userId
    ? stored
    : { userId, status: 'loading', activities: [], error: null };
}
