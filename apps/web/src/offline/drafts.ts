import Dexie, { type EntityTable } from 'dexie';
import { normalizeStoredOfflineError } from './error-codes';
import { isDraftOperationResultCurrent, mayReplaceDraft, type DraftWriteOutcome } from './draft-concurrency';
import { advanceRemotePrivacyPurge, canAccessLocalPrivacy, type RemotePrivacyPurgePhase, type RemotePrivacyPurgeState } from './privacy-purge-state';
import { isPrivacyCleanupLocked, persistPrivacyCleanupLock } from './privacy-cleanup-lock';
import { notifyLocalQueueChanged } from './queue-events';
import { announcePrivacyPurge, isRemotePrivacyPurgePulse } from './privacy-purge-signal';
import { quarantineUncertainReplay, requiresLegacyFailedNetworkReview, requiresUncertainReplayReview } from './uncertain-replay';

/** Seven days after the last update. The deletion policy is unchanged. */
export const LOCAL_DRAFT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export type DraftKind = 'planned_session' | 'session_result' | 'weekly_review' | 'onboarding' | 'activity_catalog' | 'spontaneous_session' | 'session_edit';

export type LocalDraft = {
  id: string;
  userId: string;
  kind: DraftKind;
  entityId?: string;
  payload: unknown;
  updatedAt: string;
  /** Unpredictable token for atomic optimistic concurrency between tabs. */
  revisionToken?: string;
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
  /** True once the queue has claimed a request for possible server dispatch. */
  dispatchAttempted?: boolean;
  /** The person explicitly saved the original payload after a lost RPC response. */
  uncertainServerOutcome?: boolean;
  /** Random per-claim token to reject late responses after a stale reclaim. */
  claimToken?: string;
  /** Opaque optimistic revision for retry/discard buttons across tabs. */
  actionRevision?: string;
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

/**
 * AuthProvider observes only this fixed event and state; no account ID,
 * free text, error message or operation content crosses the channel.
 */
export const LOCAL_PRIVACY_PURGE_EVENT = 'myrte:remote-privacy-purge';
let remotePrivacyPurgeState: RemotePrivacyPurgeState = { pending: 0, failed: false };

export function getRemotePrivacyPurgeState(): RemotePrivacyPurgeState {
  return remotePrivacyPurgeState;
}

/** Privacy guard applies to direct IndexedDB reads/writes, not just React UI. */
export function isLocalPrivacyAvailable(): boolean {
  return canAccessLocalPrivacy(remotePrivacyPurgeState, isPrivacyCleanupLocked());
}

export function assertLocalPrivacyAvailable(): void {
  if (!isLocalPrivacyAvailable()) throw new Error('local_privacy_cleanup_required');
}

function notifyRemotePrivacyPurge(phase: RemotePrivacyPurgePhase) {
  // The provider may be unmounted (navigation, Suspense, fatal render).
  // Persist the failure here, before dispatching the UI notification.
  if (phase === 'failed') persistPrivacyCleanupLock();
  remotePrivacyPurgeState = advanceRemotePrivacyPurge(remotePrivacyPurgeState, phase);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOCAL_PRIVACY_PURGE_EVENT));
  }
}

let remotePurgeInFlight = false;

function receiveRemotePrivacyPurge() {
  // Both BroadcastChannel and StorageEvent may announce the SAME cleanup.
  // Sharing one in-flight purge avoids overlapping IndexedDB transactions and
  // mismatched pending/complete events. Later independent purges still work.
  if (remotePurgeInFlight) return;
  remotePurgeInFlight = true;

  // Suspend another tab before attempting deletion. Never rebroadcast the
  // received signal; an IndexedDB failure must block the recipient's UI.
  notifyRemotePrivacyPurge('start');
  // The remote request is best effort: a failure is durable and never
  // silently treated as a successful sign-out by another tab.
  void clearAllLocalData(false).then(
    () => {
      remotePurgeInFlight = false;
      notifyRemotePrivacyPurge('complete');
    },
    () => {
      remotePurgeInFlight = false;
      notifyRemotePrivacyPurge('failed');
    },
  );
}

if (privacyChannel) {
  privacyChannel.onmessage = (event: MessageEvent<unknown>) => {
    if (event.data === 'purge') receiveRemotePrivacyPurge();
  };
}

// The second transport also covers a sender with BroadcastChannel enabled
// whose receiving tab has it disabled. StorageEvent fires in OTHER same-origin
// tabs, not in the writer. Its value
// is a random pulse with no user, health or authentication information.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (isRemotePrivacyPurgePulse(event)) receiveRemotePrivacyPurge();
  });
}

// Read before starting any asynchronous queue action. A logout invalidates
// queued work even when its IndexedDB transaction has not begun yet.
export function currentLocalPrivacyEpoch() {
  return privacyEpoch;
}

export async function saveDraft(draft: Omit<LocalDraft, 'updatedAt'>) {
  assertLocalPrivacyAvailable();
  const epoch = privacyEpoch;
  await localDb.transaction('rw', localDb.drafts, async () => {
    if (epoch !== privacyEpoch) return;
    assertLocalPrivacyAvailable();
    await localDb.drafts.put({ ...draft, updatedAt: new Date().toISOString() });
  });
  if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) {
    throw new Error('local_privacy_cleanup_required');
  }
  if (draft.kind !== 'activity_catalog') notifyLocalQueueChanged();
}

/**
 * Atomic optimistic write: never overwrite a newer draft from another tab.
 * expectedRevision === null only succeeds if the stored row has no token
 * (including historical drafts). A revision is returned for the next write.
 * The payload is never broadcast or stored outside the existing Dexie row.
 */
export async function saveDraftGuarded(
  draft: Omit<LocalDraft, 'updatedAt' | 'revisionToken'>,
  expectedRevision: string | null,
): Promise<DraftWriteOutcome> {
  const epoch = privacyEpoch;
  if (!isLocalPrivacyAvailable()) return { status: 'privacy_changed' } as const;
  const result = await localDb.transaction('rw', localDb.drafts, async () => {
    if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) return { status: 'privacy_changed' } as const;
    const current = await localDb.drafts.get(draft.id);
    if (!mayReplaceDraft(current, draft.userId, expectedRevision)) {
      return { status: 'conflict' } as const;
    }
    if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) return { status: 'privacy_changed' } as const;
    const revisionToken = crypto.randomUUID();
    await localDb.drafts.put({
      ...draft,
      updatedAt: new Date().toISOString(),
      revisionToken,
    });
    return { status: 'saved', revisionToken } as const;
  });
  // A purge may have committed after this write transaction. Never tell the
  // form that its draft was saved if logout subsequently invalidated it.
  if (!isDraftOperationResultCurrent(epoch, privacyEpoch, isLocalPrivacyAvailable())) {
    return { status: 'privacy_changed' } as const;
  }
  if (result.status === 'saved' && draft.kind !== 'activity_catalog') notifyLocalQueueChanged();
  return result;
}

/**
 * Deletes only the revision seen by this tab. This cannot remove a newer
 * edit just because an older tab finished a server RPC or changed accounts.
 */
export async function removeDraftGuarded(
  id: string,
  userId: string,
  expectedRevision: string | null,
): Promise<'deleted' | 'conflict' | 'privacy_changed'> {
  const epoch = privacyEpoch;
  if (!isLocalPrivacyAvailable()) return 'privacy_changed' as const;
  const result = await localDb.transaction('rw', localDb.drafts, async () => {
    if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) return 'privacy_changed' as const;
    const current = await localDb.drafts.get(id);
    if (!mayReplaceDraft(current, userId, expectedRevision)) return 'conflict' as const;
    if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) return 'privacy_changed' as const;
    if (current) await localDb.drafts.delete(id);
    return 'deleted' as const;
  });
  if (!isDraftOperationResultCurrent(epoch, privacyEpoch, isLocalPrivacyAvailable())) {
    return 'privacy_changed' as const;
  }
  if (result === 'deleted') notifyLocalQueueChanged();
  return result;
}

/**
 * Before a server mutation, detect whether another tab has committed a newer
 * local copy. This is a read-only preflight; the atomic save/delete guards are
 * still authoritative. The backend must enforce its own concurrency rules.
 */
export async function isDraftRevisionCurrent(
  id: string,
  userId: string,
  expectedRevision: string | null,
): Promise<boolean> {
  const epoch = privacyEpoch;
  if (!isLocalPrivacyAvailable()) return false;
  const result = await localDb.transaction('r', localDb.drafts, async () => {
    if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) return false;
    const stored = await localDb.drafts.get(id);
    return epoch === privacyEpoch && isLocalPrivacyAvailable()
      && mayReplaceDraft(stored, userId, expectedRevision);
  });
  return result && isDraftOperationResultCurrent(epoch, privacyEpoch, isLocalPrivacyAvailable());
}

export async function getDraft(id: string, userId: string) {
  if (!isLocalPrivacyAvailable()) return undefined;
  const epoch = privacyEpoch;
  const draft = await localDb.drafts.get(id);
  // A remote sign-out or account switch may have invalidated the read while
  // its IndexedDB transaction was in flight. Never return the stale payload.
  if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) return undefined;
  return draft?.userId === userId ? draft : undefined;
}

export async function removeDraft(id: string, userId: string) {
  assertLocalPrivacyAvailable();
  const epoch = privacyEpoch;
  const removed = await localDb.transaction('rw', localDb.drafts, async () => {
    if (epoch !== privacyEpoch) return false;
    assertLocalPrivacyAvailable();
    const draft = await localDb.drafts.get(id);
    if (draft?.userId !== userId) return false;
    await localDb.drafts.delete(id);
    return draft.kind !== 'activity_catalog';
  });
  if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) throw new Error('local_privacy_cleanup_required');
  if (removed) notifyLocalQueueChanged();
}

export async function clearUserDrafts(userId: string) {
  assertLocalPrivacyAvailable();
  const epoch = privacyEpoch;
  const removed = await localDb.transaction('rw', localDb.drafts, async () => {
    if (epoch !== privacyEpoch) return 0;
    assertLocalPrivacyAvailable();
    return localDb.drafts.where('userId').equals(userId).delete();
  });
  if (epoch !== privacyEpoch || !isLocalPrivacyAvailable()) throw new Error('local_privacy_cleanup_required');
  if (removed > 0) notifyLocalQueueChanged();
}

export async function clearExpiredLocalData(now = new Date()) {
  assertLocalPrivacyAvailable();
  const epoch = privacyEpoch;
  const cutoff = new Date(now.getTime() - LOCAL_DRAFT_RETENTION_MS).toISOString();
  const removed = await localDb.transaction('rw', localDb.drafts, localDb.mutations, async () => {
    if (epoch !== privacyEpoch) return false;
    assertLocalPrivacyAvailable();
    const removedDrafts = await localDb.drafts.where('updatedAt').below(cutoff).delete();
    const removedMutations = await localDb.mutations.where('expiresAt').belowOrEqual(now.toISOString()).delete();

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
    // Historical builds could leave a possibly-dispatched request pending,
    // or expose a failed network write as manually retriable. Quarantine
    // before showing the queue, including on offline-only page loads.
    const uncertain = await localDb.mutations
      .filter((item) => requiresUncertainReplayReview(item)
        || requiresLegacyFailedNetworkReview(item))
      .toArray();
    for (const item of uncertain) {
      await localDb.mutations.update(item.id, quarantineUncertainReplay(
        item, now.toISOString(), crypto.randomUUID(),
      ));
    }
    return removedDrafts > 0 || removedMutations > 0
      || legacy.length > 0 || uncertain.length > 0;
  });
  if (removed && epoch === privacyEpoch && isLocalPrivacyAvailable()) notifyLocalQueueChanged();
}

export async function clearAllLocalData(announceToOtherTabs = true) {
  // Synchronously invalidate all draft writes and replay callbacks.
  privacyEpoch += 1;
  if (announceToOtherTabs) {
    let storage: Storage | null = null;
    if (typeof window !== 'undefined') {
      try {
        storage = window.localStorage;
      } catch {
        // Blocked localStorage cannot prevent local privacy cleanup.
      }
    }
    // Notify via BOTH mechanisms: another tab may support only one of them.
    // Never persist user data; the storage pulse is only a random UUID.
    announcePrivacyPurge(privacyChannel, storage, () => crypto.randomUUID());
  }
  await localDb.transaction('rw', localDb.drafts, localDb.mutations, async () => {
    await localDb.drafts.clear();
    await localDb.mutations.clear();
  });
}
