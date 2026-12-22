import type { MarkState } from '@myrte/ui';

type MarkedSession = {
  planning_precision: 'datetime' | 'date' | 'week' | null;
  planned_date: string | null;
  result_status: string | null;
};

/** État affiché d'une séance : une pastille et un mot, les mêmes sur l'accueil et dans la semaine. */
export function sessionMark(
  session: MarkedSession,
  today: string,
): { state: MarkState; label: string } {
  switch (session.result_status) {
    case 'completed_as_planned':
      return { state: 'done', label: 'Réalisée comme prévu' };
    case 'completed_plus':
      return { state: 'done', label: 'Réalisée, et plus que prévu' };
    case 'completed_adapted':
      return { state: 'adapted', label: 'Réalisée avec adaptation' };
    case 'completed_spontaneous':
      return { state: 'done', label: 'Spontanée' };
    case 'rest_decision':
      return { state: 'rest', label: 'Repos choisi' };
    case 'cancelled':
      return { state: 'cancelled', label: 'Annulée' };
  }
  if (session.planning_precision === 'week') return { state: 'planned', label: 'À placer' };
  if (session.planned_date && session.planned_date < today)
    return { state: 'planned', label: 'À renseigner' };
  if (session.planned_date === today) return { state: 'now', label: 'Prévue aujourd’hui' };
  return { state: 'planned', label: 'Prévue' };
}
