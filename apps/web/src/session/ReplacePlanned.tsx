import { getWeekSessions } from '@myrte/database';
import { ChevronRightIcon } from '@myrte/ui';
import { useEffect, useState } from 'react';
import { formatPlanned, formatPlannedWeek } from '../lib/format-planned';
import { supabase } from '../lib/supabase';
import { mondayOf, todayInZone } from '../trends/weekly-bars';
import { requireWeekSessions, type WeekSessionRow } from '../week/week-read-state';
import { replaceableSessions } from './replace-planned';

/**
 * Facultatif : l'activité remplace une séance prévue cette semaine. Sans séance à remplacer,
 * hors ligne ou en cas d'échec, le bloc ne s'affiche pas et la saisie habituelle reste possible.
 */
export function ReplacePlanned({
  ownerId,
  activities,
  disabled,
  onReplace,
}: {
  ownerId: string;
  activities: { id: string; label: string }[];
  disabled: boolean;
  onReplace: (session: WeekSessionRow) => void;
}) {
  const [rows, setRows] = useState<WeekSessionRow[]>([]);
  const today = todayInZone();

  useEffect(() => {
    let active = true;
    setRows([]);
    void (async () => {
      try {
        const { data, error } = await getWeekSessions(supabase, mondayOf(today));
        if (active && !error) setRows(replaceableSessions(requireWeekSessions(data), today));
      } catch {
        // Bloc facultatif : son absence ne bloque jamais l'enregistrement.
      }
    })();
    return () => {
      active = false;
    };
  }, [ownerId, today]);

  if (rows.length === 0) return null;
  return (
    <details className="more-details">
      <summary>À la place d’une séance prévue ?</summary>
      <p className="ak-fine">
        Choisissez-la : elle sera notée comme adaptée, et votre activité ne comptera qu’une fois.
      </p>
      <ul className="ak-list">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              className="ak-row"
              disabled={disabled}
              onClick={() => onReplace(row)}
            >
              <span>
                <strong>
                  {activities.find((item) => item.id === row.activity_type_id)?.label ?? 'Séance'}
                </strong>
                <small>
                  {row.planned_date
                    ? formatPlanned(row.planned_date, row.planned_time, today)
                    : formatPlannedWeek(row.planned_week_start ?? mondayOf(today))}
                </small>
              </span>
              <ChevronRightIcon size={18} />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
