import { useState } from 'react';
import {
  elevationOf,
  formatMeasures,
  regularityOf,
  volumeOf,
  type BilanKpis,
  type Elevation,
  type Regularity,
} from './bilan-kpis';
import './kpis.css';

const sessions = (n: number) => `${n} séance${n > 1 ? 's' : ''}`;

/** Un fait, sans jugement : le chiffre d'avant est donné, jamais commenté. */
function previousText({ previousPercent }: Regularity): string | null {
  return previousPercent === null ? null : `${previousPercent} % les quatre semaines d’avant`;
}

function adaptedText({ sessions: total, kept }: BilanKpis['adapted']): string {
  if (total === 0) return 'Vos séances changées ou raccourcies.';
  if (kept === 0) return total > 1 ? 'réalisées autrement' : 'réalisée autrement';
  const cancelled = `que vous auriez annulée${kept > 1 ? 's' : ''}`;
  return kept === total ? cancelled : `dont ${kept} ${cancelled}`;
}

/** Les quatre chiffres clés du Bilan (CDC V2 §9.4), sur les quatre dernières semaines. */
export function KeyFigures({ kpis, elevation }: { kpis: BilanKpis; elevation: Elevation }) {
  const [sport, setSport] = useState<string | null>(null);
  const regularity = regularityOf(kpis);
  const { adapted, encouragements, volumes } = kpis;
  const climb = elevationOf(elevation, sport);
  const volume = { ...volumeOf(kpis, sport), gain: climb.gain, loss: climb.loss };
  const adaptedMeasures = formatMeasures({
    ...adapted,
    gain: elevationOf(elevation, null).adapted,
  });
  const volumeMeasures = formatMeasures(volume);
  const previous = previousText(regularity);

  return (
    <section className="kf" aria-labelledby="kf-title">
      <h2 id="kf-title">Vos quatre dernières semaines</h2>

      <div className="kf-card kf-main">
        <h3>Régularité</h3>
        {regularity.percent === null ? (
          <p>Elle se calcule dès qu’une séance prévue est passée.</p>
        ) : (
          <>
            <p className="kf-value">
              <b className="num">{regularity.percent} %</b>
              <span>
                {regularity.done} faite{regularity.done > 1 ? 's' : ''} sur{' '}
                {sessions(regularity.contract)} prévue{regularity.contract > 1 ? 's' : ''}
              </span>
            </p>
            <span className="kf-track" aria-hidden="true">
              <i style={{ width: `${regularity.percent}%` }} />
            </span>
          </>
        )}
        {previous || regularity.pausedWeeks > 0 ? (
          <p className="kf-note">
            {[
              previous,
              regularity.pausedWeeks > 0
                ? `${regularity.pausedWeeks} semaine${regularity.pausedWeeks > 1 ? 's' : ''} en pause, non comptée${regularity.pausedWeeks > 1 ? 's' : ''}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        ) : null}
      </div>

      <div className="kf-card kf-volume">
        <h3>Volume total</h3>
        <p className="kf-value" aria-live="polite">
          <b className="num">{volume.sessions}</b>
          <span>
            séance{volume.sessions > 1 ? 's' : ''}
            {volumeMeasures ? ` · ${volumeMeasures}` : ''}
          </span>
        </p>
        {volumes.length > 1 ? (
          <div className="kf-pills" role="group" aria-label="Filtrer le volume par sport">
            {[null, ...volumes.map((row) => row.activity_label)].map((label) => (
              <button
                key={label ?? ''}
                type="button"
                className="ak-pill"
                aria-label={label ?? 'Tous les sports'}
                aria-pressed={sport === label}
                onClick={() => setSport(label)}
              >
                {label?.split(' / ')[0] ?? 'Tous'}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="kf-card">
        <h3>Séances adaptées</h3>
        <p className="kf-value">
          <b className="num">{adapted.sessions}</b>
          <span>{adaptedMeasures ?? `séance${adapted.sessions > 1 ? 's' : ''}`}</span>
        </p>
        <p className="kf-note">{adaptedText(adapted)}</p>
      </div>

      <div className="kf-card">
        <h3>Encouragements</h3>
        <p className="kf-value">
          <b className="num">{encouragements.received}</b>
          <span>reçu{encouragements.received > 1 ? 's' : ''}</span>
        </p>
        <p className="kf-note">
          {encouragements.sent} envoyé{encouragements.sent > 1 ? 's' : ''}
        </p>
      </div>
    </section>
  );
}
