import { describe, expect, it } from 'vitest';
import { activityCatalogDraftId, cachedActivityCatalogSchema } from './activity-catalog';

const first = '11111111-1111-4111-8111-111111111111';

describe('offline activity catalog', () => {
  it('uses a strictly account-scoped cache key', () => {
    expect(activityCatalogDraftId('account-one')).toBe('activity-catalog:account-one');
    expect(activityCatalogDraftId('account-one')).not.toBe(activityCatalogDraftId('account-two'));
    expect(() => activityCatalogDraftId('')).toThrow();
  });

  it('accepts an existing valid activity without fabricating options', () => {
    const input = [{ id: first, label: 'Marche' }];
    expect(cachedActivityCatalogSchema.parse(input)).toEqual(input);
  });

  it('rejects invalid identifiers, excessive text and malformed catalogs', () => {
    for (const payload of [
      null,
      {},
      'Marche',
      [{ id: 'not-a-uuid', label: 'Marche' }],
      [{ id: first, label: '' }],
      [{ id: first, label: 'x'.repeat(201) }],
      Array.from({ length: 501 }, () => ({ id: first, label: 'Marche' })),
    ])
      expect(cachedActivityCatalogSchema.safeParse(payload).success).toBe(false);
  });

  it('strips unrelated database columns before caching the activity catalog', () => {
    const result = cachedActivityCatalogSchema.parse([
      { id: first, label: 'Vélo', hidden_at: null, created_by_user_id: 'SECRET-USER-ID' },
    ]);
    expect(result).toEqual([{ id: first, label: 'Vélo' }]);
    expect(JSON.stringify(result)).not.toContain('SECRET-USER-ID');
  });
});
