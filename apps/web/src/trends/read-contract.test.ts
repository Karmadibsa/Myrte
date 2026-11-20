import { describe, expect, it } from 'vitest';
import { requireOwnTrends, requireTrendEvidenceDetails } from './read-contract';

const owner = '11111111-1111-4111-8111-111111111111';
const trend = {
  id: '22222222-2222-4222-8222-222222222222',
  user_id: owner,
  title: 'Organisation souple',
  statement: 'Les changements observés sont proposés à votre appréciation.',
  numerator: 3,
  denominator: 5,
  status: 'new',
};
const evidence = {
  evidence_id: '33333333-3333-4333-8333-333333333333',
  evidence_type: 'session',
  session_id: null,
  activity_label: 'Marche',
  session_date: '2026-10-12',
  planning_event_type: null,
  reason_label: null,
};

describe('private trends server read contract', () => {
  it('accepts only verified owner rows and a genuinely empty response', () => {
    expect(requireOwnTrends([], owner)).toEqual([]);
    expect(requireOwnTrends([trend], owner)).toEqual([trend]);
  });

  it('rejects another user, null envelope, duplicated ids and missing statements', () => {
    for (const rows of [
      null,
      undefined,
      {},
      [{ ...trend, user_id: 'other-account' }],
      [trend, trend],
      [{ ...trend, title: '' }],
      [{ ...trend, statement: null }],
      [{ ...trend, status: 'unrecognized' }],
      [{ ...trend, numerator: -1 }],
      [{ ...trend, numerator: Number.NaN }],
      [{ ...trend, denominator: 1.5 }],
    ]) {
      expect(() => requireOwnTrends(rows, owner)).toThrow('trends_read_unconfirmed');
    }
    expect(() => requireOwnTrends([trend], '')).toThrow('trends_read_unconfirmed');
  });

  it('accepts the supported user-feedback statuses and nullable counts', () => {
    const statuses = [
      'new',
      'viewed',
      'relevant',
      'not_relevant',
      'unsure',
      'adjusted',
      'archived',
    ];
    expect(
      requireOwnTrends(
        statuses.map((status, i) => ({
          ...trend,
          id: `trend-${i}`,
          status,
          numerator: null,
          denominator: null,
        })),
        owner,
      ),
    ).toHaveLength(statuses.length);
  });
});

describe('read-only trend evidence RPC contract', () => {
  it('distinguishes a verified empty response from a missing one', () => {
    expect(requireTrendEvidenceDetails([])).toEqual([]);
    expect(requireTrendEvidenceDetails([evidence])).toEqual([evidence]);
    expect(() => requireTrendEvidenceDetails(null)).toThrow('trend_evidence_read_unconfirmed');
    expect(() => requireTrendEvidenceDetails({})).toThrow('trend_evidence_read_unconfirmed');
  });

  it('refuses malformed, duplicated or impossible-date evidence', () => {
    for (const rows of [
      [evidence, evidence],
      [{ ...evidence, evidence_id: null }],
      [{ ...evidence, evidence_type: '' }],
      [{ ...evidence, session_date: '2026-02-31' }],
      [{ ...evidence, activity_label: 10 }],
      [{ ...evidence, planning_event_type: [] }],
      [{ ...evidence, reason_label: false }],
    ]) {
      expect(() => requireTrendEvidenceDetails(rows)).toThrow('trend_evidence_read_unconfirmed');
    }
  });

  it('allows a planning-event-only proof with an omitted session label', () => {
    expect(
      requireTrendEvidenceDetails([
        {
          ...evidence,
          session_id: null,
          activity_label: null,
          session_date: null,
          planning_event_type: 'moved',
        },
      ]),
    ).toHaveLength(1);
  });
});
