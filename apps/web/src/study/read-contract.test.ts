import { describe, expect, it } from 'vitest';
import { confirmedStudyWithdrawal, requireStudyRead } from './read-contract';

const participant = {
  participant_code: 'STUDY-SYNTH-1',
  study_version: 'pilot',
  app_version_at_entry: '0.1.0',
  enrolled_at: '2026-10-01T10:00:00Z',
  consent_verified_at: null,
  research_data_allowed: true,
  withdrawn_at: null,
  study_completed_at: null,
};
const action = {
  action_id: 'action-synth-1',
  action_type: 'questionnaire',
  due_at: null,
  status: 'available',
  external_url: null,
  completed_at: null,
};

describe('study read-only server envelope', () => {
  it('accepts a genuine nonparticipant empty result', () => {
    expect(requireStudyRead([], [])).toEqual({ context: null, actions: [] });
  });

  it('accepts one study participant and its scheduled actions', () => {
    expect(requireStudyRead([participant], [action])).toEqual({
      context: participant,
      actions: [action],
    });
  });

  it('rejects transport success with a missing result rather than claiming no participation', () => {
    for (const payload of [null, undefined, {}, '', false]) {
      expect(() => requireStudyRead(payload, [])).toThrow('study_read_unconfirmed');
      expect(() => requireStudyRead([participant], payload)).toThrow('study_read_unconfirmed');
    }
  });

  it('rejects ambiguous participants, orphaned actions and incomplete fields', () => {
    expect(() => requireStudyRead([participant, participant], [])).toThrow(
      'study_read_unconfirmed',
    );
    expect(() => requireStudyRead([], [action])).toThrow('study_read_unconfirmed');
    expect(() => requireStudyRead([{ participant_code: 'SYNTH' }], [])).toThrow(
      'study_read_unconfirmed',
    );
    expect(() => requireStudyRead([participant], [{ ...action, status: 'invalid' }])).toThrow(
      'study_read_unconfirmed',
    );
  });
});

describe('withdrawal receipt', () => {
  it('confirms exactly one server withdrawal timestamp', () => {
    const timestamp = '2026-10-16T18:30:00Z';
    expect(confirmedStudyWithdrawal([{ withdrawn_at: timestamp, already_withdrawn: false }])).toBe(
      timestamp,
    );
  });

  it('refuses absent or ambiguous receipts, without automatically retrying the write', () => {
    for (const receipt of [
      null,
      undefined,
      [],
      [{ withdrawn_at: null }],
      [{ withdrawn_at: 'date-a' }, { withdrawn_at: 'date-b' }],
      { withdrawn_at: 'date-a' },
    ]) {
      expect(confirmedStudyWithdrawal(receipt)).toBeNull();
    }
  });
});
