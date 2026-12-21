import type { PersonaId, StorageLike, ThemeMode } from '../state/prototype-state';

export type FeedbackKind = 'bug' | 'idea';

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

export interface FeedbackStorageLike extends StorageLike {
  removeItem?(key: string): void;
}

/** Version notée quand un import ne la précise pas. */
export const FEEDBACK_APP_VERSION = 'prototype-v2.0';
export const FEEDBACK_STORAGE_KEY = 'myrte.prototype.v2.feedback';

const EMAIL_PII_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_PII_RE = /\b(?:\+?\d[\d\s.-]{7,}\d|\d{8,})\b/g;

export function anonymizeFeedbackText(value: string): string {
  return value.replace(EMAIL_PII_RE, '[adresse]').replace(PHONE_PII_RE, '[nombre]');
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
