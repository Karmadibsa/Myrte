import Dexie, { type EntityTable } from 'dexie';
import { normalizeStoredOfflineError } from './error-codes';

export type DraftKind = 'planned_session' | 'session_result' | 'weekly_review' | 'onboarding' | 'activity_catalog' | 'spontaneous_session' | 'session_edit';

export type LocalDraft = {
  id: string;
  userId: string;
  kind: DraftKind;
  entityId?: string;
  payload: unknown;
  updatedAt: string;
};

export type OfflineMutationKind = 'create_planned_session' | 'create_spontaneous_session' | 'record_session_result' | 'submit_weekly_review';
export type OfflineMutationStatus = 'pending' | 'syncing' | 'conflict' | 'failed';

export type OfflineMutation = {
  id: string;
  userId: string;
  kind: OfflineMutationKind;
  payload: unknown;
  status: OfflineMutationStatus;
  attemptCount: number;
  /** Random per-claim token to reject late responses after a stale reclaim. */
  claimToken?: string;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
};

class MyrteLocalDatabase extends Dexie {
  drafts!: EntityTable<LocalDraft, 'id'>;
  mutations!: EntityTable<OfflineMutation, 'id'>;

  constructor() {
    super('myrte-local');
    this.version(1).stores({
      drafts: 'id, userId, kind, entityId, updatedAt',
    });
    this.version(2).stores({
      drafts: 'id, userId, kind, entityId, updatedAt',
      mutations: 'id, userId, kind, status, createdAt, updatedAt, expiresAt',
    });
  }
}

export const localDb = new MyrteLocalDatabase();

// Prevent an in-flight same-tab save from recreating sensitive drafts after
// logout. A transaction started before the purge finishes before the purge;
// a queued transaction sees the changed epoch and does not write.
let privacyEpoch = 0;

// The payload carries no user ID, draft, credential or other private content.
// It only asks other tabs of the SAME Myrte origin to invalidate and purge
// IndexedDB after a sign-out or an account switch.
const PRIVACY_CHANNEL = 'myrte-local-purge-v1';
const privacyChannel = (() => {
  if (typeof window === 'undefined' || typeof window.BroadcastChannel !== 'function') return null;
  try {
    return new BroadcastChannel(PRIVACY_CHANNEL);
  } catch {
    // Browsers can disable inter-tab channels in restricted/private contexts.
    // The current tab's IndexedDB purge still runs normally.
    return null;
  }
})();

if (privacyChannel) {
  privacyChannel.onmessage = (event: MessageEvent<unknown>) => {
    if (event.data !== 'purge') return;
    // Remote actions never rebroadcast, avoiding an event storm.
    void clearAllLocalData(false).catch(() => {
      // Auth transitions in each tab must independently fail closed if their
      // own purge fails. No raw private error is logged here.
    });
  };
}

// Read before starting any asynchronous queue action. A logout invalidates
// queued work even when its IndexedDB transaction has not begun yet.
export function currentLocalPrivacyEpoch() {
  return privacyEpoch;
}

export async function saveDraft(draft: Omit<LocalDraft, 'updatedAt'>) {
  const epoch = privacyEpoch;
  await localDb.transaction('rw', localDb.drafts, async () => {
    if (epoch !== privacyEpoch) return;
    await localDb.drafts.put({ ...draft, updatedAt: new Date().toISOString() });
  });
}

export async function getDraft(id: string, userId: string) {
  const draft = await localDb.drafts.get(id);
  return draft?.userId === userId ? draft : undefined;
}

export async function removeDraft(id: string, userId: string) {
  await localDb.transaction('rw', localDb.drafts, async () => {
    const draft = await localDb.drafts.get(id);
    if (draft?.userId === userId) await localDb.drafts.delete(id);
  });
}

export async function clearUserDrafts(userId: string) {
  await localDb.drafts.where('userId').equals(userId).delete();
}

export async function clearExpiredLocalData(now = new Date()) {
  const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  await localDb.transaction('rw', localDb.drafts, localDb.mutations, async () => {
    await localDb.drafts.where('updatedAt').below(cutoff).delete();
    await localDb.mutations.where('expiresAt').belowOrEqual(now.toISOString()).delete();

    // A previous app version stored arbitrary server messages in lastError.
    // Remove those messages during normal cleanup, without discarding user
    // operations or changing their status/retry counters.
    const legacy = await localDb.mutations
      .filter((item) => item.lastError !== undefined
        && normalizeStoredOfflineError(item.lastError) !== item.lastError)
      .toArray();
    for (const item of legacy) {
      await localDb.mutations.update(item.id, {
        lastError: normalizeStoredOfflineError(item.lastError),
      });
    }
  });
}

export async function clearAllLocalData(announceToOtherTabs = true) {
  // Synchronously invalidate all draft writes and replay callbacks.
  privacyEpoch += 1;
  if (announceToOtherTabs) {
    try {
      privacyChannel?.postMessage('purge');
    } catch {
      // A closed channel cannot prevent local privacy cleanup.
    }
  }
  await localDb.transaction('rw', localDb.drafts, localDb.mutations, async () => {
    await localDb.drafts.clear();
    await localDb.mutations.clear();
  });
}
