import { readFileSync } from 'node:fs';
import { SESSION_LABELS } from '@myrte/domain';
import { describe, expect, it } from 'vitest';
import { describeLabels, emptyLabels, readLabels, requireSessionDetails, toggle } from './labels';

const tag = { id: 't1', label: 'Avant le travail', tone: 'plum', created_at: '' } as const;

describe('étiquettes d’une séance', () => {
  it('proposent exactement ce que la base accepte', () => {
    const sql = readFileSync(
      new URL('../../../../supabase/migrations/0152_v2_session_labels.sql', import.meta.url),
      'utf8',
    );
    const block = /insert into private\.session_label_catalog[^;]+;/.exec(sql)?.[0] ?? '';
    const accepted = [...block.matchAll(/\('(\w+)','(\w+)'\)/g)].map((m) => `${m[1]}:${m[2]}`);
    const offered = Object.entries(SESSION_LABELS).flatMap(([group, labels]) =>
      labels.map((label) => `${group}:${label.key}`),
    );
    expect(offered.sort()).toEqual(accepted.sort());
  });

  it('n’envoie que ce que le sport propose', () => {
    const draft = { labels: ['long', 'hills'], tags: ['t1'], gain: '450', loss: '430' };
    expect(readLabels(draft, 'trail_running')).toEqual({
      label_keys: ['long', 'hills'],
      custom_tag_ids: ['t1'],
      elevation_gain_meters: 450,
      elevation_loss_meters: 430,
    });
    expect(readLabels(draft, 'running')).toMatchObject({
      label_keys: ['long'],
      elevation_gain_meters: null,
      elevation_loss_meters: null,
    });
  });

  it('refuse un dénivelé illisible, accepte un champ vide', () => {
    expect(readLabels({ ...emptyLabels, gain: 'beaucoup' }, 'cycling')).toBeNull();
    expect(readLabels({ ...emptyLabels, gain: '-5' }, 'cycling')).toBeNull();
    expect(readLabels(emptyLabels, 'cycling')).toMatchObject({ elevation_gain_meters: null });
  });

  it('résume le choix en une ligne', () => {
    const draft = { labels: ['long'], tags: ['t1'], gain: '450', loss: '' };
    expect(describeLabels(draft, 'trail_running', [tag])).toBe(
      'Sortie longue · Avant le travail · 450 m D+',
    );
    expect(describeLabels(emptyLabels, 'running', [tag])).toBe('');
  });

  it('coche et décoche, et refuse une lecture incomplète', () => {
    expect(toggle(toggle([], 'long'), 'long')).toEqual([]);
    expect(() => requireSessionDetails({ session_id: 'a' })).toThrow();
  });
});
