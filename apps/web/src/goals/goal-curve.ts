export type CurvePoint = { x: number; y: number; value: number; recordedOn: string };
export type GoalCurve = {
  width: number;
  height: number;
  points: CurvePoint[];
  path: string;
  /** Position verticale du repère cible, ou null s'il sort de l'échelle. */
  targetY: number | null;
};

const W = 320;
const H = 88;
const PAD = 12;

/** Courbe d'évolution d'un objectif (J0 → aujourd'hui). Moins de 2 mesures : pas de courbe. */
export function buildGoalCurve(
  entries: readonly { value: number; recorded_on: string }[],
  target: number | null,
  scale?: { min: number; max: number },
): GoalCurve | null {
  const sorted = [...entries].sort((a, b) => a.recorded_on.localeCompare(b.recorded_on));
  if (sorted.length < 2) return null;
  const values = sorted.map((e) => e.value);
  const lo = scale?.min ?? Math.min(...values, target ?? Infinity);
  const hi = scale?.max ?? Math.max(...values, target ?? -Infinity);
  const span = hi - lo || 1;
  const t0 = Date.parse(`${sorted[0]!.recorded_on}T12:00:00Z`);
  const t1 = Date.parse(`${sorted[sorted.length - 1]!.recorded_on}T12:00:00Z`);
  const tSpan = t1 - t0 || 1;
  const xOf = (iso: string) =>
    PAD + ((Date.parse(`${iso}T12:00:00Z`) - t0) / tSpan) * (W - 2 * PAD);
  const yOf = (v: number) => H - PAD - ((v - lo) / span) * (H - 2 * PAD);
  const points = sorted.map((e) => ({
    x: Math.round(xOf(e.recorded_on) * 10) / 10,
    y: Math.round(yOf(e.value) * 10) / 10,
    value: e.value,
    recordedOn: e.recorded_on,
  }));
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const targetY =
    target !== null && target >= lo && target <= hi ? Math.round(yOf(target) * 10) / 10 : null;
  return { width: W, height: H, points, path, targetY };
}
