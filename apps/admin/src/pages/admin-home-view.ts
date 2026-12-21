import type {
  AdminH2Mechanisms,
  AdminPlatformActivity,
  AdminWaitlistOverview,
} from '@myrte/database';
import { MILESTONE_NAME, joinFr, shortDay, type OpenGroup } from './admin-followup-view';

/** Les 5 tuiles d'accueil, dans l'ordre par défaut. Les définitions ne se personnalisent pas. */
export const HOME_TILE_IDS = ['todo', 'h1', 'h2', 'funnel', 'places'] as const;
export type HomeTileId = (typeof HOME_TILE_IDS)[number];

/** Ordre choisi par la personne, sans jamais perdre ni dupliquer une tuile. */
export function applyTileOrder(stored: unknown): HomeTileId[] {
  const wanted = Array.isArray(stored)
    ? stored.filter((id): id is HomeTileId => HOME_TILE_IDS.includes(id as HomeTileId))
    : [];
  const seen = new Set<HomeTileId>();
  const result: HomeTileId[] = [];
  for (const id of [...wanted, ...HOME_TILE_IDS]) {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

export function moveTile(order: HomeTileId[], id: HomeTileId, delta: -1 | 1): HomeTileId[] {
  const from = order.indexOf(id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= order.length) return order;
  const next = [...order];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

/** Mécanismes utilisés, parmi ceux dont l'usage est compté. */
export function h2MechanismsWithTrace(h2: Pick<AdminH2Mechanisms, 'mechanisms'>) {
  const measured = h2.mechanisms.filter((m) => m.trace_available);
  return {
    traced: measured.filter((m) => (m.effective ?? 0) > 0).length,
    measured: measured.length,
    total: h2.mechanisms.length,
  };
}

export type TodoItem = { key: string; label: string; to: string };

/** Ce qui demande une décision maintenant, sans compteur « vanité ». */
export function buildTodo(
  activity: Pick<AdminPlatformActivity, 'to_review'>,
  waitlist: Pick<AdminWaitlistOverview, 'not_notified'>,
  accountSignupOpen: boolean,
  openQuestionnaires: readonly OpenGroup[] = [],
): TodoItem[] {
  const items: TodoItem[] = openQuestionnaires.map((group) => ({
    key: `open-${group.key}`,
    label: `${MILESTONE_NAME[group.key]} à rendre : ${
      group.codes.length > 3 ? `${group.codes.length} personnes` : joinFr(group.codes)
    } (${group.firstClose !== group.lastClose ? 'premier délai le' : 'jusqu’au'} ${shortDay(group.firstClose)})`,
    to: '/participants',
  }));
  const review = activity.to_review.length;
  if (review > 0) {
    items.push({
      key: 'review',
      label: `${review} ${review > 1 ? 'comptes dépassent' : 'compte dépasse'} un seuil d’activité sociale`,
      to: '/moderation',
    });
  }
  if (waitlist.not_notified > 0 && accountSignupOpen) {
    items.push({
      key: 'waitlist',
      label: `${waitlist.not_notified} ${waitlist.not_notified > 1 ? 'personnes' : 'personne'} en liste d’attente à prévenir de l’ouverture`,
      to: '/liste-attente',
    });
  }
  return items;
}

/** « il y a 3 min » : l'âge d'une donnée, jamais un horodatage brut seul. */
export function dataAgeLabel(loadedAt: Date, now: Date): string {
  const seconds = Math.max(0, Math.round((now.getTime() - loadedAt.getTime()) / 1000));
  if (seconds < 60) return 'à l’instant';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  return `il y a ${Math.round(minutes / 60)} h`;
}
