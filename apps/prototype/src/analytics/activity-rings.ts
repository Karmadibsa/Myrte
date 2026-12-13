export type RingTone = 'brand' | 'success' | 'info' | 'warning';

export interface ActivityRingInput {
  id: string;
  label: string;
  progressPct: number;
  valueText: string;
  metaText: string;
  tone: RingTone;
}

export interface ComputedRingArc extends ActivityRingInput {
  radius: number;
  circumference: number;
  clampedPct: number;
  baseOffset: number;
  overflowPct: number;
  overflowOffset: number;
  hasOverflow: boolean;
  strokeWidth: number;
}

const RING_RADII = [62, 45, 28] as const;

export function computeRingArcs(
  items: readonly ActivityRingInput[],
  strokeWidth = 13,
): ComputedRingArc[] {
  return items.slice(0, 3).map((item, idx) => {
    const radius = RING_RADII[idx] ?? 28;
    const circumference = 2 * Math.PI * radius;
    const safePct = Number.isFinite(item.progressPct) ? Math.max(0, item.progressPct) : 0;
    const clampedPct = Math.min(100, safePct);
    const baseOffset = circumference * (1 - clampedPct / 100);
    const overflowPct = safePct > 100 ? Math.min(100, safePct - 100) : 0;
    const overflowOffset = circumference * (1 - overflowPct / 100);

    return {
      ...item,
      radius,
      circumference,
      clampedPct,
      baseOffset,
      overflowPct,
      overflowOffset,
      hasOverflow: safePct > 100,
      strokeWidth,
    };
  });
}

export function buildRingsAriaLabel(items: readonly ActivityRingInput[]): string {
  return items
    .slice(0, 3)
    .map((item) => `${item.label} : ${item.valueText} (${item.metaText})`)
    .join(' · ');
}
