import { AlertCircleIcon, CheckCircleIcon, ClockIcon, MoreHorizontalIcon } from '@myrte/ui';
import type { ReactNode } from 'react';
import {
  MILESTONE_STATE_LABEL,
  shortDay,
  type Milestone,
  type Situation,
} from '../pages/admin-followup-view';

export type BadgeTone = 'done' | 'adapted' | 'planb' | 'rest' | 'cancelled' | 'now';

/** Étiquette d'état : toujours un libellé, la couleur ne fait que l'appuyer. */
export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

/** État d'un questionnaire dans un tableau : icône et mot, avec la date utile. */
export function MilestoneCell({ milestone }: { milestone: Milestone | undefined }) {
  if (!milestone) return <span className="ms is-upcoming">—</span>;
  const { state } = milestone;
  const Icon =
    state === 'received'
      ? CheckCircleIcon
      : state === 'open'
        ? ClockIcon
        : state === 'missed'
          ? AlertCircleIcon
          : MoreHorizontalIcon;
  return (
    <span className={`ms is-${state}`}>
      <Icon className="ic" size={16} />
      {state === 'upcoming' ? shortDay(milestone.opens_on) : MILESTONE_STATE_LABEL[state]}
      {state === 'upcoming' ? <span className="sr-only"> (à venir)</span> : null}
    </span>
  );
}

export function SituationText({ situation }: { situation: Situation }) {
  return <span className={`situation is-${situation.kind}`}>{situation.label}</span>;
}
