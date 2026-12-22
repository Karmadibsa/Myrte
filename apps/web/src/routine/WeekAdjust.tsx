import { useCallback } from 'react';
import { Link } from 'react-router';
import { SlidersIcon } from '@myrte/ui';
import { getMyWeekContract } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { useLazySheet } from '../sheets/useLazySheet';
import { requireWeekContract } from './routine';
import type { WeekAdjustSheetProps } from './WeekAdjustSheet';
import './routine.css';

const silent = () => 'week_contract_unavailable';
const loadSheet = () => import('./WeekAdjustSheet').then((module) => module.WeekAdjustSheet);

/** Sous les jours : alléger ou mettre en pause cette semaine, et rejoindre la semaine-type. */
export function WeekAdjust({ weekStart }: { weekStart: string }) {
  const load = useCallback(async () => {
    const result = await getMyWeekContract(supabase, weekStart);
    if (result.error) throw result.error;
    return requireWeekContract(result.data);
  }, [weekStart]);
  const { data, retry } = usePrivateRead(load, silent);
  const sheet = useLazySheet<WeekAdjustSheetProps>(loadSheet);

  // Facultatif : sans réponse du serveur, la semaine reste lisible sans ces deux liens.
  return (
    <div className="ak-week-adjust">
      {data?.paused ? (
        <p className="ak-tag">Semaine en pause</p>
      ) : data?.target_count != null ? (
        <p className="ak-tag">
          Semaine allégée : {data.target_count} séance{data.target_count > 1 ? 's' : ''}
        </p>
      ) : null}
      {data && !data.locked && (data.planned_count > 0 || data.paused) ? (
        <button type="button" className="link" onClick={sheet.show}>
          <SlidersIcon size={16} /> Adapter ma semaine
        </button>
      ) : null}
      {data ? (
        <Link className="link" to="/objectifs?volet=semaine">
          {data.has_routine ? 'Ma semaine-type' : 'Préparer ma semaine-type'}
        </Link>
      ) : null}
      {sheet.failed ? <p role="alert">Cet écran n’a pas pu s’ouvrir. Réessayez.</p> : null}
      {sheet.Sheet && data ? (
        <sheet.Sheet open={sheet.open} onClose={sheet.hide} contract={data} onSaved={retry} />
      ) : null}
    </div>
  );
}
