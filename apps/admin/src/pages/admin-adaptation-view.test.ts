import { describe, expect, it } from 'vitest';
import { adaptedVolume, parseAdaptation } from './admin-adaptation-view';
import { withoutCreatorNote } from './admin-research-view';

const counts = {
  weeks: 1,
  active_contract: 4,
  adapted: 2,
  adapted_minutes: 130,
  adapted_meters: 18_000,
  adapted_gain_meters: 0,
  moved: 2,
  moved_done: 1,
  plan_b: 0,
  plan_b_done: 0,
  d_adapt: 0.5,
  r_replan: 0.5,
};

describe('adaptation', () => {
  it('writes the volume without claiming a cause', () => {
    expect(adaptedVolume(counts)).toBe('2 h 10 et 18 km réalisés lors de séances adaptées.');
    expect(adaptedVolume({ ...counts, adapted_minutes: 45, adapted_meters: 0 })).toBe(
      '45 min réalisés lors de séances adaptées.',
    );
    expect(adaptedVolume({ ...counts, adapted_gain_meters: 450 })).toBe(
      '2 h 10, 18 km et 450 m D+ réalisés lors de séances adaptées.',
    );
    expect(adaptedVolume({ ...counts, adapted: 0 })).toContain('Aucune');
  });

  it('rejects an unexpected payload', () => {
    expect(() => parseAdaptation({ participants: [] })).toThrow('admin_adaptation_payload_invalid');
  });
});

describe('H2 without the creator', () => {
  it('says when nothing changes, and what changes otherwise', () => {
    const m = { effective: 4, reading: 'encouraging', reading_without_creator: 'too_few' } as const;
    expect(withoutCreatorNote({ ...m, effective_without_creator: 4 })).toContain('Identique');
    expect(withoutCreatorNote({ ...m, effective_without_creator: 1 })).toBe(
      'Sans vos interactions : moins de 3 avis, 1 utilisateur',
    );
  });
});
