import { motion, prefersReducedMotion } from './tokens';

export type FlipOptions = {
  /** Éléments à suivre dans `root`. Par défaut : ceux qui portent `data-flip`. */
  selector?: string;
  duration?: number;
  easing?: string;
};

/**
 * FLIP (First, Last, Invert, Play) : exécute `mutate` (qui change l'ordre, la taille ou la
 * position des éléments), puis fait glisser chaque élément de son ancienne place à la nouvelle.
 * Seuls `transform` et `opacity` bougent. Interruptible : la mesure de départ inclut le
 * déplacement en cours, donc un second appel repart de la position réelle à l'écran.
 */
export function flip(root: HTMLElement, mutate: () => void, options: FlipOptions = {}): void {
  const {
    selector = '[data-flip]',
    duration = motion.dur.base,
    easing = motion.ease.out,
  } = options;
  const items = Array.from(root.querySelectorAll<HTMLElement>(selector));
  const first = new Map(items.map((el) => [el, el.getBoundingClientRect()]));

  mutate();

  if (prefersReducedMotion()) return;
  for (const el of root.querySelectorAll<HTMLElement>(selector)) {
    const from = first.get(el);
    if (!from) continue;
    const to = el.getBoundingClientRect();
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    const sx = to.width ? from.width / to.width : 1;
    const sy = to.height ? from.height / to.height : 1;
    if (
      Math.abs(dx) < 0.5 &&
      Math.abs(dy) < 0.5 &&
      Math.abs(sx - 1) < 0.01 &&
      Math.abs(sy - 1) < 0.01
    )
      continue;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
        },
        { transformOrigin: 'top left', transform: 'none' },
      ],
      { duration, easing, fill: 'none' },
    );
  }
}
