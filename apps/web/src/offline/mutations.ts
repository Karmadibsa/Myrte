import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createPlannedSession,
  createSpontaneousSession,
  recordSessionResult,
  submitWeeklyReview,
  type SessionMeasures,
} from '@myrte/database';
import {
  createPlannedSessionSchema,
  createSpontaneousSessionSchema,
  recordSessionResultSchema,
  submitWeeklyReviewInputSchema,
  type CreatePlannedSessionInput,
  type CreateSpontaneousSessionInput,
  type RecordSessionResultInput,
  type SubmitWeeklyReviewInput,
} from '@myrte/domain';
import {
  clearExpiredLocalData,
  currentLocalPrivacyEpoch,
  isLocalPrivacyAvailable,
  localDb,
  type OfflineMutation,
  type OfflineMutationKind,
  type OfflineMutationStatus,
} from './drafts';
import {
  classifyOfflineTransportFailure,
  classifyThrownOfflineFailure,
  canRetryOfflineFailure,
  isOfflineConflictError,
} from './retry-policy';
import {
  canFinalizeReplay,
  isCurrentReplayAuthSession,
  replayFinalizationFlags,
  shouldContinueReplay,
  type ReplayAuthScope,
} from './replay-guard';
import { isConfirmedOfflineReplay } from './replay-confirmation';
import {
  isCurrentQueueAction,
  mayWriteExpectedWeeklyReview,
  type QueueActionSnapshot,
} from './queue-action-guard';
import { assertNoOtherQueuedSessionResult } from './queue-preflight-integrity';
import { notifyLocalQueueChanged } from './queue-events';
import { withAddedMeasures } from './session-measures';
import { interruptedReplayReviewUpdate } from './interrupted-replay';
import {
  invalidQueuedMutationUpdate,
  isDispatchableQueuedMutation,
} from './replay-dispatch-preflight';
import { quarantineUncertainReplay, requiresUncertainReplayReview } from './uncertain-replay';
import {
  canAcknowledgeExistingOfflineRequest,
  uncertainFallbackAction,
} from './uncertain-fallback-state';

const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const STALE_SYNC_MS = 30 * 60 * 1000;

export type QueueableMutation =
  | { kind: 'create_planned_session'; payload: CreatePlannedSessionInput }
  | { kind: 'create_spontaneous_session'; payload: CreateSpontaneousSessionInput }
  | { kind: 'record_session_result'; payload: RecordSessionResultInput }
  | { kind: 'submit_weekly_review'; payload: SubmitWeeklyReviewInput };

function normalizeMutation(mutation: QueueableMutation): QueueableMutation {
  if (mutation.kind === 'create_planned_session') {
    const parsed = createPlannedSessionSchema.parse(mutation.payload);
    return {
      kind: mutation.kind,
      payload: {
        ...parsed,
        clientRequestId: parsed.clientRequestId ?? crypto.randomUUID(),
      },
    };
  }

  if (mutation.kind === 'create_spontaneous_session') {
    return {
      kind: mutation.kind,
      payload: createSpontaneousSessionSchema.parse(mutation.payload),
    };
  }

  if (mutation.kind === 'record_session_result') {
    return {
      kind: mutation.kind,
      payload: recordSessionResultSchema.parse(mutation.payload),
    };
  }

  if (mutation.kind === 'submit_weekly_review') {
    return {
      kind: mutation.kind,
      payload: submitWeeklyReviewInputSchema.parse(mutation.payload),
    };
  }
  throw new Error('offline_mutation_unknown_kind');
}

export function mutationId(kind: OfflineMutationKind, payload: unknown, userId: string) {
  if (kind === 'create_planned_session') {
    const parsed = createPlannedSessionSchema.parse(payload);
    if (!parsed.clientRequestId) {
      throw new Error('offline_create_missing_client_request_id');
    }
    return `create_planned_session:${parsed.clientRequestId}`;
  }

  if (kind === 'create_spontaneous_session') {
    const parsed = createSpontaneousSessionSchema.parse(payload);
    return `create_spontaneous_session:${parsed.clientRequestId}`;
  }

  if (kind === 'record_session_result') {
    const parsed = recordSessionResultSchema.parse(payload);
    return `record_session_result:${parsed.clientRequestId}`;
  }

  if (kind === 'submit_weekly_review') {
    const parsed = submitWeeklyReviewInputSchema.parse(payload);
    return `submit_weekly_review:${userId}:${parsed.weekStart}`;
  }
  throw new Error('offline_mutation_unknown_kind');
}

/**
 * A queued weekly review may be edited only if it has never had a possible
 * server dispatch and is known to have originated entirely offline.
 *
 * Legacy entries without an explicit flag are treated as uncertain, rather
 * than risking a second clientRequestId for a response already lost.
 */
export function canReplacePendingWeeklyReview(
  existing: Pick<
    OfflineMutation,
    | 'kind'
    | 'status'
    | 'attemptCount'
    | 'dispatchAttempted'
    | 'uncertainServerOutcome'
    | 'lastError'
    | 'payload'
  >,
  nextOrigin: 'offline' | 'uncertain',
): boolean {
  return (
    existing.kind === 'submit_weekly_review' &&
    existing.status === 'pending' &&
    existing.attemptCount === 0 &&
    existing.dispatchAttempted === false &&
    existing.uncertainServerOutcome === false &&
    !existing.lastError &&
    submitWeeklyReviewInputSchema.safeParse(existing.payload).success &&
    nextOrigin === 'offline'
  );
}

/** A known local queue collision; never display its internal code to users. */
export function isOfflineMutationIdentityCollision(error: unknown): boolean {
  return (
    error instanceof Error && error.message === 'offline_mutation_id_reused_with_different_payload'
  );
}

export function canMigrateLegacyWeeklyReview(
  status: OfflineMutationStatus,
  alreadyScoped: boolean,
) {
  return status !== 'syncing' && !alreadyScoped;
}

/**
 * Preserve a provably never-dispatched legacy week-keyed intent instead of
 * turning it into an uncertain network request merely because its Dexie key
 * needs migrating. Reject a stale UI preflight before any delete/add.
 */
export function prepareLegacyWeeklyReviewMigration(
  legacy: OfflineMutation,
  newId: string,
  origin: 'offline' | 'uncertain',
  expected: QueueActionSnapshot | null | undefined,
  replacementRevision: string,
): OfflineMutation {
  // Migration must not relabel another week, a corrupt legacy payload, or an
  // unrelated operation just because it occupied the historic date-only key.
  const parsed =
    legacy.kind === 'submit_weekly_review'
      ? submitWeeklyReviewInputSchema.safeParse(legacy.payload)
      : null;
  if (
    !legacy.userId ||
    !parsed?.success ||
    legacy.id !== `submit_weekly_review:${parsed.data.weekStart}` ||
    newId !== `submit_weekly_review:${legacy.userId}:${parsed.data.weekStart}`
  ) {
    throw new Error('offline_mutation_id_reused_with_different_payload');
  }
  if (
    origin === 'offline' &&
    expected !== undefined &&
    (expected === null || !isCurrentQueueAction(legacy, legacy.userId, legacy.id, expected))
  ) {
    throw new Error('offline_mutation_id_reused_with_different_payload');
  }
  const provedNeverDispatched =
    canReplacePendingWeeklyReview(legacy, 'offline') && legacy.claimToken === undefined;
  return {
    ...legacy,
    id: newId,
    dispatchAttempted: provedNeverDispatched ? false : true,
    actionRevision: provedNeverDispatched ? legacy.actionRevision : replacementRevision,
  };
}

/**
 * Only replay operations for the currently active account. Checking the
 * IndexedDB userId alone is insufficient when another account signs in
 * before an earlier account's queued operation has been replayed.
 *
 * A local session check is fail-closed. Server-side Auth/RLS/RPC checks
 * remain authoritative, including revocation and expired tokens.
 */
export function isReplayAccountValid(
  expectedUserId: string,
  sessionUserId: string | null | undefined,
) {
  return expectedUserId.length > 0 && expectedUserId === sessionUserId;
}

async function captureReplaySession(
  client: SupabaseClient,
  userId: string,
  startedEpoch: number,
): Promise<ReplayAuthScope | null> {
  if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return null;
  try {
    const { data, error } = await client.auth.getSession();
    const session = data.session;
    if (
      error ||
      !session ||
      !session.access_token ||
      !shouldContinueReplay(userId, session.user.id, startedEpoch, currentLocalPrivacyEpoch()) ||
      !isLocalPrivacyAvailable()
    )
      return null;
    // Captured only in this flush's memory, never in local storage.
    return { ownerId: userId, accessToken: session.access_token };
  } catch {
    return null;
  }
}

async function hasMatchingReplaySession(
  client: SupabaseClient,
  scope: ReplayAuthScope,
  startedEpoch: number,
): Promise<boolean> {
  if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return false;
  try {
    const { data, error } = await client.auth.getSession();
    return (
      !error &&
      isCurrentReplayAuthSession(scope, data.session) &&
      shouldContinueReplay(
        scope.ownerId,
        data.session?.user.id,
        startedEpoch,
        currentLocalPrivacyEpoch(),
      ) &&
      isLocalPrivacyAvailable()
    );
  } catch {
    return false;
  }
}

type ReplayClaim = OfflineMutation & { claimToken: string };

/**
 * All outcome writes are conditional on both the privacy generation AND the
 * exact claim. This prevents a response from an earlier request modifying
 * a row after logout, requeue, or a 30-minute stale claim recovery.
 */
async function finalizeReplay(
  claim: ReplayClaim,
  startedEpoch: number,
  outcome: 'delete' | 'pending' | 'failed' | 'conflict',
  attemptCount = claim.attemptCount,
  lastError?: string,
): Promise<boolean> {
  if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return false;
  const changed = await localDb.transaction('rw', localDb.mutations, async () => {
    if (!isLocalPrivacyAvailable()) return false;
    const current = await localDb.mutations.get(claim.id);
    if (
      !current ||
      !isLocalPrivacyAvailable() ||
      !canFinalizeReplay(
        current,
        claim.userId,
        claim.claimToken,
        startedEpoch,
        currentLocalPrivacyEpoch(),
      )
    )
      return false;
    if (outcome === 'delete') {
      await localDb.mutations.delete(claim.id);
    } else {
      await localDb.mutations.update(claim.id, {
        status: outcome,
        claimToken: undefined,
        actionRevision: crypto.randomUUID(),
        attemptCount,
        lastError,
        ...replayFinalizationFlags(current, outcome, lastError),
        updatedAt: new Date().toISOString(),
      });
    }
    return true;
  });
  if (changed && startedEpoch === currentLocalPrivacyEpoch()) notifyLocalQueueChanged();
  return changed;
}

export async function queueOfflineMutation(
  client: SupabaseClient,
  scope: ReplayAuthScope,
  mutation: QueueableMutation,
  options: {
    origin?: 'offline' | 'uncertain';
    /** Null means no entry existed during the weekly preflight. */
    expectedWeeklyReview?: QueueActionSnapshot | null;
  } = {},
) {
  const generation = currentLocalPrivacyEpoch();
  const userId = scope.ownerId;
  if (!userId || !scope.accessToken) throw new Error('offline_mutation_requires_session');
  if (!(await hasMatchingReplaySession(client, scope, generation))) {
    throw new Error('offline_mutation_session_changed');
  }
  await clearExpiredLocalData();
  // Local cleanup is asynchronous; it can overlap a same-UID token refresh.
  if (!(await hasMatchingReplaySession(client, scope, generation))) {
    throw new Error('offline_mutation_session_changed');
  }

  const origin = options.origin ?? 'offline';
  const normalized = normalizeMutation(mutation);
  const now = new Date();
  const id = mutationId(normalized.kind, normalized.payload, userId);
  // Atomic read/write: two tabs must not silently replace the same request.
  const stored = await localDb.transaction('rw', localDb.mutations, async () => {
    if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
      throw new Error('offline_mutation_cancelled_after_account_change');
    }
    if (normalized.kind === 'record_session_result') {
      // The UUID-derived queue key alone is insufficient: two tabs can
      // independently prepare distinct UUIDs for the same session. The
      // read and write must share a Dexie readwrite transaction.
      const sessionId = recordSessionResultSchema.parse(normalized.payload).sessionId;
      const owned = await localDb.mutations.where('userId').equals(userId).toArray();
      if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
        throw new Error('offline_mutation_cancelled_after_account_change');
      }
      assertNoOtherQueuedSessionResult(owned, userId, id, sessionId);
    }
    // Migrate older week-only keys without losing an unsynced review.
    // If the old key belongs to another account, leave it untouched.
    if (normalized.kind === 'submit_weekly_review') {
      const week = submitWeeklyReviewInputSchema.parse(normalized.payload).weekStart;
      const legacyId = `submit_weekly_review:${week}`;
      const legacy = await localDb.mutations.get(legacyId);
      if (legacy && legacy.userId === userId) {
        const alreadyScoped = await localDb.mutations.get(id);
        // Never move an in-flight request: its network response still refers
        // to the legacy key and could otherwise race with this new entry.
        // Also never allow two queued requests for the same user/week.
        if (!canMigrateLegacyWeeklyReview(legacy.status, Boolean(alreadyScoped))) {
          throw new Error('offline_mutation_id_reused_with_different_payload');
        }
        const migrated = prepareLegacyWeeklyReviewMigration(
          legacy,
          id,
          origin,
          options.expectedWeeklyReview,
          crypto.randomUUID(),
        );
        await localDb.mutations.delete(legacyId);
        await localDb.mutations.add(migrated);
      }
    }
    const existing = await localDb.mutations.get(id);
    // A second tab can replace a queued weekly review between the form's
    // preflight and this transaction. Validate the exact version *inside*
    // the IndexedDB transaction, not just before entering this function.
    if (
      origin === 'offline' &&
      normalized.kind === 'submit_weekly_review' &&
      options.expectedWeeklyReview !== undefined
    ) {
      if (!mayWriteExpectedWeeklyReview(existing, options.expectedWeeklyReview, userId, id)) {
        throw new Error('offline_mutation_id_reused_with_different_payload');
      }
    }
    if (existing) {
      if (existing.userId !== userId || existing.kind !== normalized.kind) {
        throw new Error('offline_mutation_id_reused_with_different_payload');
      }
      const payloadUnchanged =
        JSON.stringify(existing.payload) === JSON.stringify(normalized.payload);
      if (payloadUnchanged) {
        // A request already attempted online must not become an automatic
        // replay just because the user elected to preserve the lost response.
        if (origin === 'uncertain') {
          const action = uncertainFallbackAction(existing);
          if (action === 'collision') {
            // A claim in flight must remain owned by its original replay;
            // a conflict must not be disguised as a recoverable lost reply.
            throw new Error('offline_mutation_id_reused_with_different_payload');
          }
          if (action === 'quarantine') {
            const protectedRow: OfflineMutation = {
              ...existing,
              ...quarantineUncertainReplay(existing, now.toISOString(), crypto.randomUUID()),
            };
            await localDb.mutations.put(protectedRow);
            return protectedRow;
          }
          // This exact original request is already in protected review state.
          return existing;
        }
        if (!canAcknowledgeExistingOfflineRequest(existing)) {
          // An identical payload alone does not mean the operation is still
          // unsent: the original may have been claimed, failed or conflicted.
          throw new Error('offline_mutation_id_reused_with_different_payload');
        }
        return existing;
      }

      // Weekly reviews are deliberately keyed by week: before syncing, the
      // user may revise that week's pending offline draft.
      if (
        canReplacePendingWeeklyReview(existing, origin) &&
        options.expectedWeeklyReview !== undefined &&
        options.expectedWeeklyReview !== null
      ) {
        const updated: OfflineMutation = {
          ...existing,
          payload: normalized.payload,
          actionRevision: crypto.randomUUID(),
          dispatchAttempted: false,
          uncertainServerOutcome: false,
          attemptCount: 0,
          lastError: undefined,
          updatedAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + RETENTION_MS).toISOString(),
        };
        await localDb.mutations.put(updated);
        return updated;
      }

      // Creation and result requests are immutable once queued; never reset
      // a syncing, failed or conflicting operation by reusing its ID.
      throw new Error('offline_mutation_id_reused_with_different_payload');
    }

    const row: OfflineMutation = {
      id,
      userId,
      kind: normalized.kind,
      payload: normalized.payload,
      status: origin === 'uncertain' ? 'failed' : 'pending',
      attemptCount: origin === 'uncertain' ? 1 : 0,
      dispatchAttempted: origin === 'uncertain',
      uncertainServerOutcome: origin === 'uncertain',
      lastError: origin === 'uncertain' ? 'rpc_unconfirmed' : undefined,
      actionRevision: crypto.randomUUID(),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + RETENTION_MS).toISOString(),
    };
    await localDb.mutations.add(row);
    return row;
  });
  // A successful Dexie commit is durable even if Auth changes immediately
  // afterwards. Publish the queue change without including user data, so a
  // newly authenticated view can discover the preserved original request.
  // Never claim success for the old caller under the replacement JWT.
  if (generation === currentLocalPrivacyEpoch() && isLocalPrivacyAvailable()) {
    notifyLocalQueueChanged();
  }
  if (!(await hasMatchingReplaySession(client, scope, generation))) {
    throw new Error('offline_mutation_session_changed');
  }
  return stored;
}

/**
 * Complète un résultat encore en attente, sans créer de seconde requête. « unavailable » : la
 * requête est partie ou a disparu de la file, c'est alors au serveur de compléter la séance.
 */
export async function addMeasuresToQueuedResult(
  client: SupabaseClient,
  scope: ReplayAuthScope,
  target: { sessionId: string; clientRequestId: string },
  measures: SessionMeasures,
): Promise<'added' | 'unavailable'> {
  const generation = currentLocalPrivacyEpoch();
  if (!(await hasMatchingReplaySession(client, scope, generation))) {
    throw new Error('offline_mutation_session_changed');
  }
  // Lecture et écriture dans la même transaction : une synchronisation ne peut pas prendre la
  // requête entre les deux.
  const outcome = await localDb.transaction('rw', localDb.mutations, async () => {
    const row = await localDb.mutations.get(`record_session_result:${target.clientRequestId}`);
    if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
      throw new Error('offline_mutation_cancelled_after_account_change');
    }
    const payload = withAddedMeasures(row, scope.ownerId, target.sessionId, measures);
    if (!row || !payload) return 'unavailable' as const;
    await localDb.mutations.update(row.id, {
      payload,
      actionRevision: crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
    });
    return 'added' as const;
  });
  if (outcome === 'added') notifyLocalQueueChanged();
  return outcome;
}

export async function getPendingMutationCount(userId: string) {
  const epoch = currentLocalPrivacyEpoch();
  await clearExpiredLocalData();
  const count = await localDb.mutations
    .where('userId')
    .equals(userId)
    .filter((item) => item.status === 'pending' || item.status === 'syncing')
    .count();
  if (epoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
    throw new Error('local_privacy_cleanup_required');
  }
  return count;
}

export async function getAttentionMutations(userId: string) {
  const epoch = currentLocalPrivacyEpoch();
  await clearExpiredLocalData();
  const rows = await localDb.mutations
    .where('userId')
    .equals(userId)
    .filter((item) => item.status === 'failed' || item.status === 'conflict')
    .toArray();
  if (epoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
    throw new Error('local_privacy_cleanup_required');
  }
  return rows;
}

async function replay(client: SupabaseClient, item: OfflineMutation) {
  if (item.kind === 'create_planned_session') {
    return createPlannedSession(client, createPlannedSessionSchema.parse(item.payload));
  }

  if (item.kind === 'create_spontaneous_session') {
    return createSpontaneousSession(client, createSpontaneousSessionSchema.parse(item.payload));
  }

  if (item.kind === 'record_session_result') {
    return recordSessionResult(client, recordSessionResultSchema.parse(item.payload));
  }

  if (item.kind === 'submit_weekly_review') {
    return submitWeeklyReview(client, submitWeeklyReviewInputSchema.parse(item.payload));
  }
  // A persisted unknown kind must never be treated as a weekly review.
  throw new Error('invalid_offline_payload');
}

// Claim the latest queued payload inside the same write transaction. This
// prevents overlapping flushes from replaying a stale snapshot simultaneously.
async function claimPendingMutation(id: string, userId: string, startedEpoch: number) {
  if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return null;
  let quarantined = false;
  const claimed = await localDb.transaction(
    'rw',
    localDb.mutations,
    async (): Promise<ReplayClaim | null> => {
      const item = await localDb.mutations.get(id);
      if (
        startedEpoch !== currentLocalPrivacyEpoch() ||
        !isLocalPrivacyAvailable() ||
        !item ||
        item.userId !== userId ||
        item.status !== 'pending' ||
        requiresUncertainReplayReview(item)
      )
        return null;
      if (!isDispatchableQueuedMutation(item)) {
        // Validate BEFORE reserving an in-flight claim and BEFORE any RPC.
        // A malformed older row remains available for local export/recovery.
        await localDb.mutations.update(
          id,
          invalidQueuedMutationUpdate(item, new Date().toISOString(), crypto.randomUUID()),
        );
        quarantined = true;
        return null;
      }
      const claimToken = crypto.randomUUID();
      await localDb.mutations.update(id, {
        status: 'syncing',
        // Claimed work may reach the server before we receive a response.
        // Even if the tab crashes, a future edit must not replace its payload.
        dispatchAttempted: true,
        claimToken,
        actionRevision: crypto.randomUUID(),
        updatedAt: new Date().toISOString(),
      });
      return { ...item, status: 'syncing', dispatchAttempted: true, claimToken };
    },
  );
  if (
    (claimed || quarantined) &&
    startedEpoch === currentLocalPrivacyEpoch() &&
    isLocalPrivacyAvailable()
  )
    notifyLocalQueueChanged();
  return claimed;
}

export async function flushOfflineMutations(client: SupabaseClient, userId: string) {
  const empty = { synced: 0, failed: 0, pending: 0 };
  if (!isLocalPrivacyAvailable() || (typeof navigator !== 'undefined' && !navigator.onLine))
    return empty;

  const startedEpoch = currentLocalPrivacyEpoch();
  // Capture the exact JWT ONCE. A same-user refresh must not finalize an
  // earlier uncertain RPC or dispatch another queued request.
  const scope = await captureReplaySession(client, userId, startedEpoch);
  if (!scope || !(await hasMatchingReplaySession(client, scope, startedEpoch))) return empty;
  await clearExpiredLocalData();
  if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) return empty;

  // Upgrade rows saved by older app versions. An uncertain direct RPC
  // previously stayed 'pending' and could be replayed after reopening Myrte.
  // Quarantine it atomically before enumerating work, even after a crash.
  const quarantined = await localDb.transaction('rw', localDb.mutations, async () => {
    if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return 0;
    const outdated = await localDb.mutations
      .where('userId')
      .equals(userId)
      .filter(requiresUncertainReplayReview)
      .toArray();
    if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return 0;
    for (const item of outdated) {
      await localDb.mutations.update(
        item.id,
        quarantineUncertainReplay(item, new Date().toISOString(), crypto.randomUUID()),
      );
    }
    return outdated.length;
  });
  if (quarantined > 0 && startedEpoch === currentLocalPrivacyEpoch()) notifyLocalQueueChanged();

  // After a crash an in-flight claim may have been accepted by the server.
  // Wait 30 minutes for other tabs, then preserve the exact request for
  // read-only reconciliation instead of automatically dispatching it again.
  const staleBefore = new Date(Date.now() - STALE_SYNC_MS).toISOString();
  const recovered = await localDb.transaction('rw', localDb.mutations, async () => {
    if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return 0;
    const stale = await localDb.mutations
      .where('userId')
      .equals(userId)
      .filter((item) => item.status === 'syncing' && item.updatedAt < staleBefore)
      .toArray();
    if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return 0;
    for (const item of stale) {
      await localDb.mutations.update(
        item.id,
        interruptedReplayReviewUpdate(item, new Date().toISOString(), crypto.randomUUID()),
      );
    }
    return stale.length;
  });
  if (recovered > 0 && startedEpoch === currentLocalPrivacyEpoch()) notifyLocalQueueChanged();

  if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) return empty;
  const items = await localDb.mutations.where('userId').equals(userId).sortBy('createdAt');

  let synced = 0;
  let failed = 0;

  for (const snapshot of items) {
    // Stop before claiming more work if the account changed while replaying.
    if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) break;
    const claim = await claimPendingMutation(snapshot.id, userId, startedEpoch);
    if (!claim) continue;

    // A token is reserved before dispatch, so it cannot race with another tab.
    if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) {
      await finalizeReplay(claim, startedEpoch, 'pending');
      break;
    }

    try {
      const result = await replay(client, claim);

      // A response can arrive after a logout or a stale claim was reclaimed.
      // Never mutate IndexedDB based on this now-obsolete network response.
      if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) break;

      if (!result.error) {
        // A transport-level success with null/malformed/unrelated RPC data
        // does NOT prove the operation was committed. Keep the original
        // idempotency payload for explicit recovery, without auto-retrying.
        if (!isConfirmedOfflineReplay(claim, result.data, userId)) {
          if (
            !(await finalizeReplay(
              claim,
              startedEpoch,
              'failed',
              claim.attemptCount + 1,
              'rpc_unconfirmed',
            ))
          )
            break;
          failed += 1;
          continue;
        }
        if (!(await finalizeReplay(claim, startedEpoch, 'delete'))) break;
        synced += 1;
        continue;
      }

      const attemptCount = claim.attemptCount + 1;
      if (isOfflineConflictError(result.error)) {
        if (!(await finalizeReplay(claim, startedEpoch, 'conflict', attemptCount, 'conflict')))
          break;
        failed += 1;
        continue;
      }

      const decision = classifyOfflineTransportFailure(result.error.message, attemptCount);
      // An RPC may have committed before its response was lost. Preserve
      // the exact request for read-only server reconciliation, not replay.
      if (
        !(await finalizeReplay(
          claim,
          startedEpoch,
          'failed',
          attemptCount,
          decision.retriable ? 'rpc_unconfirmed' : 'offline_mutation_replay_failed',
        ))
      )
        break;
      failed += 1;
      if (decision.retriable) break;
      continue;
    } catch (error) {
      // A late exception can come from an earlier JWT. Leave its claim
      // untouched for reconciliation rather than treating it as current.
      if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) break;
      const attemptCount = claim.attemptCount + 1;
      const decision = classifyThrownOfflineFailure(error, attemptCount);
      if (
        !(await finalizeReplay(
          claim,
          startedEpoch,
          'failed',
          attemptCount,
          decision.retriable ? 'rpc_unconfirmed' : decision.lastError,
        ))
      )
        break;
      failed += 1;
      if (decision.retriable) break;
      continue;
    }
  }

  // Do not query another account's local queue after a sign-out started.
  if (!(await hasMatchingReplaySession(client, scope, startedEpoch))) return empty;
  const pending = await getPendingMutationCount(userId);
  if (startedEpoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return empty;
  return { synced, failed, pending };
}

export async function retryFailedMutation(
  client: SupabaseClient,
  scope: ReplayAuthScope,
  mutationIdValue: string,
  expected: QueueActionSnapshot,
) {
  const generation = currentLocalPrivacyEpoch();
  if (!(await hasMatchingReplaySession(client, scope, generation))) return false;
  const userId = scope.ownerId;
  const retried = await localDb.transaction('rw', localDb.mutations, async () => {
    const item = await localDb.mutations.get(mutationIdValue);
    if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return false;
    if (
      !item ||
      item.userId !== userId ||
      item.status !== 'failed' ||
      item.claimToken !== undefined ||
      !isCurrentQueueAction(item, userId, mutationIdValue, expected) ||
      !canRetryOfflineFailure(item.lastError, item.dispatchAttempted, item.uncertainServerOutcome)
    ) {
      return false;
    }

    await localDb.mutations.update(item.id, {
      status: 'pending',
      attemptCount: 0,
      dispatchAttempted: false,
      uncertainServerOutcome: false,
      claimToken: undefined,
      actionRevision: crypto.randomUUID(),
      lastError: undefined,
      updatedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + RETENTION_MS).toISOString(),
    });

    return true;
  });
  if (retried && generation === currentLocalPrivacyEpoch()) notifyLocalQueueChanged();
  return retried;
}

export async function discardOfflineMutation(
  client: SupabaseClient,
  scope: ReplayAuthScope,
  mutationIdValue: string,
  expected: QueueActionSnapshot,
) {
  const generation = currentLocalPrivacyEpoch();
  if (!(await hasMatchingReplaySession(client, scope, generation))) return false;
  const userId = scope.ownerId;
  const discarded = await localDb.transaction('rw', localDb.mutations, async () => {
    const item = await localDb.mutations.get(mutationIdValue);
    if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return false;
    // The request may already be in flight; discarding it here would falsely
    // imply that a remote side effect can still be cancelled.
    if (
      !item ||
      item.userId !== userId ||
      item.status === 'syncing' ||
      !isCurrentQueueAction(item, userId, mutationIdValue, expected)
    )
      return false;
    await localDb.mutations.delete(item.id);
    return true;
  });
  if (discarded && generation === currentLocalPrivacyEpoch()) notifyLocalQueueChanged();
  return discarded;
}
