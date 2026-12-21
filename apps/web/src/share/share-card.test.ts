import { describe, expect, it } from 'vitest';
import type { HistoryRow } from '../history/read-contract';
import { monthCard, sessionCard, shareFileName, weekCard } from './share-card';

const row = (over: Partial<HistoryRow> = {}): HistoryRow => ({
  session_id: crypto.randomUUID(),
  activity_label: 'Course',
  origin: 'planned',
  result_status: 'completed_as_planned',
  display_date: '2026-12-15',
  duration_minutes: 45,
  distance_meters: 7200,
  feeling_score: -4,
  was_moved: false,
  reason_labels: ['Fatigue'],
  company: 'duo',
  used_plan_b: false,
  ...over,
});
const TODAY = '2026-12-16';

describe('cartes à partager', () => {
  it('montre la durée et la distance réelles d’une séance', () => {
    const card = sessionCard(row());
    expect(card.stats).toEqual([
      { value: '45', label: 'minutes' },
      { value: '7,2', label: 'kilomètres' },
    ]);
    expect(card.subtitle).toBe('mardi 15 décembre');
  });

  it('n’affiche jamais le ressenti, les raisons ni avec qui', () => {
    const rows = [row(), row({ result_status: 'completed_adapted' })];
    for (const card of [sessionCard(rows[0]!), weekCard(rows, TODAY), monthCard(rows, TODAY)]) {
      const text = JSON.stringify(card);
      expect(text).not.toMatch(/-4|ressenti|fatigue|duo|à deux/i);
    }
  });

  it('laisse de côté les séances annulées et les autres semaines', () => {
    const card = weekCard(
      [
        row(),
        row({ result_status: 'cancelled' }),
        row({ display_date: '2026-12-13' }),
        row({ display_date: '2026-12-14', used_plan_b: true, result_status: 'completed_adapted' }),
      ],
      TODAY,
    );
    expect(card?.stats[0]).toEqual({ value: '2', label: 'séances' });
    expect(card?.dots).toEqual(['planb', 'done']);
    expect(card?.legend).toEqual(['1 faite', '1 Plan B']);
    expect(card?.subtitle).toBe('Du 14 décembre au 16 décembre');
  });

  it('couvre quatre semaines pleines', () => {
    const card = monthCard(
      [row({ display_date: '2026-11-23' }), row({ display_date: '2026-11-22' })],
      TODAY,
    );
    expect(card?.stats[0]?.value).toBe('1');
  });

  it('ne propose rien quand il n’y a rien à montrer', () => {
    expect(weekCard([row({ result_status: 'cancelled' })], TODAY)).toBeNull();
  });

  it('nomme le fichier sans l’activité', () => {
    expect(shareFileName('session', 'story')).toBe('myrte-seance-story.png');
  });
});
