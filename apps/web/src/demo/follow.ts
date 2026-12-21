/** Signale à la maquette l'écran affiché, le thème et l'étape touchée dans le schéma du Bilan. */
import { router } from '../app/router';
import { BASE_PATH } from '../lib/base-path';
import { notifyParent } from './bridge';

const pathWithoutBase = (pathname: string) => pathname.slice(BASE_PATH.length) || '/';

export function followRoutes(): void {
  let shown = '';
  const announce = (pathname: string) => {
    const path = pathWithoutBase(pathname);
    if (path === shown) return;
    shown = path;
    notifyParent('route', { path });
  };
  announce(router.state.location.pathname);
  router.subscribe((state) => announce(state.location.pathname));

  const root = document.documentElement;
  new MutationObserver(() => {
    if (root.dataset.theme) notifyParent('theme', { theme: root.dataset.theme });
  }).observe(root, { attributeFilter: ['data-theme'] });

  document.addEventListener('click', (event) => {
    const step = (event.target as Element).closest('.sk-node, .sk-legend-item');
    if (step)
      notifyParent('sankey', { label: step.getAttribute('aria-label') ?? step.textContent });
  });
}
