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

function scheduleFocusTarget(targetId?: string): void {
  if (!targetId) return;
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => focusTarget(targetId));
  } else {
    focusTarget(targetId);
  }
}

export interface SharedElementTransitionOptions {
  sourceElement?: HTMLElement | null;
  transitionName: string;
  targetSelector: string;
  update: () => void;
  focusTargetId?: string;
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
    scheduleFocusTarget(focusTargetId);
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

/**
 * Transition ciblée (CSS View Transitions Level 1) sur un seul élément partagé
 * à la fois, avec nettoyage systématique de viewTransitionName après l'animation
 * et désactivation immédiate si prefers-reduced-motion est actif.
 */
export function runSharedElementTransition({
  sourceElement,
  transitionName,
  targetSelector,
  update,
  focusTargetId,
}: SharedElementTransitionOptions): void {
  if (typeof document === 'undefined') {
    update();
    return;
  }

  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    update();
    scheduleFocusTarget(focusTargetId);
    return;
  }

  let targetElement: HTMLElement | null = null;

  if (sourceElement) {
    sourceElement.style.viewTransitionName = transitionName;
  }

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        if (sourceElement) {
          sourceElement.style.viewTransitionName = '';
        }
        update();
      });
      const nextTarget = document.querySelector(targetSelector);
      if (nextTarget instanceof HTMLElement) {
        nextTarget.style.viewTransitionName = transitionName;
        targetElement = nextTarget;
      }
    });

    transition.ready?.catch(() => undefined);
    transition.updateCallbackDone?.catch(() => undefined);
    void transition.finished
      .catch(() => undefined)
      .finally(() => {
        if (sourceElement) {
          sourceElement.style.viewTransitionName = '';
        }
        if (targetElement) {
          targetElement.style.viewTransitionName = '';
        }
        focusTarget(focusTargetId);
      });
  } catch {
    if (sourceElement) {
      sourceElement.style.viewTransitionName = '';
    }
    update();
    focusTarget(focusTargetId);
  }
}
