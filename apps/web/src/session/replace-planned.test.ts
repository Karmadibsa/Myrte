import { describe, expect, it } from 'vitest';
import type { WeekSessionRow } from '../week/week-read-state';
import { replaceableSessions, replacementOf, replacementPatch } from './replace-planned';

const row = (patch: Partial<WeekSessionRow>): WeekSessionRow => ({
  id: 'a',
  activity_type_id: 'run',
  origin: 'planned',
  planning_precision: 'date',
  planned_date: '2026-12-22',
  planned_time: null,
  planned_week_start: null,
  actual_started_at: null,
  result_status: null,
  current_planning_state: 'scheduled',
  created_at: '2026-12-20T10:00:00Z',
  ...patch,
});

describe('remplacer une séance prévue', () => {
  it('propose seulement les séances prévues, sans réponse et déjà arrivées', () => {
    const rows = [
      row({ id: 'hier', planned_date: '2026-12-21' }),
      row({ id: 'jour' }),
      row({ id: 'demain', planned_date: '2026-12-23' }),
      row({ id: 'faite', result_status: 'completed_as_planned' }),
      row({ id: 'spontanée', origin: 'spontaneous' }),
      row({ id: 'libre', planned_date: null, planning_precision: 'week' }),
    ];
    expect(replaceableSessions(rows, '2026-12-22').map((item) => item.id)).toEqual([
      'jour',
      'hier',
      'libre',
    ]);
  });

  it('refuse un état de navigation inattendu', () => {
    const good = { activityTypeId: 'bike', duration: '40', distance: '', feeling: '-2' };
    expect(replacementOf({ replacement: good })).toEqual(good);
    expect(replacementOf(null)).toBeNull();
    expect(replacementOf({ replacement: { ...good, duration: '40 min' } })).toBeNull();
    expect(replacementOf({ replacement: { ...good, feeling: '9' } })).toBeNull();
    expect(replacementOf({ replacement: { ...good, distance: 12 } })).toBeNull();
  });

  it('adapte la séance prévue et ne remplit que ce qui a été saisi', () => {
    expect(
      replacementPatch(
        { activityTypeId: 'bike', duration: '40', distance: '', feeling: '' },
        'run',
      ),
    ).toEqual({
      status: 'completed_adapted',
      changedActivity: true,
      actualActivityTypeId: 'bike',
      actualDuration: '40',
    });
    expect(
      replacementPatch({ activityTypeId: 'run', duration: '', distance: '', feeling: '' }, 'run'),
    ).toEqual({ status: 'completed_adapted', changedActivity: false, actualActivityTypeId: '' });
    expect(
      replacementPatch({ activityTypeId: '', duration: '', distance: '', feeling: '' }, 'run'),
    ).toEqual({ status: 'completed_adapted' });
  });
});
