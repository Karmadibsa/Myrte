export function formatWhen(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export function weekdayLabel(day: number): string {
  return WEEKDAYS[day - 1] ?? '';
}

export const VISIBILITY_LABELS = {
  friends: 'Mes amis',
  close_friends: 'Amis proches uniquement',
  private: 'Moi seul·e',
} as const;
