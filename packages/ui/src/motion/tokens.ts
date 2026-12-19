/** Jetons de mouvement en miroir de `motion.css` (mêmes valeurs, pour l'API Web Animations). */
export const motion = {
  dur: { instant: 90, fast: 160, base: 260, slow: 400, page: 260 },
  ease: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    out: 'cubic-bezier(0.22, 1, 0.36, 1)',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
  },
  dist: { sm: 6, md: 12, lg: 24 },
  stagger: 36,
} as const;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
