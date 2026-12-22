import { describe, expect, it } from 'vitest';
import { customLabelsNote, parseCustomLabels } from './admin-labels-view';

describe('custom labels', () => {
  it('rejects an unexpected payload', () => {
    expect(() => parseCustomLabels({})).toThrow('admin_custom_labels_payload_invalid');
  });

  it('says how many names are hidden and why', () => {
    expect(customLabelsNote({ distinct_labels: 0, hidden_labels: 0 }, 3)).toContain('Aucun nom');
    expect(customLabelsNote({ distinct_labels: 2, hidden_labels: 0 }, 3)).toBe('');
    expect(customLabelsNote({ distinct_labels: 2, hidden_labels: 1 }, 3)).toContain(
      '1 nom masqué, car moins de 3 personnes l’ont écrit.',
    );
    expect(customLabelsNote({ distinct_labels: 5, hidden_labels: 4 }, 3)).toContain(
      '4 noms masqués, car moins de 3 personnes les ont écrits.',
    );
  });
});
