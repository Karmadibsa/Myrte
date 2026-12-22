import { useState } from 'react';
import { Sheet } from '@myrte/ui';
import { setMyWeekPause, type WeekContract } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

export type WeekAdjustSheetProps = {
  open: boolean;
  onClose: () => void;
  contract: WeekContract;
  onSaved: () => void;
};

/** Trois états, réversibles à tout moment. Aucune séance n'est annulée (CDC V2 §8.1). */
export function WeekAdjustSheet({ open, onClose, contract, onSaved }: WeekAdjustSheetProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const planned = contract.planned_count;
  const lighter = Array.from({ length: Math.max(planned - 1, 0) }, (_, index) => index + 1);
  const asPlanned = !contract.paused && contract.target_count === null;

  async function choose(paused: boolean, targetCount: number | null) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await setMyWeekPause(supabase, {
        weekStart: contract.week_start,
        paused,
        targetCount,
      });
      if (result.error) throw result.error;
      onSaved();
      onClose();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Adapter ma semaine">
      <div className="ak-adjust">
        <p>
          Votre régularité se calcule alors sur ce que vous gardez. Aucune séance n’est annulée, et
          vous pouvez revenir en arrière.
        </p>
        <button
          type="button"
          className="q-choice"
          aria-pressed={asPlanned}
          disabled={busy}
          onClick={() => void choose(false, null)}
        >
          Garder la semaine prévue ({planned} séance{planned > 1 ? 's' : ''})
        </button>
        {lighter.length > 0 ? (
          <div role="group" aria-labelledby="adjust-lighter" className="ak-slot-group">
            <p id="adjust-lighter">L’alléger : combien de séances gardez-vous ?</p>
            <div className="ak-pills">
              {lighter.map((count) => (
                <button
                  key={count}
                  type="button"
                  className="ak-pill ak-pill-plain"
                  aria-pressed={contract.target_count === count}
                  disabled={busy}
                  onClick={() => void choose(false, count)}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <button
          type="button"
          className="q-choice"
          aria-pressed={contract.paused}
          disabled={busy}
          onClick={() => void choose(true, null)}
        >
          Mettre la semaine en pause
        </button>
        {error ? <p role="alert">{error}</p> : null}
      </div>
    </Sheet>
  );
}
