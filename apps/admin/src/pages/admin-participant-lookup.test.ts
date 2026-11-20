import { describe, expect, it } from 'vitest';
import {
  currentParticipantLookup,
  requireMatchingParticipantSummary,
  type AdminParticipantLookup,
} from './admin-participant-lookup';

type Summary = { participant_code: string; weeks_since_enrollment: number };

const original: AdminParticipantLookup<Summary> = {
  participantCode: 'SYNTH-A',
  phase: 'ready',
  value: { participant_code: 'SYNTH-A', weeks_since_enrollment: 4 },
  error: null,
};

describe('participant detail read-only scope', () => {
  it('shows only the code whose server result was actually received', () => {
    expect(currentParticipantLookup('SYNTH-A', original)).toEqual(original);
  });

  it('does not flash a previous participant after navigating to another code', () => {
    expect(currentParticipantLookup('SYNTH-B', original)).toEqual({
      participantCode: 'SYNTH-B',
      phase: 'loading',
      value: null,
      error: null,
    });
  });

  it('hides participant data when a request fails or is still loading', () => {
    for (const phase of ['error', 'loading'] as const) {
      expect(currentParticipantLookup('SYNTH-A', { ...original, phase }).value).toBeNull();
    }
  });

  it('distinguishes server absence from server error', () => {
    expect(
      currentParticipantLookup('SYNTH-A', {
        ...original,
        value: null,
      }),
    ).toMatchObject({ phase: 'ready', value: null, error: null });
    expect(currentParticipantLookup(undefined, original)).toMatchObject({
      phase: 'error',
      value: null,
      error: 'Participant non précisé.',
    });
  });
});

describe('participant identity returned by read-only SQL RPC', () => {
  it('accepts zero or one correctly identified participant', () => {
    expect(requireMatchingParticipantSummary('SYNTH-A', [])).toBeNull();
    expect(
      requireMatchingParticipantSummary('SYNTH-A', [
        { participant_code: 'SYNTH-A', weeks_since_enrollment: 4 },
      ]),
    ).toEqual({ participant_code: 'SYNTH-A', weeks_since_enrollment: 4 });
  });

  it('does not display unrelated participant data under a requested code', () => {
    expect(() =>
      requireMatchingParticipantSummary('SYNTH-B', [
        { participant_code: 'SYNTH-A', weeks_since_enrollment: 4 },
      ]),
    ).toThrow('admin_participant_receipt_mismatch');
  });

  it('rejects ambiguous or malformed receipts even with HTTP success', () => {
    expect(() => requireMatchingParticipantSummary('SYNTH-A', null)).toThrow(
      'admin_read_unconfirmed',
    );
    expect(() =>
      requireMatchingParticipantSummary('SYNTH-A', [
        { participant_code: 'SYNTH-A' },
        { participant_code: 'SYNTH-A' },
      ]),
    ).toThrow('admin_summary_ambiguous');
    expect(() => requireMatchingParticipantSummary('', [])).toThrow(
      'admin_participant_code_required',
    );
  });
});
