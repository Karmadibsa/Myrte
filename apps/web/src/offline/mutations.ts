import type { SupabaseClient } from '@supabase/supabase-js';
import { ZodError } from 'zod';
import {
  createPlannedSession,
  recordSessionResult,
  submitWeeklyReview,
} from '@myrte/database';
import {
  createPlannedSessionSchema,
  recordSessionResultSchema,
  submitWeeklyReviewInputSchema,
  type CreatePlannedSessionInput,
  type RecordSessionResultInput,
  type SubmitWeeklyReviewInput,
} from '@myrte/domain';
import {
  clearExpiredLocalData,
  localDb,
  type OfflineMutation,
  type OfflineMutationKind,
} from './drafts';

const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export type QueueableMutation =
  | { kind: 'create_planned_session'; payload: CreatePlannedSessionInput }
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

  if (mutation.kind === 'record_session_result') {
    return {
      kind: mutation.kind,
      payload: recordSessionResultSchema.parse(mutation.payload),
    };
  }

  return {
    kind: mutation.kind,
    payload: submitWeeklyReviewInputSchema.parse(mutation.payload),
  };
}

function mutationId(kind: OfflineMutationKind, payload: unknown) {
  if (kind === 'create_planned_session') {
    const parsed = createPlannedSessionSchema.parse(payload);
    if (!parsed.clientRequestId) {
      throw new Error('offline_create_missing_client_request_id');
    }
    return `create_planned_session:${parsed.clientRequestId}`;
  }

  if (kind === 'record_session_result') {
    const parsed = recordSessionResultSchema.parse(payload);
    return `record_session_result:${parsed.clientRequestId}`;
  }

  const parsed = submitWeeklyReviewInputSchema.parse(payload);
  return `submit_weekly_review:${parsed.weekStart}`;
}

export async function queueOfflineMutation(
  userId: string,
  mutation: QueueableMutation,
) {
  await clearExpiredLocalData();

  const normalized = normalizeMutation(mutation);
  const now = new Date();
  const id = mutationId(normalized.kind, normalized.payload);
  const existing = await localDb.mutations.get(id);
  const payloadUnchanged =
    existing
    && JSON.stringify(existing.payload) === JSON.stringify(normalized.payload);

  const row: OfflineMutation = {
    id,
    userId,
    kind: normalized.kind,
    payload: normalized.payload,
    status: 'pending',
    attemptCount: payloadUnchanged ? existing.attemptCount : 0,
    createdAt: existing?.createdAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + RETENTION_MS).toISOString(),
  };

  await localDb.mutations.put(row);
  return row;
}

export async function getPendingMutationCount(userId: string) {
  await clearExpiredLocalData();
  return localDb.mutations
    .where('userId')
    .equals(userId)
    .filter((item) => item.status === 'pending' || item.status === 'syncing')
    .count();
}

export async function getAttentionMutations(userId: string) {
  await clearExpiredLocalData();
  return localDb.mutations
    .where('userId')
    .equals(userId)
    .filter((item) => item.status === 'failed' || item.status === 'conflict')
    .toArray();
}

async function replay(client: SupabaseClient, item: OfflineMutation) {
  if (item.kind === 'create_planned_session') {
    return createPlannedSession(
      client,
      createPlannedSessionSchema.parse(item.payload),
    );
  }

  if (item.kind === 'record_session_result') {
    return recordSessionResult(
      client,
      recordSessionResultSchema.parse(item.payload),
    );
  }

  return submitWeeklyReview(
    client,
    submitWeeklyReviewInputSchema.parse(item.payload),
  );
}

function isConflictError(error: { code?: string; message: string }) {
  return error.code === '40001'
    || error.message.toLowerCase().includes('conflict');
}

function isRetriableTransportError(message: string) {
  const normalized = message.toLowerCase();
  return normalized.includes('failed to fetch')
    || normalized.includes('network')
    || normalized.includes('load failed')
    || normalized.includes('fetcherror');
}

export async function flushOfflineMutations(
  client: SupabaseClient,
  userId: string,
) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, failed: 0, pending: 0 };
  }

  await clearExpiredLocalData();

  const items = await localDb.mutations
    .where('userId')
    .equals(userId)
    .sortBy('createdAt');

  let synced = 0;
  let failed = 0;

  for (const item of items) {
    if (item.status === 'failed' || item.status === 'conflict') continue;

    await localDb.mutations.update(item.id, {
      status: 'syncing',
      updatedAt: new Date().toISOString(),
    });

    try {
      const result = await replay(client, item);

      if (!result.error) {
        await localDb.mutations.delete(item.id);
        synced += 1;
        continue;
      }

      const attemptCount = item.attemptCount + 1;

      if (isConflictError(result.error)) {
        await localDb.mutations.update(item.id, {
          status: 'conflict',
          attemptCount,
          lastError: 'conflict',
          updatedAt: new Date().toISOString(),
        });
        failed += 1;
        continue;
      }

      const retriable = isRetriableTransportError(result.error.message);
      const terminal = !retriable || attemptCount >= MAX_ATTEMPTS;

      await localDb.mutations.update(item.id, {
        status: terminal ? 'failed' : 'pending',
        attemptCount,
        lastError: result.error.message,
        updatedAt: new Date().toISOString(),
      });

      if (terminal) failed += 1;
      if (retriable) break;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'offline_mutation_replay_failed';

      const attemptCount = item.attemptCount + 1;
      const invalidPayload = error instanceof ZodError;
      const retriable = !invalidPayload && isRetriableTransportError(message);
      const terminal = invalidPayload || !retriable || attemptCount >= MAX_ATTEMPTS;

      await localDb.mutations.update(item.id, {
        status: terminal ? 'failed' : 'pending',
        attemptCount,
        lastError: invalidPayload ? 'invalid_offline_payload' : message,
        updatedAt: new Date().toISOString(),
      });

      if (terminal) {
        failed += 1;
        continue;
      }

      break;
    }
  }

  const pending = await getPendingMutationCount(userId);
  return { synced, failed, pending };
}

export async function retryFailedMutation(
  userId: string,
  mutationIdValue: string,
) {
  const item = await localDb.mutations.get(mutationIdValue);
  if (!item || item.userId !== userId || item.status === 'conflict') {
    return false;
  }

  await localDb.mutations.update(item.id, {
    status: 'pending',
    attemptCount: 0,
    lastError: undefined,
    updatedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + RETENTION_MS).toISOString(),
  });

  return true;
}

export async function discardOfflineMutation(
  userId: string,
  mutationIdValue: string,
) {
  const item = await localDb.mutations.get(mutationIdValue);
  if (!item || item.userId !== userId) return false;
  await localDb.mutations.delete(item.id);
  return true;
}
