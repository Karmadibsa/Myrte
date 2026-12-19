import { describe, expect, it } from 'vitest';
import { parseBodyMetricsState, parseWeightInput } from './read-contract';

describe('parseBodyMetricsState', () => {
  it('lit un état sans consentement', () => {
    expect(parseBodyMetricsState({ consent: null, entries: [] })).toEqual({
      consent: null,
      entries: [],
    });
  });
  it('lit un consentement et des mesures', () => {
    const s = parseBodyMetricsState({
      consent: { notice_version: 'body-metrics-v1', granted_at: '2026-12-19T10:00:00Z' },
      entries: [{ metric: 'weight_kg', value: 72.4, recorded_on: '2026-12-19' }],
    });
    expect(s?.consent?.notice_version).toBe('body-metrics-v1');
    expect(s?.entries).toEqual([{ recorded_on: '2026-12-19', value: 72.4 }]);
  });
  it('refuse une enveloppe malformée', () => {
    expect(parseBodyMetricsState(null)).toBeNull();
    expect(parseBodyMetricsState({ consent: null })).toBeNull();
    expect(parseBodyMetricsState({ consent: {}, entries: [] })).toBeNull();
    expect(
      parseBodyMetricsState({ consent: null, entries: [{ metric: 'waist_cm', value: 1 }] }),
    ).toBeNull();
  });
});

describe('parseWeightInput', () => {
  it('accepte la virgule et arrondit au dixième', () => {
    expect(parseWeightInput('72,46')).toBe(72.5);
    expect(parseWeightInput(' 80 ')).toBe(80);
  });
  it('refuse hors bornes ou non numérique', () => {
    expect(parseWeightInput('')).toBeNull();
    expect(parseWeightInput('abc')).toBeNull();
    expect(parseWeightInput('19')).toBeNull();
    expect(parseWeightInput('501')).toBeNull();
  });
});
