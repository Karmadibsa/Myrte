/**
 * A restored selection is part of the user's editable draft, even when its
 * activity was later hidden. Never silently substitute another activity:
 * doing so could change the payload under an existing idempotency UUID.
 */
export function initialSpontaneousActivityChoice<T extends {
  activityTypeId: string;
  potentiallySent?: boolean;
}>(
  current: T,
  available: ReadonlyArray<{ id: string }>,
): T {
  if (!available.length || current.activityTypeId || current.potentiallySent) return current;
  return { ...current, activityTypeId: available[0].id };
}
