import { describe, expect, it } from 'vitest';
import { elevationFieldsOf, labelGroupOf } from './session-labels';

describe('étiquettes de séance', () => {
  it('retombent sur « Autre » pour un sport créé ou sans liste', () => {
    expect(labelGroupOf('running')).toBe('running');
    expect(labelGroupOf('dance')).toBe('other');
    expect(labelGroupOf(null)).toBe('other');
    expect(labelGroupOf('toString')).toBe('other');
  });

  it('ne demandent le D− qu’en trail', () => {
    expect(elevationFieldsOf('trail_running')).toEqual({ gain: true, loss: true });
    expect(elevationFieldsOf('cycling')).toEqual({ gain: true, loss: false });
    expect(elevationFieldsOf('running')).toEqual({ gain: false, loss: false });
  });
});
