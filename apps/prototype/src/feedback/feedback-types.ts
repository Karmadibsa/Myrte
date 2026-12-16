import type { PersonaId, StorageLike, ThemeMode, ViewportMode } from '../state/prototype-state';

export type FeedbackKind = 'bug' | 'idea';
export type BugSeverity = 'visual' | 'annoying' | 'unavailable' | 'blocking';
export type FeedbackWidgetMode = 'idle' | 'selecting' | 'form' | 'preview' | 'sent' | 'history';

export interface FeedbackTargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
}

export interface FeedbackClickPoint {
  x: number;
  y: number;
  relXPercent: number;
  relYPercent: number;
}

export interface CapturedContextScreenshot {
  dataUrl: string;
  width: number;
  height: number;
  mode: 'dom' | 'schematic';
  capturedAt: string;
}

export interface FeedbackTarget {
  screen: string;
  type: string;
  label: string;
  breadcrumb: string;
  containerLabel?: string;
  selectorHint?: string;
  rect?: FeedbackTargetRect;
  clickPoint?: FeedbackClickPoint;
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

export interface FeedbackRuntimeDiagnostics {
  errors: string[];
  networkFailures: string[];
  userBreadcrumbs: string[];
}

export interface SubmittedFeedbackRecord {
  id: string;
  createdAt: string;
  deliveryStatus: 'netlify' | 'local-file' | 'local-only';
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
  target_selector?: string;
  target_rect?: string;
  click_point?: string;
  screenshot_included?: boolean;
  screenshot_data_url?: string;
  viewport_mode: string;
  theme: ThemeMode;
  persona: PersonaId;
  diagnostics?: FeedbackRuntimeDiagnostics;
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
  bouton: 'Bouton',
  card: 'Carte',
  carte: 'Carte',
  disclosure: 'Section Comprendre',
  chart: 'Graphique',
  'sankey-ribbon': 'Ruban Sankey',
  banner: 'Bandeau',
  'nav-button': 'Onglet',
  tab: 'Sous-onglet',
  challenge: 'Défi',
  form: 'Formulaire',
  zone: 'Zone',
  badge: 'Badge',
  heading: 'Titre',
  input: 'Champ',
  switch: 'Interrupteur',
  icon: 'Icône',
  stat: 'Indicateur',
  avatar: 'Avatar',
  item: 'Élément',
  link: 'Lien',
};

const SVG_PRIMITIVE_TAGS = new Set([
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
  'g',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'use',
  'tspan',
  'text',
]);

const ATOMIC_CLASS_MARKERS = [
  'myrte-badge',
  'myrte-stat',
  'myrte-card',
  'myrte-btn',
  'proto-day-node',
  'proto-week-item',
  'proto-avatar',
  'proto-react-pill',
  'proto-chip',
  'proto-scale-label',
  'proto-scale-btn',
  'proto-planb-btn',
  'proto-sos-card',
  'proto-ring',
  'proto-sankey-node',
  'proto-sankey-ribbon',
  'proto-target-box',
  'proto-bar-row',
  'proto-challenge-card',
  'proto-friend-row',
] as const;

const SAFE_CHROME_CLASS_MARKERS = [
  'myrte-badge',
  'myrte-stat',
  'myrte-btn',
  'proto-day-node',
  'proto-week-item',
  'proto-chip',
  'proto-react-pill',
  'proto-scale-label',
  'proto-scale-btn',
  'proto-planb-btn',
  'proto-bar-row',
  'proto-switch',
] as const;

const INTERACTIVE_PARENT_SELECTOR =
  'button, a[href], summary, [role="button"], [role="tab"], [role="switch"]';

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

export function formatTargetRect(rect?: FeedbackTargetRect): string {
  if (!rect) return '';
  return `${rect.width}×${rect.height} px (x:${rect.x}, y:${rect.y} / ${rect.viewportWidth}×${rect.viewportHeight})`;
}

export function formatClickPoint(point?: FeedbackClickPoint): string {
  if (!point) return '';
  return `x:${point.x}, y:${point.y} (${point.relXPercent}%, ${point.relYPercent}%)`;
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

function isSameVisualBox(a: DOMRect, b: DOMRect): boolean {
  return (
    Math.abs(a.top - b.top) <= 2 &&
    Math.abs(a.left - b.left) <= 2 &&
    Math.abs(a.width - b.width) <= 2 &&
    Math.abs(a.height - b.height) <= 2
  );
}

function hasAnyClass(el: Element, classNames: readonly string[]): boolean {
  return classNames.some((cls) => el.classList.contains(cls));
}

function isFineCandidateElement(el: Element): boolean {
  if (el.hasAttribute('data-myrte-label') || el.hasAttribute('data-myrte-type')) {
    return true;
  }
  const tag = el.tagName.toLowerCase();
  if (SVG_PRIMITIVE_TAGS.has(tag)) {
    return false;
  }
  if (
    tag === 'button' ||
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    tag === 'summary'
  ) {
    return true;
  }
  if (tag === 'a' && el.hasAttribute('href')) {
    return true;
  }
  const role = el.getAttribute('role')?.toLowerCase() ?? '';
  if (
    ['button', 'tab', 'switch', 'option', 'checkbox', 'radio', 'menuitem', 'link'].includes(role)
  ) {
    return true;
  }
  if (
    tag === 'h1' ||
    tag === 'h2' ||
    tag === 'h3' ||
    tag === 'h4' ||
    tag === 'img' ||
    tag === 'article'
  ) {
    return true;
  }
  if (tag === 'section' && el.hasAttribute('aria-label')) {
    return true;
  }
  if (tag === 'svg') {
    const interactiveAncestor = el.closest(INTERACTIVE_PARENT_SELECTOR);
    if (!interactiveAncestor || interactiveAncestor === el) {
      return true;
    }
    return false;
  }
  return hasAnyClass(el, ATOMIC_CLASS_MARKERS);
}

/**
 * Construit la hiérarchie du plus fin (index 0) au plus large (index max-5)
 * à partir de l'élément DOM survolé ou cliqué.
 */
export function resolveFineTargetHierarchy(rawEl: Element | null): Element[] {
  if (!rawEl || rawEl.closest('[data-myrte-feedback-ui="true"]')) {
    return [];
  }

  let cursor: Element | null = rawEl;
  while (cursor && SVG_PRIMITIVE_TAGS.has(cursor.tagName.toLowerCase())) {
    cursor = cursor.parentElement;
  }

  const levels: Element[] = [];
  const boxes: DOMRect[] = [];

  while (cursor && cursor !== document.body && cursor !== document.documentElement) {
    if (cursor.getAttribute('data-myrte-feedback-ui') === 'true') {
      return [];
    }
    if (isFineCandidateElement(cursor)) {
      const rect = cursor.getBoundingClientRect();
      if (rect.width >= 4 && rect.height >= 4) {
        const duplicate = boxes.some((prev) => isSameVisualBox(prev, rect));
        if (!duplicate) {
          levels.push(cursor);
          boxes.push(rect);
          if (levels.length >= 6) {
            break;
          }
        }
      }
    }
    cursor = cursor.parentElement;
  }

  return levels;
}

function inferElementType(el: Element): string {
  const explicit = el.getAttribute('data-myrte-type')?.trim();
  if (explicit) return explicit;

  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role')?.toLowerCase() ?? '';
  if (role === 'switch') return 'switch';
  if (role === 'tab') return 'tab';
  if (tag === 'button' || role === 'button') return 'button';
  if (tag === 'a') return 'link';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return 'input';
  if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') return 'heading';
  if (tag === 'img') return 'avatar';
  if (tag === 'svg') {
    if (
      el.classList.contains('proto-sankey-node') ||
      el.classList.contains('proto-sankey-ribbon')
    ) {
      return 'sankey-ribbon';
    }
    const r = el.getBoundingClientRect();
    return r.width <= 42 && r.height <= 42 ? 'icon' : 'chart';
  }
  if (el.classList.contains('myrte-badge') || el.classList.contains('proto-scale-label')) {
    return 'badge';
  }
  if (el.classList.contains('myrte-stat')) return 'stat';
  if (el.classList.contains('proto-avatar')) return 'avatar';
  if (el.classList.contains('myrte-card') || tag === 'article' || tag === 'section') return 'card';
  if (el.classList.contains('proto-day-node') || el.classList.contains('proto-week-item')) {
    return 'item';
  }
  return 'zone';
}

function isSafeTextSnippet(text: string): boolean {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length > 56) return false;
  if (cleaned.includes('@')) return false;
  return true;
}

function extractShallowSafeChromeText(el: Element): string {
  const chunks: string[] = [];
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.textContent?.trim();
      if (value) chunks.push(value);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const child = node as Element;
    const childTag = child.tagName.toLowerCase();
    if (
      childTag === 'input' ||
      childTag === 'textarea' ||
      childTag === 'select' ||
      childTag === 'svg' ||
      child.getAttribute('data-myrte-private') === 'true'
    ) {
      return;
    }
    for (const grand of Array.from(child.childNodes)) {
      walk(grand);
    }
  };

  walk(el);
  const joined = chunks.join(' ').replace(/\s+/g, ' ').trim();
  if (!joined || joined.includes('@')) return '';
  if (joined.length <= 46) return joined;
  return `${joined.slice(0, 44).trimEnd()}…`;
}

function resolveSafeLabelForElement(el: Element, inferredType: string): string {
  const explicit = el.getAttribute('data-myrte-label')?.trim();
  if (explicit) return explicit;

  const ariaLabel = el.getAttribute('aria-label')?.trim();
  if (ariaLabel && isSafeTextSnippet(ariaLabel)) return ariaLabel;

  const titleAttr = el.getAttribute('title')?.trim();
  if (titleAttr && isSafeTextSnippet(titleAttr)) return titleAttr;

  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    const id = el.getAttribute('id');
    if (id && typeof document !== 'undefined') {
      const associated = document.querySelector(`label[for="${id.replaceAll('"', '\\"')}"]`);
      const associatedText = associated?.textContent?.replace(/\s+/g, ' ').trim();
      if (associatedText && isSafeTextSnippet(associatedText)) {
        return associatedText;
      }
    }
    const placeholder = el.getAttribute('placeholder')?.trim();
    if (placeholder && placeholder.length <= 44 && !placeholder.includes('@')) {
      return placeholder;
    }
    return 'Champ de saisie';
  }

  if (tag === 'img') {
    const alt = el.getAttribute('alt')?.trim();
    if (alt && isSafeTextSnippet(alt)) return alt;
  }

  const role = el.getAttribute('role')?.toLowerCase() ?? '';
  const isSafeChrome =
    tag === 'button' ||
    tag === 'a' ||
    tag === 'summary' ||
    tag === 'h1' ||
    tag === 'h2' ||
    tag === 'h3' ||
    tag === 'h4' ||
    role === 'button' ||
    role === 'tab' ||
    role === 'switch' ||
    hasAnyClass(el, SAFE_CHROME_CLASS_MARKERS);

  if (isSafeChrome && !el.closest('[data-myrte-private="true"]')) {
    const chromeText = extractShallowSafeChromeText(el);
    if (chromeText) return chromeText;
  }

  const ancestorLabel = el.parentElement
    ?.closest('[data-myrte-label]')
    ?.getAttribute('data-myrte-label')
    ?.trim();
  if (ancestorLabel) {
    return `${formatTargetTypeLabel(inferredType)} · ${ancestorLabel}`;
  }

  return `${formatTargetTypeLabel(inferredType)} sans libellé`;
}

function buildSelectorHint(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  let depth = 0;
  while (cur && cur !== document.body && cur !== document.documentElement && depth < 3) {
    const tag = cur.tagName.toLowerCase();
    const id = cur.getAttribute('id')?.trim();
    const classes = Array.from(cur.classList)
      .filter((cls) => cls.startsWith('proto-') || cls.startsWith('myrte-'))
      .slice(0, 2);
    const segment = id ? `${tag}#${id}` : classes.length > 0 ? `${tag}.${classes.join('.')}` : tag;
    parts.unshift(segment);
    cur = cur.parentElement;
    depth += 1;
  }
  const full = parts.join(' > ');
  return full.length <= 90 ? full : `…${full.slice(-87)}`;
}

/**
 * Version fine et contextuelle pour le sélecteur DOM réel :
 * identifie le sous-élément précis, ses dimensions, son point de clic et son conteneur parent,
 * tout en préservant le Privacy by Design (aucune lecture de `.value` ni de prose privée).
 */
export function extractFineTargetFromElement(
  el: Element | null,
  fallbackScreen: string,
  clickCoords?: { clientX: number; clientY: number },
): FeedbackTarget | null {
  if (!el || el.closest('[data-myrte-feedback-ui="true"]')) {
    return null;
  }

  const screenFromTarget = el.getAttribute('data-myrte-screen')?.trim();
  const screenFromAncestor = el
    .closest('[data-myrte-screen]')
    ?.getAttribute('data-myrte-screen')
    ?.trim();
  const screen = screenFromTarget || screenFromAncestor || fallbackScreen;

  const type = inferElementType(el);
  const label = resolveSafeLabelForElement(el, type);
  const rawContainerLabel = el.parentElement
    ?.closest('[data-myrte-label]')
    ?.getAttribute('data-myrte-label')
    ?.trim();
  const containerLabel =
    rawContainerLabel && rawContainerLabel !== label && rawContainerLabel !== screen
      ? rawContainerLabel
      : undefined;

  const breadcrumb = containerLabel
    ? `${screen} → ${containerLabel} → ${formatTargetTypeLabel(type)} « ${label} »`
    : buildTargetBreadcrumb(screen, type, label);

  const domRect = el.getBoundingClientRect();
  const rect: FeedbackTargetRect = {
    x: Math.round(domRect.left),
    y: Math.round(domRect.top),
    width: Math.round(domRect.width),
    height: Math.round(domRect.height),
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 0,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 0,
  };

  let clickPoint: FeedbackClickPoint | undefined;
  if (clickCoords && domRect.width > 0 && domRect.height > 0) {
    const relX = Math.max(
      0,
      Math.min(100, Math.round(((clickCoords.clientX - domRect.left) / domRect.width) * 100)),
    );
    const relY = Math.max(
      0,
      Math.min(100, Math.round(((clickCoords.clientY - domRect.top) / domRect.height) * 100)),
    );
    clickPoint = {
      x: Math.round(clickCoords.clientX),
      y: Math.round(clickCoords.clientY),
      relXPercent: relX,
      relYPercent: relY,
    };
  }

  const selectorHint = buildSelectorHint(el);

  return {
    screen,
    type,
    label,
    breadcrumb,
    ...(containerLabel ? { containerLabel } : {}),
    ...(selectorHint ? { selectorHint } : {}),
    rect,
    ...(clickPoint ? { clickPoint } : {}),
  };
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

const EMAIL_PII_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_PII_RE = /\b(?:\+?\d[\d\s.-]{7,}\d|\d{8,})\b/g;

export function detectSensitivePii(value: string): { hasEmail: boolean; hasPhone: boolean } {
  const email = new RegExp(EMAIL_PII_RE.source);
  const phone = new RegExp(PHONE_PII_RE.source);
  return {
    hasEmail: email.test(value),
    hasPhone: phone.test(value),
  };
}

export function anonymizeFeedbackText(value: string): string {
  return value.replace(EMAIL_PII_RE, '[adresse]').replace(PHONE_PII_RE, '[nombre]');
}

export function buildNetlifyPayloadFields(
  draft: FeedbackDraft,
  target: FeedbackTarget | null,
  meta: FeedbackContextMeta,
  options?: { screenshotIncluded?: boolean },
): Record<string, string> {
  const severityLabel =
    draft.kind === 'bug'
      ? (BUG_SEVERITY_OPTIONS.find((opt) => opt.id === draft.severity)?.label ?? 'Gênant')
      : 'Non applicable (Idée)';

  return {
    'bot-field': '',
    feedback_type: draft.kind,
    title: anonymizeFeedbackText(draft.title.trim()),
    description: anonymizeFeedbackText(draft.description.trim()),
    details: anonymizeFeedbackText(draft.details.trim()),
    severity: severityLabel,
    tester_name: draft.testerName.trim(),
    target_screen: target?.screen ?? meta.fallbackScreen,
    target_type: target?.type ?? 'general',
    target_label: target?.label ?? 'Retour général (aucun élément précis)',
    target_selector: target?.selectorHint ?? '',
    target_rect: formatTargetRect(target?.rect),
    click_point: formatClickPoint(target?.clickPoint),
    screenshot_included: options?.screenshotIncluded ? 'Oui' : 'Non',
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

function stripScreenshotField(record: SubmittedFeedbackRecord): SubmittedFeedbackRecord {
  if (!record.screenshot_data_url) return record;
  const { screenshot_data_url: _omitted, ...rest } = record;
  void _omitted;
  return rest;
}

export function saveFeedbackRecord(
  record: SubmittedFeedbackRecord,
  storage?: FeedbackStorageLike | null,
): SubmittedFeedbackRecord[] {
  const current = loadFeedbackHistory(storage);
  const next = [record, ...current].map((item, idx) =>
    idx >= 8 ? stripScreenshotField(item) : item,
  );
  const store = getDefaultStorage(storage);
  if (store) {
    try {
      store.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch {
      const olderStripped = next.map((item, idx) => (idx > 0 ? stripScreenshotField(item) : item));
      try {
        store.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(olderStripped));
        return olderStripped;
      } catch {
        const allStripped = olderStripped.map((item) => stripScreenshotField(item));
        try {
          store.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(allStripped));
          return allStripped;
        } catch {
          // Ignore persistent storage quota errors in prototype preview
        }
      }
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
