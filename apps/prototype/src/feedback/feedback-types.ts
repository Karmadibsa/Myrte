import type { PersonaId, StorageLike, ThemeMode, ViewportMode } from '../state/prototype-state';

export type FeedbackKind = 'bug' | 'idea';
export type BugSeverity = 'visual' | 'annoying' | 'unavailable' | 'blocking';
export type FeedbackWidgetMode = 'idle' | 'selecting' | 'form' | 'preview' | 'sent' | 'history';

export interface FeedbackTarget {
  screen: string;
  type: string;
  label: string;
  breadcrumb: string;
}

export interface FeedbackDraft {
  kind: FeedbackKind;
  title: string;
  description: string;
  details: string;
  severity: BugSeverity;
  testerName: string;
}

export interface FeedbackContextMeta {
  fallbackScreen: string;
  viewportMode: ViewportMode;
  theme: ThemeMode;
  persona: PersonaId;
  appVersion: string;
}

export interface SubmittedFeedbackRecord {
  id: string;
  createdAt: string;
  deliveryStatus: 'netlify' | 'local-only';
  feedback_type: FeedbackKind;
  title: string;
  description: string;
  details: string;
  severity: string;
  tester_name?: string;
  target_screen: string;
  target_type: string;
  target_label: string;
  target_breadcrumb: string;
  viewport_mode: string;
  theme: ThemeMode;
  persona: PersonaId;
  app_version: string;
}

export interface QueryableElement {
  closest(selector: string): QueryableElement | null;
  getAttribute(name: string): string | null;
}

export interface FeedbackStorageLike extends StorageLike {
  removeItem?(key: string): void;
}

export const FEEDBACK_APP_VERSION = 'prototype-v2.0';
export const FEEDBACK_STORAGE_KEY = 'myrte.prototype.v2.feedback';
export const TESTER_NAME_STORAGE_KEY = 'myrte.prototype.v2.testerName';

export const BUG_SEVERITY_OPTIONS: readonly { id: BugSeverity; label: string }[] = [
  { id: 'visual', label: 'Visuel' },
  { id: 'annoying', label: 'Gênant' },
  { id: 'unavailable', label: 'Fonction indisponible' },
  { id: 'blocking', label: 'Bloquant' },
];

const TYPE_LABELS: Record<string, string> = {
  button: 'Bouton',
  card: 'Carte',
  disclosure: 'Section Comprendre',
  chart: 'Graphique',
  'sankey-ribbon': 'Ruban Sankey',
  banner: 'Bandeau',
  'nav-button': 'Onglet',
  tab: 'Sous-onglet',
  challenge: 'Défi',
  form: 'Formulaire',
  zone: 'Zone',
};

export function createEmptyDraft(
  kind: FeedbackKind = 'bug',
  initialTesterName = '',
): FeedbackDraft {
  return {
    kind,
    title: '',
    description: '',
    details: '',
    severity: 'annoying',
    testerName: initialTesterName,
  };
}

export function formatTargetTypeLabel(rawType: string): string {
  return TYPE_LABELS[rawType] ?? 'Élément';
}

export function buildTargetBreadcrumb(screen: string, type: string, label: string): string {
  if (screen === label) {
    return screen;
  }
  const typeLabel = formatTargetTypeLabel(type);
  return `${screen} → ${typeLabel} « ${label} »`;
}

export function findSafeTargetElement(el: QueryableElement | null): QueryableElement | null {
  if (!el) return null;
  if (el.closest('[data-myrte-feedback-ui="true"]')) {
    return null;
  }
  const labeled = el.closest('[data-myrte-label]');
  if (!labeled || labeled.closest('[data-myrte-feedback-ui="true"]')) {
    return null;
  }
  return labeled;
}

/**
 * Privacy by Design (CDC §14.1 Étape 3) :
 * Lit uniquement les attributs structurels statiques `data-myrte-*`,
 * sans jamais inspecter `innerText`, `textContent`, `value` ou les champs saisis.
 */
export function extractSafeTargetFromElement(
  el: QueryableElement | null,
  fallbackScreen: string,
): FeedbackTarget | null {
  const targetEl = findSafeTargetElement(el);
  if (!targetEl) return null;

  const rawLabel = targetEl.getAttribute('data-myrte-label')?.trim();
  if (!rawLabel) return null;

  const rawType = targetEl.getAttribute('data-myrte-type')?.trim() || 'element';
  const screenFromTarget = targetEl.getAttribute('data-myrte-screen')?.trim();
  const screenFromAncestor = el
    ?.closest('[data-myrte-screen]')
    ?.getAttribute('data-myrte-screen')
    ?.trim();
  const screen = screenFromTarget || screenFromAncestor || fallbackScreen;

  return {
    screen,
    type: rawType,
    label: rawLabel,
    breadcrumb: buildTargetBreadcrumb(screen, rawType, rawLabel),
  };
}

export function formatViewportLabel(mode: ViewportMode): string {
  return mode === 'mobile' ? 'Mobile 390x844' : 'Desktop 1440x900';
}

export function buildNetlifyPayloadFields(
  draft: FeedbackDraft,
  target: FeedbackTarget | null,
  meta: FeedbackContextMeta,
): Record<string, string> {
  const severityLabel =
    draft.kind === 'bug'
      ? (BUG_SEVERITY_OPTIONS.find((opt) => opt.id === draft.severity)?.label ?? 'Gênant')
      : 'Non applicable (Idée)';

  return {
    'bot-field': '',
    feedback_type: draft.kind,
    title: draft.title.trim(),
    description: draft.description.trim(),
    details: draft.details.trim(),
    severity: severityLabel,
    tester_name: draft.testerName.trim(),
    target_screen: target?.screen ?? meta.fallbackScreen,
    target_type: target?.type ?? 'general',
    target_label: target?.label ?? 'Retour général (aucun élément précis)',
    viewport_mode: formatViewportLabel(meta.viewportMode),
    theme: meta.theme,
    persona: meta.persona,
    app_version: meta.appVersion,
  };
}

export function loadTesterName(storage?: FeedbackStorageLike | null): string {
  const store = getDefaultStorage(storage);
  if (!store) return '';
  try {
    return store.getItem(TESTER_NAME_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveTesterName(name: string, storage?: FeedbackStorageLike | null): void {
  const store = getDefaultStorage(storage);
  if (!store) return;
  try {
    const cleaned = name.trim();
    if (!cleaned) {
      if (store.removeItem) {
        store.removeItem(TESTER_NAME_STORAGE_KEY);
      } else {
        store.setItem(TESTER_NAME_STORAGE_KEY, '');
      }
      return;
    }
    store.setItem(TESTER_NAME_STORAGE_KEY, cleaned);
  } catch {
    // Ignore storage errors in prototype preview
  }
}

export function encodeNetlifyFormBody(fields: Record<string, string>): string {
  const params = new URLSearchParams();
  params.set('form-name', 'myrte-feedback');
  for (const [key, value] of Object.entries(fields)) {
    params.set(key, value);
  }
  return params.toString();
}

function getDefaultStorage(override?: FeedbackStorageLike | null): FeedbackStorageLike | null {
  if (override !== undefined) return override;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage;
  }
  return null;
}

export function loadFeedbackHistory(
  storage?: FeedbackStorageLike | null,
): SubmittedFeedbackRecord[] {
  const store = getDefaultStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SubmittedFeedbackRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Partial<SubmittedFeedbackRecord>).id === 'string' &&
        typeof (item as Partial<SubmittedFeedbackRecord>).description === 'string',
    );
  } catch {
    return [];
  }
}

export function saveFeedbackRecord(
  record: SubmittedFeedbackRecord,
  storage?: FeedbackStorageLike | null,
): SubmittedFeedbackRecord[] {
  const current = loadFeedbackHistory(storage);
  const next = [record, ...current];
  const store = getDefaultStorage(storage);
  if (store) {
    try {
      store.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in prototype preview
    }
  }
  return next;
}

export function clearFeedbackHistory(storage?: FeedbackStorageLike | null): void {
  const store = getDefaultStorage(storage);
  if (!store) return;
  try {
    if (store.removeItem) {
      store.removeItem(FEEDBACK_STORAGE_KEY);
    } else {
      store.setItem(FEEDBACK_STORAGE_KEY, '[]');
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function exportFeedbackHistoryJson(records: readonly SubmittedFeedbackRecord[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      appVersion: FEEDBACK_APP_VERSION,
      count: records.length,
      items: records,
    },
    null,
    2,
  );
}
