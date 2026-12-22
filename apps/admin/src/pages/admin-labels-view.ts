import type { AdminCustomLabels } from '@myrte/database';

export function parseCustomLabels(value: unknown): AdminCustomLabels {
  const v = value as AdminCustomLabels | null;
  if (!v || typeof v.min_people !== 'number' || !Array.isArray(v.groups)) {
    throw new Error('admin_custom_labels_payload_invalid');
  }
  return v;
}

/** Ce qui n'est pas affiché, et pourquoi. */
export function customLabelsNote(
  group: Pick<AdminCustomLabels['groups'][number], 'distinct_labels' | 'hidden_labels'>,
  minPeople: number,
): string {
  if (group.distinct_labels === 0) return 'Aucun nom créé pour l’instant.';
  if (group.hidden_labels === 0) return '';
  const many = group.hidden_labels > 1;
  return `${group.hidden_labels} ${many ? 'noms masqués' : 'nom masqué'}, car moins de ${minPeople} personnes ${many ? 'les ont écrits' : 'l’ont écrit'}. Un nom rare pourrait désigner quelqu’un.`;
}
