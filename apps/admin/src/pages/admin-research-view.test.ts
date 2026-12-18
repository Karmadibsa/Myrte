import { describe, expect, it } from 'vitest';
import { funnelRetention, h1ReasonFr, parseFunnel, parseH1, parseH2 } from './admin-research-view';

describe('admin research view helpers', () => {
  it('rejects malformed payloads', () => {
    expect(() => parseFunnel(null)).toThrow('admin_funnel_payload_invalid');
    expect(() => parseH1({ counts: {} })).toThrow('admin_h1_payload_invalid');
    expect(() => parseH2([])).toThrow('admin_h2_payload_invalid');
  });

  it('computes retention between funnel steps', () => {
    const steps = [{ count: 10 }, { count: 8 }, { count: 0 }];
    expect(funnelRetention(steps, 0)).toBeNull();
    expect(funnelRetention(steps, 1)).toBe(80);
    expect(funnelRetention(steps, 2)).toBe(0);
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

  it('explains a favorable case with its scores', () => {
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
    expect(text).toContain('C2a 4/5');
    expect(text).toContain('ajustement tracé');
  });
});
