import { buildGoalCurve } from './goal-curve';

const fr = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/** Évolution d'un objectif. Le sens est aussi donné en texte : la courbe ne porte jamais seule l'information. */
export function GoalCurve({
  entries,
  target,
  wellbeing,
  label,
}: {
  entries: readonly { value: number; recorded_on: string }[];
  target: number | null;
  wellbeing: boolean;
  label: string;
}) {
  const curve = buildGoalCurve(
    entries,
    wellbeing ? null : target,
    wellbeing ? { min: 1, max: 10 } : undefined,
  );
  if (!curve) return null;
  const first = curve.points[0]!;
  const last = curve.points[curve.points.length - 1]!;
  const summary = `${label} : de ${first.value} le ${fr.format(new Date(`${first.recordedOn}T12:00:00Z`))} à ${last.value} le ${fr.format(new Date(`${last.recordedOn}T12:00:00Z`))}.`;
  return (
    <figure className="goal-curve">
      <svg viewBox={`0 0 ${curve.width} ${curve.height}`} role="img" aria-label={summary}>
        {curve.targetY !== null ? (
          <line
            className="goal-curve-target"
            x1={12}
            x2={curve.width - 12}
            y1={curve.targetY}
            y2={curve.targetY}
          />
        ) : null}
        <path className="goal-curve-line" d={curve.path} />
        {curve.points.map((p) => (
          <circle key={p.recordedOn} className="goal-curve-dot" cx={p.x} cy={p.y} r={4} />
        ))}
      </svg>
      <figcaption>
        {fr.format(new Date(`${first.recordedOn}T12:00:00Z`))} →{' '}
        {fr.format(new Date(`${last.recordedOn}T12:00:00Z`))}
        {curve.targetY !== null ? ' · trait pointillé : votre cible' : ''}
      </figcaption>
    </figure>
  );
}
