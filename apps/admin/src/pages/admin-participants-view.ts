import type { AdminParticipantFollowup } from '@myrte/database';
import { PARTICIPANT_STATUS_LABEL, participantStatus } from './admin-filter';
import {
  compareSituations,
  followupSituation,
  type FollowupParticipant,
  type Situation,
} from './admin-followup-view';

export type ParticipantRecord = {
  participant_code: string;
  study_version: string;
  enrolled_at: string;
  consent_verified_at: string | null;
  withdrawn_at: string | null;
  study_completed_at: string | null;
  research_data_allowed: boolean;
};

export const PARTICIPANT_GROUPS = ['open', 'missed', 'on_track', 'off'] as const;
export type ParticipantGroup = (typeof PARTICIPANT_GROUPS)[number];

export const GROUP_LABEL: Record<ParticipantGroup, string> = {
  open: 'Questionnaire à rendre',
  missed: 'Questionnaire manqué',
  on_track: 'À jour',
  off: 'Hors suivi',
};

export type ParticipantRow = {
  code: string;
  group: ParticipantGroup;
  followup: FollowupParticipant | null;
  situation: Situation | null;
  /** Pourquoi la personne n'est pas suivie (retirée, données désactivées, consentement). */
  note: string;
};

/** Une ligne par personne, les situations les plus pressées en premier, les retraits à la fin. */
export function buildParticipantRows(
  list: readonly ParticipantRecord[],
  followup: AdminParticipantFollowup,
): ParticipantRow[] {
  const byCode = new Map(followup.participants.map((p) => [p.participant_code, p]));
  return list
    .map((record): ParticipantRow => {
      const entry = byCode.get(record.participant_code) ?? null;
      const situation = entry ? followupSituation(entry) : null;
      const status = participantStatus(record);
      return {
        code: record.participant_code,
        followup: entry,
        situation,
        group: !situation
          ? 'off'
          : situation.kind === 'open' || situation.kind === 'missed'
            ? situation.kind
            : 'on_track',
        note:
          status === 'withdrawn' || status === 'research_off'
            ? PARTICIPANT_STATUS_LABEL[status]
            : 'Consentement à vérifier',
      };
    })
    .sort((a, b) => {
      if (a.situation && b.situation) {
        return compareSituations(a.situation, b.situation) || a.code.localeCompare(b.code);
      }
      return Number(!a.situation) - Number(!b.situation) || a.code.localeCompare(b.code);
    });
}
