/** Stable values allowed in local error fields. Never store raw SQL or URLs. */
export const offlineErrorCodes = [
  'network_error',
  'offline_mutation_replay_failed',
  'rpc_unconfirmed',
  'invalid_offline_payload',
  'conflict',
] as const;

export type OfflineErrorCode = (typeof offlineErrorCodes)[number];

export function normalizeStoredOfflineError(value: unknown): OfflineErrorCode | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  if (offlineErrorCodes.some((code) => code === value)) return value as OfflineErrorCode;
  // Preserve the user's ability to retry legacy network failures. The raw
  // legacy text is never passed through to the persisted record.
  if (/(?:failed to fetch|networkerror|network|load failed|fetcherror)/i.test(value)) {
    return 'network_error';
  }
  return 'offline_mutation_replay_failed';
}
