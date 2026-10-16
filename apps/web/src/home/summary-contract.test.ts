import { describe, expect, it } from 'vitest';
import { requireHomeSummary } from './summary-contract';

const valid = {
  today: '2026-10-16',
  planned_next: [{
    id: 'synthetic-planned',
    planned_date: null,
    planned_time: null,
    planned_week_start: '2026-10-12',
  }],
  pending_results: [],
  weekly_review_completed: false,
  latest_new_trend: null,
  study_actions: [],
};

describe('home summary JSONB contract', () => {
  it('accepts a valid server summary without imposing a program', () => {
    expect(requireHomeSummary(valid)).toEqual(valid);
    expect(requireHomeSummary({ ...valid, planned_next: [], weekly_review_completed: true }))
      .toMatchObject({ planned_next: [], weekly_review_completed: true });
  });

  it('accepts optional trend and available study action', () => {
    const summary = {
      ...valid,
      latest_new_trend: {
        id: 'synthetic-trend', title: 'Constat', statement: 'Rythme plus régulier',
        numerator: 3, denominator: 4,
      },
      study_actions: [{ id: 'synthetic-action', action_type: 'checkin',
        due_at: null, status: 'available' }],
    };
    expect(requireHomeSummary(summary).study_actions).toHaveLength(1);
  });

  it('never turns null or malformed RPC envelopes into a false empty day', () => {
    for (const value of [null, undefined, [], {}, false, 'invalid']) {
      expect(() => requireHomeSummary(value)).toThrow('home_summary_unconfirmed');
    }
  });

  it('rejects missing review status or missing action arrays instead of lying', () => {
    const { study_actions: _ignored, ...withoutStudyActions } = valid;
    expect(() => requireHomeSummary(withoutStudyActions)).toThrow('home_summary_unconfirmed');
    expect(() => requireHomeSummary({ ...valid, weekly_review_completed: null }))
      .toThrow('home_summary_unconfirmed');
    expect(() => requireHomeSummary({ ...valid, pending_results: null }))
      .toThrow('home_summary_unconfirmed');
    expect(() => requireHomeSummary({ ...valid, planned_next: [{}] }))
      .toThrow('home_summary_unconfirmed');
  });

  it('rejects missing trend statements and incomplete upcoming session rows', () => {
    expect(() => requireHomeSummary({
      ...valid, latest_new_trend: { id: 'trend', statement: null },
    })).toThrow('home_summary_unconfirmed');
    expect(() => requireHomeSummary({
      ...valid, planned_next: [{ id: 'synthetic', planned_date: null, planned_time: null }],
    })).toThrow('home_summary_unconfirmed');
  });
});
