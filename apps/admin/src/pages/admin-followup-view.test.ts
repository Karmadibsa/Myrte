import { describe, expect, it } from 'vitest';
import type { AdminMilestoneState, AdminParticipantFollowup } from '@myrte/database';
import {
  biggestGap,
  followupSituation,
  funnelRows,
  openMilestones,
  parseFollowup,
  type FollowupParticipant,
} from './admin-followup-view';
import { buildParticipantRows, type ParticipantRecord } from './admin-participants-view';

function person(
  code: string,
  day: number,
  states: AdminMilestoneState[],
  closes = '2026-12-25',
): FollowupParticipant {
  return {
    participant_code: code,
    j1: '2026-12-07',
    study_day: day,
    milestones: (['J0', 'J14', 'J28', 'J42'] as const).map((key, i) => ({
      key,
      state: states[i]!,
      opens_on: '2026-12-20',
      closes_on: closes,
    })),
  };
}

const followup: AdminParticipantFollowup = {
  as_of: '2026-12-21',
  participants: [
    person('P01', 5, ['received', 'upcoming', 'upcoming', 'upcoming']),
    person('P02', 15, ['received', 'open', 'upcoming', 'upcoming']),
    person('P03', 15, ['received', 'open', 'upcoming', 'upcoming'], '2026-12-23'),
    person('P04', 22, ['received', 'missed', 'upcoming', 'upcoming']),
    person('P05', 50, ['received', 'received', 'received', 'missed']),
  ],
};

describe('participant follow-up view', () => {
  it('rejects a malformed payload instead of showing an empty study', () => {
    expect(() => parseFollowup(null)).toThrow('admin_followup_payload_invalid');
    expect(() => parseFollowup({ as_of: '2026-12-21', participants: [{}] })).toThrow();
    expect(parseFollowup(followup)).toBe(followup);
  });

  it('says what matters first: still possible, then missed, then next step', () => {
    const [p1, p2, , p4, p5] = followup.participants;
    expect(followupSituation(p2!)).toMatchObject({ kind: 'open', until: '2026-12-25' });
    expect(followupSituation(p4!)).toMatchObject({ kind: 'missed', label: 'J14 manqué' });
    expect(followupSituation(p1!).kind).toBe('waiting');
    // J42 n'entre pas dans H1 : le manquer ne demande pas de suivi.
    expect(followupSituation(p5!).kind).toBe('complete');
  });

  it('groups open questionnaires by milestone with the earliest deadline', () => {
    expect(openMilestones(followup)).toEqual([
      { key: 'J14', codes: ['P02', 'P03'], firstClose: '2026-12-23', lastClose: '2026-12-25' },
    ]);
  });

  it('does not count people who have not reached a step as lost', () => {
    const rows = funnelRows(
      {
        enrolled: 5,
        steps: [
          { key: 's3', label: 'Actifs semaine 3', count: 2 },
          { key: 'j14', label: 'Point J14–J18', count: 1 },
          { key: 'j28', label: 'Bilan J28–J32', count: 1 },
        ],
      },
      followup,
    )!;
    // Semaine 3 à partir du jour 15 : seul P01 n'y est pas.
    expect(rows[0]).toMatchObject({ notYet: 1, missing: 2, open: 0 });
    expect(rows[1]).toMatchObject({ notYet: 1, missing: 1, open: 2 });
    expect(rows[2]).toMatchObject({ notYet: 4, missing: 0, open: 0 });
    for (const r of rows) expect(r.count + r.open + r.missing + r.notYet).toBe(5);
    expect(biggestGap(rows)?.key).toBe('s3');
    expect(biggestGap([rows[2]!])).toBeNull();
    expect(funnelRows({ enrolled: 5, steps: [] }, null)).toBeNull();
  });

  it('lists the most urgent people first and those outside the follow-up last', () => {
    const record = (code: string, extra: Partial<ParticipantRecord> = {}): ParticipantRecord => ({
      participant_code: code,
      study_version: 't',
      enrolled_at: '2026-12-01T00:00:00Z',
      consent_verified_at: '2026-12-01T00:00:00Z',
      withdrawn_at: null,
      study_completed_at: null,
      research_data_allowed: true,
      ...extra,
    });
    const rows = buildParticipantRows(
      [
        record('P00', { withdrawn_at: '2026-12-10T00:00:00Z' }),
        ...followup.participants.map((p) => record(p.participant_code)),
        record('P06', { consent_verified_at: null }),
      ],
      followup,
    );
    expect(rows.map((r) => r.code)).toEqual(['P03', 'P02', 'P04', 'P01', 'P05', 'P00', 'P06']);
    expect(rows.map((r) => r.group)).toEqual([
      'open',
      'open',
      'missed',
      'on_track',
      'on_track',
      'off',
      'off',
    ]);
    expect(rows.at(-2)!.note).toBe('Retiré');
    expect(rows.at(-1)!.note).toBe('Consentement à vérifier');
  });
});
