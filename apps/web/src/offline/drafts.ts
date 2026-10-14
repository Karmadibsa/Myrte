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

export async function saveDraft(draft: Omit<LocalDraft, 'updatedAt'>) {
  await localDb.drafts.put({ ...draft, updatedAt: new Date().toISOString() });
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
  await localDb.transaction('rw', localDb.drafts, localDb.mutations, async () => {
    await localDb.drafts.clear();
    await localDb.mutations.clear();
  });
}
