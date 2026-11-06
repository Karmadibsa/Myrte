import { describe, expect, it } from 'vitest';
import { initialSpontaneousActivityChoice } from './spontaneous-activity-choice';

const available = [{ id: 'walking' }, { id: 'cycling' }];

describe('spontaneous activity selection across draft restoration', () => {
  it('suggests the first available activity only for a genuinely empty draft', () => {
    const fresh = { activityTypeId: '', potentiallySent: false, clientRequestId: 'original-uuid' };
    expect(initialSpontaneousActivityChoice(fresh, available)).toEqual({
      ...fresh,
      activityTypeId: 'walking',
    });
    expect(fresh.activityTypeId).toBe('');
  });

  it('never changes a previously selected activity that has since been hidden', () => {
    const draft = { activityTypeId: 'hidden-user-activity', clientRequestId: 'original-uuid' };
    expect(initialSpontaneousActivityChoice(draft, available)).toBe(draft);
  });

  it('never mutates a potentially sent operation or its request UUID', () => {
    const uncertain = {
      activityTypeId: '',
      potentiallySent: true,
      clientRequestId: 'dispatched-uuid',
    };
    expect(initialSpontaneousActivityChoice(uncertain, available)).toBe(uncertain);
  });

  it('does not invent an activity when offline catalog is empty', () => {
    const draft = { activityTypeId: '', clientRequestId: 'original-uuid' };
    expect(initialSpontaneousActivityChoice(draft, [])).toBe(draft);
  });
});
