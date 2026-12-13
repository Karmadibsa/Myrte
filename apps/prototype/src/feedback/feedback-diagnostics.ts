import { anonymizeFeedbackText } from './feedback-types';

export interface FeedbackDiagnosticSnapshot {
  errors: string[];
  networkFailures: string[];
  userBreadcrumbs: string[];
}

const MAX_ITEMS = 5;

const runtimeErrors: string[] = [];
const networkFailures: string[] = [];
const userBreadcrumbs: string[] = [];

let installed = false;

function pushCapped(list: string[], entry: string): void {
  const cleaned = anonymizeFeedbackText(entry.replace(/\s+/g, ' ').trim()).slice(0, 160);
  if (!cleaned) return;
  list.push(cleaned);
  if (list.length > MAX_ITEMS) {
    list.splice(0, list.length - MAX_ITEMS);
  }
}

function sanitizeRequestUrl(input: RequestInfo | URL): string {
  try {
    const raw =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (typeof window !== 'undefined') {
      const parsed = new URL(raw, window.location.origin);
      return parsed.pathname;
    }
    return raw.split('?')[0] ?? '/';
  } catch {
    return '/requete';
  }
}

function summarizeClickedElement(el: Element): string {
  if (el.closest('[data-myrte-feedback-ui="true"]')) return '';
  const actionable = el.closest(
    'button, a[href], summary, [role="tab"], [role="button"], [role="switch"], [role="menuitem"]',
  );
  if (!actionable) return '';
  const explicit = actionable.getAttribute('data-myrte-label')?.trim();
  const aria = actionable.getAttribute('aria-label')?.trim();
  const rawText = actionable.textContent?.replace(/\s+/g, ' ').trim();
  const label = explicit || aria || (rawText && rawText.length <= 40 ? rawText : '');
  if (!label || label.includes('@')) return '';
  return `Clic « ${label.slice(0, 42)} »`;
}

/**
 * Installe une sonde légère Privacy-by-Design (ring-buffer de 5 entrées max)
 * sans lire les valeurs saisies ni les paramètres d'URL sensibles.
 */
export function installFeedbackDiagnostics(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.addEventListener('error', (event) => {
    const msg = event.message || 'Erreur runtime';
    const loc = event.filename
      ? ` (${event.filename.split('/').pop() ?? 'app'}:${event.lineno ?? 0})`
      : '';
    pushCapped(runtimeErrors, `${msg}${loc}`);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason =
      event.reason instanceof Error
        ? event.reason.message
        : typeof event.reason === 'string'
          ? event.reason
          : 'Promesse rejetée';
    pushCapped(runtimeErrors, `Promise: ${reason}`);
  });

  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const summary = summarizeClickedElement(event.target);
      if (summary) {
        pushCapped(userBreadcrumbs, summary);
      }
    },
    true,
  );

  if (typeof window.fetch === 'function') {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const method = (init?.method ?? 'GET').toUpperCase();
      const path = sanitizeRequestUrl(input);
      try {
        const res = await originalFetch(input, init);
        if (res.status >= 400) {
          pushCapped(networkFailures, `${method} ${path} -> HTTP ${res.status}`);
        }
        return res;
      } catch {
        pushCapped(networkFailures, `${method} ${path} -> réseau indisponible`);
        throw new Error('Network request failed');
      }
    };
  }
}

export function getDiagnosticSnapshot(): FeedbackDiagnosticSnapshot {
  return {
    errors: [...runtimeErrors],
    networkFailures: [...networkFailures],
    userBreadcrumbs: [...userBreadcrumbs],
  };
}

export function formatDiagnosticsSummaryLine(snapshot: FeedbackDiagnosticSnapshot): string {
  const parts: string[] = [];
  if (snapshot.errors.length > 0) parts.push(`Erreurs JS(${snapshot.errors.length})`);
  if (snapshot.networkFailures.length > 0) parts.push(`HTTP(${snapshot.networkFailures.length})`);
  if (snapshot.userBreadcrumbs.length > 0) {
    parts.push(`Parcours: ${snapshot.userBreadcrumbs.slice(-3).join(' > ')}`);
  }
  return parts.join(' | ') || 'Aucune anomalie runtime';
}
