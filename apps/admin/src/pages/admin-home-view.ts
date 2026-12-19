import type {
  AdminH1Classification,
  AdminH2Mechanisms,
  AdminPlatformActivity,
  AdminStudyFunnel,
  AdminWaitlistOverview,
} from '@myrte/database';

/** Les 5 tuiles d'accueil, dans l'ordre par défaut. Les définitions ne se personnalisent pas. */
export const HOME_TILE_IDS = ['places', 'funnel', 'h1', 'h2', 'todo'] as const;
export type HomeTileId = (typeof HOME_TILE_IDS)[number];

/** Seuil de H1 : au moins 5 personnes évaluables pour conclure (CDC §7.2). */
export const H1_REQUIRED = 5;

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

export type FunnelLoss = { label: string; lost: number; from: number; retention: number };

/** Étape où l'on perd le plus de monde en valeur absolue (null s'il n'y a aucune perte). */
export function biggestFunnelLoss(funnel: Pick<AdminStudyFunnel, 'steps'>): FunnelLoss | null {
  let best: FunnelLoss | null = null;
  funnel.steps.forEach((step, index) => {
    if (index === 0) return;
    const previous = funnel.steps[index - 1]!;
    const lost = previous.count - step.count;
    if (previous.count > 0 && lost > 0 && (!best || lost > best.lost)) {
      best = {
        label: step.label,
        lost,
        from: previous.count,
        retention: Math.round((step.count / previous.count) * 100),
      };
    }
  });
  return best;
}

export function h2MechanismsWithTrace(h2: Pick<AdminH2Mechanisms, 'mechanisms'>) {
  const total = h2.mechanisms.length;
  const traced = h2.mechanisms.filter((m) => m.trace_available && (m.effective ?? 0) > 0).length;
  return { traced, total };
}

export type TodoItem = { key: string; label: string; to: string };

/** Ce qui demande une décision maintenant, sans compteur « vanité ». */
export function buildTodo(
  activity: Pick<AdminPlatformActivity, 'to_review'>,
  waitlist: Pick<AdminWaitlistOverview, 'not_notified'>,
  accountSignupOpen: boolean,
): TodoItem[] {
  const items: TodoItem[] = [];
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

export function h1TileProgress(h1: Pick<AdminH1Classification, 'evaluable'>) {
  return { value: h1.evaluable, required: H1_REQUIRED, reached: h1.evaluable >= H1_REQUIRED };
}
