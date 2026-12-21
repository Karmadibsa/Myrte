import { describe, expect, it } from 'vitest';
import { sessionMark } from './session-mark';

const planned = {
  planning_precision: 'date' as const,
  planned_date: '2026-12-21',
  result_status: null,
};

describe('sessionMark', () => {
  it('distingue passée, aujourd’hui et à venir quand aucun résultat n’est saisi', () => {
    expect(sessionMark(planned, '2026-12-22').label).toBe('À renseigner');
    expect(sessionMark(planned, '2026-12-21').state).toBe('now');
    expect(sessionMark(planned, '2026-12-20').label).toBe('Prévue');
  });
  it('garde les résultats distincts, quelle que soit la date', () => {
    const label = (result_status: string) =>
      sessionMark({ ...planned, result_status }, '2026-12-22').label;
    expect(label('completed_as_planned')).toBe('Réalisée comme prévu');
    expect(label('completed_adapted')).toBe('Réalisée avec adaptation');
    expect(label('completed_spontaneous')).toBe('Spontanée');
    expect(label('cancelled')).toBe('Annulée');
  });
  it('laisse « à placer » une séance sans jour', () => {
    const week = { planning_precision: 'week' as const, planned_date: null, result_status: null };
    expect(sessionMark(week, '2026-12-22').label).toBe('À placer');
  });
});
