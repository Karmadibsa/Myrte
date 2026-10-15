import { z } from 'zod';
import { clearExpiredLocalData, getDraft, saveDraft } from './drafts';

const activitySchema = z.object({
  id: z.string().uuid(),
  label: z.string().min(1).max(200),
});
export const cachedActivityCatalogSchema = z.array(activitySchema).max(500);
export type CachedActivity = z.infer<typeof activitySchema>;

export function activityCatalogDraftId(userId: string): string {
  if (!userId) throw new Error('activity_catalog_requires_user');
  return 'activity-catalog:' + userId;
}

/**
 * Only a previously received, schema-checked list can work as a fallback.
 * Storage uses the existing 7-day local-draft retention and is purged on
 * sign-out. The server validates all IDs when queued requests are replayed.
 */
export async function readCachedActivityCatalog(userId: string): Promise<CachedActivity[] | null> {
  await clearExpiredLocalData();
  const row = await getDraft(activityCatalogDraftId(userId), userId);
  if (!row || row.kind !== 'activity_catalog') return null;
  const result = cachedActivityCatalogSchema.safeParse(row.payload);
  return result.success ? result.data : null;
}

export async function cacheActivityCatalog(userId: string, input: unknown): Promise<boolean> {
  const parsed = cachedActivityCatalogSchema.safeParse(input);
  if (!parsed.success || parsed.data.length === 0) return false;
  await saveDraft({
    id: activityCatalogDraftId(userId),
    userId,
    kind: 'activity_catalog',
    payload: parsed.data,
  });
  return true;
}
