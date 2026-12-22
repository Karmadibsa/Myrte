import { describe, expect, it } from 'vitest';
import { challengePeriod, localIsoDate, periodLabel } from './challenge-labels';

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

  it('covers whole weeks, from Monday to Sunday', () => {
    const wednesday = new Date(2026, 11, 23, 0, 30);
    expect(challengePeriod('now', 1, wednesday)).toEqual({
      startsOn: '2026-12-21',
      endsOn: '2026-12-27',
    });
    expect(challengePeriod('monday', 4, wednesday)).toEqual({
      startsOn: '2026-12-28',
      endsOn: '2027-01-24',
    });
    // Le dimanche appartient à la semaine qui se termine.
    expect(challengePeriod('now', 1, new Date(2026, 11, 27, 12)).startsOn).toBe('2026-12-21');
  });
});
