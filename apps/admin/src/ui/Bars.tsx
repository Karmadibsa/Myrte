export type BarSegment = {
  key: string;
  label: string;
  value: number;
  /** Couleur sémantique : `done`, `adapted`, `planb`, `rest`, `cancelled` ou `now`. */
  tone: 'done' | 'adapted' | 'planb' | 'rest' | 'cancelled' | 'now';
};

export function segmentsLabel(segments: readonly BarSegment[]): string {
  return segments
    .filter((s) => s.value > 0)
    .map((s) => `${s.label} ${s.value}`)
    .join(', ');
}

/**
 * Barre empilée à base zéro. `total` peut dépasser la somme des segments : le reste est la piste
 * vide. Le texte équivalent est toujours lu ; les chiffres visibles restent à côté de la barre.
 */
export function StackedBar({
  segments,
  total,
  label,
  size = 'md',
}: {
  segments: readonly BarSegment[];
  total?: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sum = segments.reduce((n, s) => n + s.value, 0);
  const base = Math.max(total ?? sum, sum);
  return (
    <span
      className={`bar bar-${size}`}
      role="img"
      aria-label={[label, segmentsLabel(segments) || 'aucune donnée'].filter(Boolean).join(' : ')}
    >
      {segments
        .filter((s) => s.value > 0)
        .map((s) => (
          <span
            key={s.key}
            className={`bar-seg tone-${s.tone}`}
            style={{ width: `${(s.value / base) * 100}%` }}
          />
        ))}
    </span>
  );
}
