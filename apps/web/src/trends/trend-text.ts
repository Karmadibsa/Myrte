/** Le serveur écrit la raison telle quelle en tête de phrase : on la cite. */
export function trendSentence(statement: string): string {
  return statement.replace(/^([^«].*?) a été indiqué /, '« $1 » a été indiqué ');
}

/** « Base du constat » en toutes lettres. */
export function trendBasis(numerator: number | null, denominator: number | null): string {
  if (numerator === null) return '';
  const times = `Observé ${numerator} fois`;
  return `${times}${denominator ? ` sur ${denominator}` : ''}. `;
}

const PLANNING: Record<string, string> = {
  rescheduled: 'déplacée',
  moved_to_unscheduled: 'remise à plus tard',
  scheduled_from_unscheduled: 'placée dans la semaine',
};

export function planningLabel(type: string | null): string | null {
  return type ? (PLANNING[type] ?? null) : null;
}
