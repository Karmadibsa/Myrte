import type { SupabaseClient } from '@supabase/supabase-js';
import {
  currentLocalPrivacyEpoch,
  isLocalPrivacyAvailable,
  localDb,
  type LocalDraft,
  type OfflineMutation,
} from '../offline/drafts';
import { normalizeStoredOfflineError } from '../offline/error-codes';

export type LocalPersonalExport = {
  export_version: 'myrte-local-data-v1';
  generated_at: string;
  storage: 'this_browser_only';
  server_sync: 'not_confirmed';
  drafts: Array<Pick<LocalDraft, 'kind' | 'entityId' | 'payload' | 'updatedAt'>>;
  queued_mutations: Array<
    Pick<
      OfflineMutation,
      'kind' | 'payload' | 'status' | 'attemptCount' | 'createdAt' | 'updatedAt' | 'expiresAt'
    > & { error_code?: string | undefined }
  >;
};

/**
 * Only user-created payloads and minimal queue metadata are downloadable.
 * Never export Supabase access tokens, retry claim tokens or raw backend
 * errors. The on-disk JSON can contain personal text and must be kept private.
 */
export function buildLocalPersonalExport(
  drafts: LocalDraft[],
  mutations: OfflineMutation[],
  userId: string,
  generatedAt: string,
): LocalPersonalExport {
  return {
    export_version: 'myrte-local-data-v1',
    generated_at: generatedAt,
    storage: 'this_browser_only',
    server_sync: 'not_confirmed',
    drafts: drafts
      .filter((item) => item.userId === userId && item.kind !== 'activity_catalog')
      .map((item) => ({
        kind: item.kind,
        entityId: item.entityId,
        payload: item.payload,
        updatedAt: item.updatedAt,
      })),
    queued_mutations: mutations
      .filter((item) => item.userId === userId)
      .map((item) => ({
        kind: item.kind,
        payload: item.payload,
        status: item.status,
        attemptCount: item.attemptCount,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        expiresAt: item.expiresAt,
        error_code: normalizeStoredOfflineError(item.lastError),
      })),
  };
}

export async function exportMyLocalData(
  client: SupabaseClient,
  userId: string,
  expectedAccessToken?: string,
) {
  const generation = currentLocalPrivacyEpoch();
  let initialToken: string | null = expectedAccessToken ?? null;
  async function assertSameSession() {
    if (!userId || generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
      throw new Error('local_export_session_changed');
    }
    const { data, error } = await client.auth.getSession();
    const session = data.session;
    if (
      error ||
      !session ||
      session.user.id !== userId ||
      !session.access_token ||
      (initialToken !== null && session.access_token !== initialToken) ||
      generation !== currentLocalPrivacyEpoch() ||
      !isLocalPrivacyAvailable()
    ) {
      throw new Error('local_export_session_changed');
    }
    // Snapshot once, before reading personal rows. JWT rotation for the same
    // user during Dexie must invalidate this export, not rebind it.
    if (initialToken === null) initialToken = session.access_token;
  }

  await assertSameSession();
  const [drafts, mutations] = await localDb.transaction(
    'r',
    localDb.drafts,
    localDb.mutations,
    async () =>
      Promise.all([
        localDb.drafts.where('userId').equals(userId).toArray(),
        localDb.mutations.where('userId').equals(userId).toArray(),
      ]),
  );
  await assertSameSession();
  return buildLocalPersonalExport(drafts, mutations, userId, new Date().toISOString());
}
