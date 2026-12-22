import { z } from 'zod';
import { elevationFieldsOf, labelsOf, type LabelGroup } from '@myrte/domain';
import type {
  CustomTagRow,
  RoutineSlotDetails,
  SessionDetails,
  SessionDetailsInput,
} from '@myrte/database';

const elevation = z.number().int().min(0).max(20_000).nullable();
const shape = {
  label_keys: z.array(z.string()),
  custom_tag_ids: z.array(z.string()),
  elevation_gain_meters: elevation,
  elevation_loss_meters: elevation,
};
const sessionSchema = z.object({ session_id: z.string(), label_group: z.string(), ...shape });
const slotsSchema = z.array(z.object({ slot_id: z.string(), ...shape }));

export function requireSessionDetails(value: unknown): SessionDetails {
  return sessionSchema.parse(value);
}
export function requireRoutineDetails(value: unknown): RoutineSlotDetails[] {
  return slotsSchema.parse(value);
}

/** La saisie en cours : les mètres restent du texte tant qu'ils ne sont pas relus. */
export type LabelsDraft = { labels: string[]; tags: string[]; gain: string; loss: string };

export const emptyLabels: LabelsDraft = { labels: [], tags: [], gain: '', loss: '' };

export const draftFromDetails = (details: SessionDetailsInput): LabelsDraft => ({
  labels: details.label_keys,
  tags: details.custom_tag_ids,
  gain: details.elevation_gain_meters?.toString() ?? '',
  loss: details.elevation_loss_meters?.toString() ?? '',
});

const meters = (text: string): number | null | undefined => {
  const value = text.trim().replace(/\s/g, '');
  if (!value) return null;
  return /^\d{1,5}$/.test(value) && Number(value) <= 20_000 ? Number(value) : undefined;
};

/** `null` si un dénivelé est illisible. Ce que le sport ne propose pas n'est jamais envoyé. */
export function readLabels(draft: LabelsDraft, group: LabelGroup): SessionDetailsInput | null {
  const fields = elevationFieldsOf(group);
  const gain = fields.gain ? meters(draft.gain) : null;
  const loss = fields.loss ? meters(draft.loss) : null;
  if (gain === undefined || loss === undefined) return null;
  const known = labelsOf(group);
  return {
    label_keys: draft.labels.filter((key) => known.some((label) => label.key === key)),
    custom_tag_ids: draft.tags,
    elevation_gain_meters: gain,
    elevation_loss_meters: loss,
  };
}

export const ELEVATION_ERROR = 'Indiquez un dénivelé en mètres, par exemple 350.';

/** « Sortie longue · Avant le travail · 450 m D+ », vide s'il n'y a rien. */
export function describeLabels(
  draft: LabelsDraft,
  group: LabelGroup,
  tags: readonly CustomTagRow[],
): string {
  const input = readLabels(draft, group);
  return [
    ...labelsOf(group)
      .filter((label) => draft.labels.includes(label.key))
      .map((label) => label.label),
    ...tags.filter((tag) => draft.tags.includes(tag.id)).map((tag) => tag.label),
    input?.elevation_gain_meters ? `${input.elevation_gain_meters} m D+` : '',
    input?.elevation_loss_meters ? `${input.elevation_loss_meters} m D−` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export const toggle = (list: readonly string[], item: string): string[] =>
  list.includes(item) ? list.filter((known) => known !== item) : [...list, item];
