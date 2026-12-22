import { DistanceField } from '../lib/DistanceField';
import { unreadDistance } from '../lib/distance';
import type { SessionMeasures } from '@myrte/database';
import { ScaleSlider } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';

/** Champs encore vides : seuls ceux-là se proposent, puisque rien ne peut être remplacé. */
export type MissingMeasures = { feeling: boolean; duration: boolean; distance: boolean };

function wholeNumber(value: string, max: number): number | null | undefined {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= max ? parsed : undefined;
}

/**
 * Proposé juste après « Fait comme prévu », une fois la séance enregistrée. Tout est facultatif et
 * rien n'est rempli d'avance. En cas d'échec, les réponses restent là pour un nouvel essai.
 */
export function MeasuresAfterResult({
  activityLabel,
  missing,
  onSave,
  onSkip,
}: {
  activityLabel: string | null;
  missing: MissingMeasures;
  /** Renvoie un message d'erreur, ou null une fois les réponses conservées. */
  onSave: (measures: SessionMeasures) => Promise<string | null>;
  onSkip: () => void;
}) {
  const [feeling, setFeeling] = useState<number | null>(null);
  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Le bouton touché a disparu : le focus arrive sur la suite, annoncée par les lecteurs d'écran.
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const empty = feeling === null && duration.trim() === '' && distance.trim() === '';

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || empty) return;
    // Une distance illisible n'est pas gardée par KmInput : la signaler, sinon elle serait perdue.
    const unread = unreadDistance(event.currentTarget);
    if (unread) {
      setError(unread.validationMessage);
      unread.focus();
      return;
    }
    const actualDurationMinutes = wholeNumber(duration, 10080);
    const actualDistanceMeters = wholeNumber(distance, 10000000);
    if (actualDurationMinutes === undefined || actualDistanceMeters === undefined) {
      setError('La durée et la distance se notent en nombres entiers, à partir de 1.');
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await onSave({
      feelingScore: feeling,
      actualDurationMinutes,
      actualDistanceMeters,
    });
    setBusy(false);
    setError(problem);
  }

  return (
    <form
      className="ak-form ak-card ak-after"
      onSubmit={(event) => void submit(event)}
      aria-labelledby="after-result-title"
      aria-busy={busy}
      noValidate
    >
      <h2 id="after-result-title" className="h3" ref={headingRef} tabIndex={-1}>
        C’est enregistré. Comment c’était ?
      </h2>
      <p className="ak-fine">Facultatif : répondez à ce que vous voulez.</p>
      {missing.feeling ? (
        <fieldset className="ak-feeling" disabled={busy}>
          <legend>Ressenti après la séance</legend>
          <ScaleSlider
            min={-5}
            max={5}
            compact
            value={feeling}
            onChange={setFeeling}
            label="Ressenti après la séance (-5 à +5)"
            lowLabel="−5 : très pénible"
            highLabel="+5 : très agréable"
            format={(value) => (value > 0 ? `+${value}` : String(value))}
          />
          {feeling !== null ? (
            <button type="button" className="link" onClick={() => setFeeling(null)}>
              Effacer le ressenti
            </button>
          ) : (
            <p className="ak-fine">Pas encore de réponse. Touchez un chiffre.</p>
          )}
        </fieldset>
      ) : null}
      {missing.duration || missing.distance ? (
        <div className="ak-pair">
          {missing.duration ? (
            <label>
              Durée réelle (min)
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10080}
                value={duration}
                disabled={busy}
                onChange={(event) => setDuration(event.target.value)}
              />
            </label>
          ) : null}
          {missing.distance ? (
            <DistanceField
              id="after-distance"
              label="Distance réelle"
              activityLabel={activityLabel}
              value={distance}
              disabled={busy}
              onChange={setDistance}
            />
          ) : null}
        </div>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      <div className="ak-after-actions">
        <button type="submit" className="btn now" disabled={busy || empty}>
          {busy ? 'Enregistrement…' : 'Ajouter'}
        </button>
        <button type="button" className="btn soft" disabled={busy} onClick={onSkip}>
          Passer
        </button>
      </div>
    </form>
  );
}
