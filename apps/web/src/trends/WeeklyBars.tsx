import type { WeekBar } from './weekly-bars';

const fr = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/** De gauche à droite : ce qui tient la semaine prévue, puis les séances en plus et le reste. */
const SEGMENTS = [
  { key: 'done', tone: 'done', label: 'Comme prévu ou plus', one: 'réalisée', many: 'réalisées' },
  { key: 'adapted', tone: 'adapted', label: 'Adaptée', one: 'adaptée', many: 'adaptées' },
  { key: 'planB', tone: 'planb', label: 'Plan B', one: 'par Plan B', many: 'par Plan B' },
  {
    key: 'spontaneous',
    tone: 'spontaneous',
    label: 'Spontanée',
    one: 'spontanée',
    many: 'spontanées',
  },
  { key: 'rest', tone: 'rest', label: 'Repos choisi', one: 'repos choisi', many: 'repos choisis' },
  { key: 'cancelled', tone: 'cancelled', label: 'Annulée', one: 'annulée', many: 'annulées' },
] as const;

const totalOf = (bar: WeekBar) => SEGMENTS.reduce((sum, { key }) => sum + bar[key], 0);

/** Barres empilées (pas de camembert). Chaque barre a un libellé texte : la couleur ne porte jamais seule le sens.
 * `targets` : séances prévues par semaine (clé : le lundi), pour le repère vertical. */
export function WeeklyBars({
  bars,
  targets,
}: {
  bars: WeekBar[];
  targets?: ReadonlyMap<string, number>;
}) {
  const targetOf = (bar: WeekBar) => targets?.get(bar.weekStart) ?? 0;
  const max = Math.max(1, ...bars.map(totalOf), ...bars.map(targetOf));
  const share = (count: number) => `${(count / max) * 100}%`;
  return (
    <figure aria-labelledby="weekly-bars-title" className="wk-bars">
      <figcaption id="weekly-bars-title">Séances par semaine</figcaption>
      <ul>
        {bars.map((b) => {
          const target = targetOf(b);
          const parts = SEGMENTS.map(
            ({ key, one, many }) => `${b[key]} ${b[key] > 1 ? many : one}`,
          );
          if (target > 0) parts.push(`${target} prévue${target > 1 ? 's' : ''} dans la semaine`);
          return (
            <li key={b.weekStart}>
              <span className="wk-bars-label">
                {b.label}
                <small>{fr.format(new Date(`${b.weekStart}T12:00:00Z`))}</small>
              </span>
              <span
                className="wk-bars-track"
                role="img"
                aria-label={`${b.label} : ${parts.join(', ')}`}
              >
                {SEGMENTS.map(({ key, tone }) => (
                  <i key={key} className={`wk-seg wk-${tone}`} style={{ width: share(b[key]) }} />
                ))}
                {target > 0 ? <i className="wk-target" style={{ left: share(target) }} /> : null}
              </span>
              <span className="wk-bars-total">{totalOf(b)}</span>
            </li>
          );
        })}
      </ul>
      <ul className="wk-legend" aria-label="Légende">
        {SEGMENTS.map(({ tone, label }) => (
          <li key={tone}>
            <i className={`wk-${tone}`} aria-hidden="true" />
            {label}
          </li>
        ))}
        {bars.some((bar) => targetOf(bar) > 0) ? (
          <li>
            <i className="wk-target" aria-hidden="true" />
            Séances prévues
          </li>
        ) : null}
      </ul>
    </figure>
  );
}
