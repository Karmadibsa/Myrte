import type { CustomTagRow, CustomTagTone } from '@myrte/database';

export const MAX_CUSTOM_TAGS = 30;

export const CUSTOM_TAG_TONES: ReadonlyArray<{ value: CustomTagTone; label: string }> = [
  { value: 'plum', label: 'Myrte' },
  { value: 'mint', label: 'Sauge' },
  { value: 'sky', label: 'Ciel' },
  { value: 'amber', label: 'Ambre' },
  { value: 'neutral', label: 'Neutre' },
];

const VALID_TONES = new Set<CustomTagTone>(['plum', 'mint', 'sky', 'amber', 'neutral']);

/** Validates a candidate personal tag label against length, quota, and duplicates. */
export function validateCustomTagLabel(
  rawLabel: string,
  existing: ReadonlyArray<{ label: string }>,
): string | null {
  const trimmed = rawLabel.trim();
  if (!trimmed) {
    return 'Donnez un nom court à votre tag.';
  }
  if (trimmed.length > 40) {
    return 'Un tag ne peut pas dépasser 40 caractères.';
  }
  if (existing.length >= MAX_CUSTOM_TAGS) {
    return 'Limite de 30 tags personnels atteinte.';
  }
  const normalized = trimmed.toLowerCase();
  if (existing.some((item) => item.label.trim().toLowerCase() === normalized)) {
    return 'Ce tag existe déjà.';
  }
  return null;
}

/** Filters and validates custom tag rows returned by the database RPC. */
export function requireCustomTags(data: unknown): CustomTagRow[] {
  if (!Array.isArray(data)) return [];
  const rows: CustomTagRow[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (
      typeof record.id === 'string' &&
      typeof record.label === 'string' &&
      typeof record.created_at === 'string'
    ) {
      const tone = VALID_TONES.has(record.tone as CustomTagTone)
        ? (record.tone as CustomTagTone)
        : 'plum';
      rows.push({
        id: record.id,
        label: record.label,
        tone,
        created_at: record.created_at,
      });
    }
  }
  return rows;
}
