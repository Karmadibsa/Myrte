import { describe, expect, it } from 'vitest';
import { formatPlanned, formatPlannedWeek } from './format-planned';

describe('formatPlanned', () => {
  it('dit « aujourd’hui » avec l’heure', () => {
    expect(formatPlanned('2026-12-19', '18:00:00', '2026-12-19')).toBe('aujourd’hui, 18 h');
  });
  it('écrit la date en français sans valeur brute', () => {
    expect(formatPlanned('2026-12-16', null, '2026-12-19')).toBe('mercredi 16 décembre');
    expect(formatPlanned('2026-12-16', '07:30:00')).toBe('mercredi 16 décembre, 7 h 30');
  });
  it('gère le jour libre et la semaine', () => {
    expect(formatPlanned(null)).toBe('Jour libre');
    expect(formatPlannedWeek('2026-12-14')).toBe('semaine du 14 décembre');
  });
});
