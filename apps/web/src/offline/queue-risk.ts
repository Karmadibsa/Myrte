import type { OfflineMutation } from './drafts';

/** User-facing warning threshold only. The existing seven-day retention
 * policy is unchanged, and no extra data is retained by this module. */
export const OFFLINE_EXPIRY_WARNING_MS = 24 * 60 * 60 * 1000;

export type LocalQueueRisk = {
  unsyncedCount: number;
  conflictCount: number;
  expiringSoonCount: number;
  earliestExpiry: string | null;
};

/**
 * A summary only: no identifiers or free-text payloads may reach the status UI.
 * Distinguishes queued network work from records requiring user attention.
 */
export function summarizeLocalQueueRisk(
  rows: Pick<OfflineMutation, 'status' | 'expiresAt'>[],
  now = new Date(),
): LocalQueueRisk {
  const timestamp = now.getTime();
  let unsyncedCount = 0;
  let conflictCount = 0;
  let expiringSoonCount = 0;
  let earliest: number | null = null;

  for (const row of rows) {
    if (
      row.status !== 'pending' &&
      row.status !== 'syncing' &&
      row.status !== 'conflict' &&
      row.status !== 'failed'
    )
      continue;

    unsyncedCount += 1;
    if (row.status === 'conflict' || row.status === 'failed') conflictCount += 1;

    const end = Date.parse(row.expiresAt);
    if (!Number.isFinite(end)) continue;
    earliest = earliest === null ? end : Math.min(earliest, end);
    if (end <= timestamp + OFFLINE_EXPIRY_WARNING_MS) expiringSoonCount += 1;
  }

  return {
    unsyncedCount,
    conflictCount,
    expiringSoonCount,
    earliestExpiry: earliest === null ? null : new Date(earliest).toISOString(),
  };
}
