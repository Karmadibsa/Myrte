import type { WeekBar } from './weekly-bars';

const fr = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

const LEGEND = [
  ['done', 'Comme prévu ou plus'],
  ['spontaneous', 'Spontanée'],
  ['adapted', 'Adaptée'],
  ['rest', 'Repos choisi'],
  ['cancelled', 'Annulée'],
] as const;

/** Barres empilées (pas de camembert). Chaque barre a un libellé texte : la couleur ne porte jamais seule le sens. */
export function WeeklyBars({ bars }: { bars: WeekBar[] }) {
  const max = Math.max(
    1,
    ...bars.map((b) => b.done + b.spontaneous + b.adapted + b.rest + b.cancelled),
  );
  return (
    <figure aria-labelledby="weekly-bars-title" className="wk-bars">
      <figcaption id="weekly-bars-title">Séances par semaine</figcaption>
      <ul>
        {bars.map((b) => {
          const total = b.done + b.spontaneous + b.adapted + b.rest + b.cancelled;
          return (
            <li key={b.weekStart}>
              <span className="wk-bars-label">
                {b.label}
                <small>{fr.format(new Date(`${b.weekStart}T12:00:00Z`))}</small>
              </span>
              <span
                className="wk-bars-track"
                role="img"
                aria-label={`${b.label} : ${b.done} réalisée${b.done > 1 ? 's' : ''}, ${b.spontaneous} spontanée${b.spontaneous > 1 ? 's' : ''}, ${b.adapted} adaptée${b.adapted > 1 ? 's' : ''}, ${b.rest} repos choisi${b.rest > 1 ? 's' : ''}, ${b.cancelled} annulée${b.cancelled > 1 ? 's' : ''}`}
              >
                <i className="wk-seg wk-done" style={{ width: `${(b.done / max) * 100}%` }} />
                <i
                  className="wk-seg wk-spontaneous"
                  style={{ width: `${(b.spontaneous / max) * 100}%` }}
                />
                <i className="wk-seg wk-adapted" style={{ width: `${(b.adapted / max) * 100}%` }} />
                <i className="wk-seg wk-rest" style={{ width: `${(b.rest / max) * 100}%` }} />
                <i
                  className="wk-seg wk-cancelled"
                  style={{ width: `${(b.cancelled / max) * 100}%` }}
                />
              </span>
              <span className="wk-bars-total">{total}</span>
            </li>
          );
        })}
      </ul>
      <ul className="wk-legend" aria-label="Légende">
        {LEGEND.map(([tone, label]) => (
          <li key={tone}>
            <i className={`wk-${tone}`} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
