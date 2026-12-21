import { describe, expect, it } from 'vitest';
import { localIsoDate, periodLabel } from './challenge-labels';

describe('challenge labels', () => {
  it('uses the day of the device, not the UTC day', () => {
    expect(localIsoDate(new Date(2026, 11, 5, 0, 30))).toBe('2026-12-05');
  });

  it('says in French where the challenge stands', () => {
    const label = (today: string) => periodLabel('2026-12-14', '2026-12-28', today);
    expect(label('2026-12-21')).toBe('Jusqu’au 28 déc. · encore 7 jours');
    expect(label('2026-12-27')).toBe('Jusqu’au 28 déc. · encore 1 jour');
    expect(label('2026-12-28')).toBe('Dernier jour');
    expect(label('2026-12-29')).toBe('Terminé le 28 déc.');
    expect(label('2026-12-01')).toBe('Du 14 déc. au 28 déc.');
  });
});
