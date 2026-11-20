import { requireAdminSummary } from '../auth/admin-read-payload';

export type AdminParticipantLookup<T> = {
  participantCode: string | null;
  phase: 'loading' | 'ready' | 'error';
  value: T | null;
  error: string | null;
};

/**
 * React Router may reuse the same page component when the route parameter
 * changes. Render a neutral loading state until the matching request ends.
 * A previous participant's summary must never appear under another code.
 */
export function currentParticipantLookup<T>(
  participantCode: string | undefined,
  lookup: AdminParticipantLookup<T>,
): AdminParticipantLookup<T> {
  if (!participantCode || lookup.participantCode !== participantCode) {
    return {
      participantCode: participantCode ?? null,
      phase: participantCode ? 'loading' : 'error',
      value: null,
      error: participantCode ? null : 'Participant non précisé.',
    };
  }
  if (lookup.phase !== 'ready') return { ...lookup, value: null };
  return lookup;
}

/** An unexpected receipt code is not a valid detail for this route. */
export function requireMatchingParticipantSummary<T extends { participant_code: string }>(
  requestedCode: string,
  data: unknown,
): T | null {
  if (!requestedCode) throw new Error('admin_participant_code_required');
  const row = requireAdminSummary<T>(data);
  if (row && row.participant_code !== requestedCode) {
    throw new Error('admin_participant_receipt_mismatch');
  }
  return row;
}
