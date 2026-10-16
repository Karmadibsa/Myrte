import {
  currentLocalPrivacyEpoch,
  isLocalPrivacyAvailable,
  localDb,
} from './drafts';

/**
 * Read permissions apply to direct Dexie consumers too, not only React
 * protected routes. A sign-out or remote purge invalidates in-flight reads.
 */
export function mayUseLocalQueueRead(
  startedEpoch: number,
  currentEpoch: number,
  privacyAvailable: boolean,
): boolean {
  return startedEpoch === currentEpoch && privacyAvailable;
}

export async function readOwnedLocalQueue(userId: string) {
  const epoch = currentLocalPrivacyEpoch();
  if (!userId || !isLocalPrivacyAvailable()) {
    throw new Error('local_queue_read_privacy_changed');
  }
  const rows = await localDb.mutations.where('userId').equals(userId).toArray();
  if (!mayUseLocalQueueRead(epoch, currentLocalPrivacyEpoch(), isLocalPrivacyAvailable())) {
    throw new Error('local_queue_read_privacy_changed');
  }
  return rows;
}
