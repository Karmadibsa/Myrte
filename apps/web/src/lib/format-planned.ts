const dayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function hourLabel(time: string | null | undefined): string {
  if (!time) return '';
  const [h = '', m = ''] = time.split(':');
  return m && m !== '00' ? `${Number(h)} h ${m}` : `${Number(h)} h`;
}

/** « aujourd'hui, 18 h » / « jeudi 19 décembre » : jamais de date brute pour l'utilisateur. */
export function formatPlanned(
  date: string | null | undefined,
  time?: string | null,
  today?: string,
): string {
  if (!date) return time ? hourLabel(time) : 'Jour libre';
  const base =
    today && date === today ? 'aujourd’hui' : dayFormat.format(new Date(`${date}T12:00:00`));
  const hour = hourLabel(time);
  return hour ? `${base}, ${hour}` : base;
}

/** « semaine du 15 décembre » pour une séance sans jour précis. */
export function formatPlannedWeek(weekStart: string): string {
  return `semaine du ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(new Date(`${weekStart}T12:00:00`))}`;
}

/** « vendredi 4 décembre » (avec l'année si ce n'est pas l'année en cours) : une seule façon de dater. */
export function formatDayLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}
