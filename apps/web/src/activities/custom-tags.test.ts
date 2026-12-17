import { describe, expect, it } from 'vitest';
import { MAX_CUSTOM_TAGS, requireCustomTags, validateCustomTagLabel } from './custom-tags';

describe('custom tags helpers', () => {
  it('validates empty, oversized, duplicate, and quota-exceeded tag labels', () => {
    expect(validateCustomTagLabel('   ', [])).toMatch(/nom court/i);
    expect(validateCustomTagLabel('a'.repeat(41), [])).toMatch(/40 caractères/i);
    expect(validateCustomTagLabel('  SOUS LA PLUIE ', [{ label: 'Sous la pluie' }])).toMatch(
      /existe déjà/i,
    );

    const fullList = Array.from({ length: MAX_CUSTOM_TAGS }, (_, i) => ({
      label: `Tag ${i + 1}`,
    }));
    expect(validateCustomTagLabel('Nouveau tag', fullList)).toMatch(/30 tags/i);
  });

  it('accepts a clean tag label and normalizes RPC payloads', () => {
    expect(validateCustomTagLabel('En douceur', [{ label: 'Fatigue' }])).toBeNull();

    const parsed = requireCustomTags([
      {
        id: 't1',
        label: 'Matin calme',
        tone: 'mint',
        created_at: '2026-12-16T10:00:00Z',
      },
      {
        id: 't2',
        label: 'Sans couleur',
        tone: 'unknown',
        created_at: '2026-12-16T10:01:00Z',
      },
      { invalid: true },
    ]);

    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.tone).toBe('mint');
    expect(parsed[1]?.tone).toBe('plum');
    expect(requireCustomTags(null)).toEqual([]);
  });
});
