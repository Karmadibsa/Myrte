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

  it('explains a divergence for a mixed case', () => {
    const text = h1ReasonFr({
      participant_code: 'P01',
      category: 'mixed',
      unforeseen: true,
      adjustment_traced: true,
      c1: 2,
      c2a: 4,
      d1: 7,
      d2: 'none',
      d3: true,
    });
    expect(text).toContain('Divergence');
  });

  it('explains a favorable case with its traces', () => {
    const text = h1ReasonFr({
      participant_code: 'P02',
      category: 'favorable',
      unforeseen: true,
      adjustment_traced: true,
      c1: 2,
      c2a: 4,
      d1: null,
      d2: 'adjusted',
      d3: true,
    });
    expect(text).toBe('Imprévu rencontré, ajustement tracé.');
  });
});
