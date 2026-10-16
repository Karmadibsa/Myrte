import { describe, expect, it } from 'vitest';
import { requireAdminRows, requireAdminSummary } from './admin-read-payload';

describe('admin RPC read-model envelopes', () => {
  it('allows a confirmed empty collection without inventing participant rows', () => {
    expect(requireAdminRows([])).toEqual([]);
    expect(requireAdminRows([{ participant_code: 'SYNTH-1' }])).toHaveLength(1);
  });

  it('does not convert HTTP 200 with null, object or scalar into a false empty state', () => {
    for (const unexpected of [null, undefined, {}, '', false, 42]) {
      expect(() => requireAdminRows(unexpected)).toThrow('admin_read_unconfirmed');
    }
  });

  it('allows a zero-or-one-row summary and rejects multiple summaries', () => {
    expect(requireAdminSummary([])).toBeNull();
    expect(requireAdminSummary([{ participants_count: 2 }]))
      .toEqual({ participants_count: 2 });
    expect(() => requireAdminSummary([{}, {}])).toThrow('admin_summary_ambiguous');
    expect(() => requireAdminSummary(null)).toThrow('admin_read_unconfirmed');
  });
});
