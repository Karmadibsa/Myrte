import { flushSync } from 'react-dom';

interface ViewTransitionLike {
  ready?: Promise<void>;
  updateCallbackDone?: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function focusTarget(targetId?: string): void {
  if (!targetId || typeof document === 'undefined') return;
  const el = document.getElementById(targetId);
  if (el instanceof HTMLElement) {
    el.focus({ preventScroll: true });
  }
}

/**
 * Exécute une transition de vue fluide avec respect strict de prefers-reduced-motion
 * et routage d'accessibilité du focus clavier après changement d'écran ou d'onglet.
 */
export function runViewTransition(update: () => void, focusTargetId?: string): void {
  if (typeof document === 'undefined') {
    update();
    return;
  }

  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    update();
    if (focusTargetId && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => focusTarget(focusTargetId));
    } else {
      focusTarget(focusTargetId);
    }
    return;
  }

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        update();
      });
    });
    transition.ready?.catch(() => undefined);
    transition.updateCallbackDone?.catch(() => undefined);
    void transition.finished
      .catch(() => undefined)
      .finally(() => {
        focusTarget(focusTargetId);
      });
  } catch {
    update();
    focusTarget(focusTargetId);
  }
}
