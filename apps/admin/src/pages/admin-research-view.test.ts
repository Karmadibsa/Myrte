import { describe, expect, it } from 'vitest';
import { h1Reading, h1ReasonFr, parseFunnel, parseH1, parseH2 } from './admin-research-view';

describe('admin research view helpers', () => {
  it('rejects malformed payloads', () => {
    expect(() => parseFunnel(null)).toThrow('admin_funnel_payload_invalid');
    expect(() => parseH1({ counts: {} })).toThrow('admin_h1_payload_invalid');
    expect(() => parseH2([])).toThrow('admin_h2_payload_invalid');
  });

  it('reads the H1 verdict: majority needed, missing cases, still provisional', () => {
    const counts = { favorable: 2, unfavorable: 1, mixed: 3, not_evaluable: 1, pending: 4 };
    expect(h1Reading({ counts, evaluable: 6 })).toMatchObject({
      majority: 4,
      missingCases: 0,
      provisional: true,
    });
    expect(h1Reading({ counts: { ...counts, pending: 0 }, evaluable: 3 })).toMatchObject({
      majority: 2,
      missingCases: 2,
      provisional: false,
    });
  });

  it('explains each case with the rule that decided it', () => {
    expect(h1ReasonFr({ reason: 'divergence', needs_reading: false, c1: 2 })).toContain('aucun');
    expect(h1ReasonFr({ reason: 'favorable', needs_reading: false, c1: 2 })).toBe(
      'Imprévu ajusté, retour positif, saisie légère.',
    );
  });

  it('names a heavy entry load when it is what blocks a case', () => {
    expect(h1ReasonFr({ reason: 'partial', needs_reading: false, c1: 5 })).toContain('trop lourde');
  });

  it('asks the researcher to read a free comment instead of interpreting it', () => {
    expect(h1ReasonFr({ reason: 'final_missing', needs_reading: true, c1: null })).toContain(
      'à lire',
    );
  });
});
