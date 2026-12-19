import { prefersReducedMotion } from './tokens';

type StartViewTransition = (update: () => void | Promise<void>) => { finished: Promise<void> };

/**
 * Enveloppe `document.startViewTransition` : continuité visuelle entre deux états de l'interface.
 * Sans prise en charge du navigateur, ou avec « réduire les animations », l'état change tout de
 * suite, sans transition ni erreur.
 */
export function withViewTransition(update: () => void | Promise<void>): Promise<void> {
  const start = (document as unknown as { startViewTransition?: StartViewTransition })
    .startViewTransition;
  if (typeof start !== 'function' || prefersReducedMotion()) {
    return Promise.resolve(update());
  }
  return start.call(document, update).finished.catch(() => undefined);
}

export function supportsViewTransitions(): boolean {
  return (
    typeof (document as unknown as { startViewTransition?: unknown }).startViewTransition ===
    'function'
  );
}
