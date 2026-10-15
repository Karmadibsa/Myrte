import Dexie, { type EntityTable } from 'dexie';

export type DraftKind = 'planned_session' | 'session_result' | 'weekly_review' | 'onboarding';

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
  const draft = await localDb.drafts.get(id);
  if (draft?.userId === userId) await localDb.drafts.delete(id);
}

export async function clearUserDrafts(userId: string) {
  await localDb.drafts.where('userId').equals(userId).delete();
}

export async function clearExpiredLocalData(now = new Date()) {
  const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  await localDb.drafts.where('updatedAt').below(cutoff).delete();
  await localDb.mutations.where('expiresAt').belowOrEqual(now.toISOString()).delete();
}

export async function clearAllLocalData() {
  // Synchronously invalidate all draft writes scheduled before this purge.
  privacyEpoch += 1;
  await localDb.transaction('rw', localDb.drafts, localDb.mutations, async () => {
    await localDb.drafts.clear();
    await localDb.mutations.clear();
  });
}
