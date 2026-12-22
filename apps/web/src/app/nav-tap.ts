type Transition = { skipTransition: () => void };

/** Au-delà, le geste est trop ancien pour être rejoué. */
const MAX_WAIT_MS = 600;

/**
 * Pendant une transition de vue, le navigateur envoie tous les gestes à <html> : changer d'avis
 * et toucher un autre onglet n'avait aucun effet. Le geste est rejoué dès que l'écran répond.
 * Limité à la navigation, qui reste en place d'un écran à l'autre : ailleurs, un double toucher
 * pourrait valider quelque chose sur l'écran qui vient d'arriver.
 */
export function keepNavTapsDuringTransitions(): void {
  document.addEventListener('click', (event) => {
    if (event.target !== document.documentElement || !event.isTrusted) return;
    const { clientX, clientY } = event;
    const started = performance.now();
    (
      document as { activeViewTransition?: Transition | null }
    ).activeViewTransition?.skipTransition();
    const replay = () => {
      const under = document.elementFromPoint(clientX, clientY);
      if (under && under !== document.documentElement) {
        under.closest<HTMLElement>('.web-nav a, .web-subnav a')?.click();
        return;
      }
      if (performance.now() - started < MAX_WAIT_MS) requestAnimationFrame(replay);
    };
    requestAnimationFrame(replay);
  });
}
