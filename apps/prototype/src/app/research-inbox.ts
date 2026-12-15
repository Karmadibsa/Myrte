/* Boîte de réception unifiée pour la vue chercheur (`/?admin&tests`) :
   centralise retours « Bug ou idée ? » et liste d'attente bêta (localStorage, serveur local dev,
   et imports CSV Netlify) avec export CSV/Markdown/JSON pour le mémoire. */
import {
  FEEDBACK_APP_VERSION,
  type FeedbackStorageLike,
  type SubmittedFeedbackRecord,
} from '../feedback/feedback-types';
import { parseCsv, type TestSession } from './tracking';

export const WAITLIST_STORAGE_KEY = 'myrte.maquette.waitlist.v1';

export type WaitlistSource = 'vitrine' | 'missions' | 'netlify-csv' | 'local';

export interface WaitlistEntry {
  id: string;
  email: string;
  consent: boolean;
  createdAt: string;
  source: WaitlistSource;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getStore(override?: FeedbackStorageLike | null): FeedbackStorageLike | null {
  if (override !== undefined) return override;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage;
  }
  return null;
}

/** Cellule CSV tableur (séparateur point-virgule, échappement RFC 4180 + neutre formules). */
function csvCell(v: unknown): string {
  const raw = v === null || v === undefined ? '' : String(v);
  const safe = /^[=+\-@]/.test(raw) && !EMAIL_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function readWaitlistArchive(storage?: FeedbackStorageLike | null): WaitlistEntry[] {
  const store = getStore(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(WAITLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return parseWaitlistJson(parsed);
  } catch {
    return [];
  }
}

export function parseWaitlistJson(input: unknown): WaitlistEntry[] {
  try {
    const raw: unknown = typeof input === 'string' ? JSON.parse(input) : input;
    const list = Array.isArray(raw)
      ? raw
      : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
        ? (raw as { items: unknown[] }).items
        : [];
    const out: WaitlistEntry[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<WaitlistEntry>;
      const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(email)) continue;
      out.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : `wl-${email}`,
        email,
        consent: obj.consent !== false,
        createdAt:
          typeof obj.createdAt === 'string' && obj.createdAt
            ? obj.createdAt
            : new Date(0).toISOString(),
        source:
          obj.source === 'missions' ||
          obj.source === 'netlify-csv' ||
          obj.source === 'local' ||
          obj.source === 'vitrine'
            ? obj.source
            : 'vitrine',
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveWaitlistEntry(
  email: string,
  source: WaitlistSource = 'vitrine',
  storage?: FeedbackStorageLike | null,
): WaitlistEntry[] {
  const clean = email.trim().toLowerCase();
  if (!EMAIL_RE.test(clean)) return readWaitlistArchive(storage);
  const entry: WaitlistEntry = {
    id: `wl-${Date.now().toString(36)}`,
    email: clean,
    consent: true,
    createdAt: new Date().toISOString(),
    source,
  };
  const current = readWaitlistArchive(storage).filter((w) => w.email.toLowerCase() !== clean);
  const next = [entry, ...current].slice(0, 500);
  const store = getStore(storage);
  if (store) {
    try {
      store.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* stockage indisponible */
    }
  }
  return next;
}

/** Fusionne les inscriptions vitrine/locales/CSV avec les e-mails consentis des missions. */
export function mergeWaitlist(
  entries: readonly WaitlistEntry[],
  sessions: readonly TestSession[],
): WaitlistEntry[] {
  const fromMissions: WaitlistEntry[] = sessions.flatMap((s) => {
    const email = s.tester.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email) || !s.tester.recontactConsent) return [];
    return [
      {
        id: `wl-${s.id}`,
        email,
        consent: true,
        createdAt: s.finishedAt ?? s.startedAt,
        source: 'missions' as const,
      },
    ];
  });

  const byEmail = new Map<string, WaitlistEntry>();
  for (const item of [...entries, ...fromMissions]) {
    const key = item.email.trim().toLowerCase();
    if (!EMAIL_RE.test(key) || !item.consent) continue;
    const prev = byEmail.get(key);
    if (!prev || (prev.source === 'netlify-csv' && item.source !== 'netlify-csv')) {
      byEmail.set(key, { ...item, email: key });
    }
  }
  return [...byEmail.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function waitlistFromNetlifyCsv(text: string): WaitlistEntry[] {
  const [head, ...rows] = parseCsv(text);
  if (!head?.length) return [];
  const lower = head.map((h) => h.trim().toLowerCase());
  const emailCol = lower.indexOf('email');
  if (emailCol < 0) return [];
  const consentCol = lower.findIndex((h) => h === 'consent' || h === 'recontact_consent');
  const dateCol = lower.findIndex(
    (h) => h === 'created_at' || h === 'created at' || h === 'submitted_at' || h === 'date',
  );

  const out: WaitlistEntry[] = [];
  rows.forEach((r, idx) => {
    const email = (r[emailCol] ?? '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return;
    if (consentCol >= 0) {
      const val = (r[consentCol] ?? '').trim().toLowerCase();
      if (val === 'non' || val === 'false' || val === '0') return;
    }
    const rawDate = dateCol >= 0 ? (r[dateCol] ?? '').trim() : '';
    const parsedDate = rawDate && !Number.isNaN(Date.parse(rawDate)) ? rawDate : '';
    out.push({
      id: `wl-csv-${idx + 1}-${email}`,
      email,
      consent: true,
      createdAt: parsedDate || new Date().toISOString(),
      source: 'netlify-csv',
    });
  });
  return out;
}

export function waitlistToCsv(entries: readonly WaitlistEntry[]): string {
  const header = ['E-mail', 'Source', 'Consentement', 'Date'];
  const rows = entries.map((e) => [
    e.email,
    e.source === 'missions'
      ? 'Missions'
      : e.source === 'netlify-csv'
        ? 'Netlify'
        : e.source === 'local'
          ? 'Local'
          : 'Vitrine',
    e.consent ? 'oui' : 'non',
    e.createdAt,
  ]);
  return `\uFEFF${[header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n')}`;
}

export function parseFeedbackJson(input: unknown): SubmittedFeedbackRecord[] {
  try {
    const raw: unknown = typeof input === 'string' ? JSON.parse(input) : input;
    const list = Array.isArray(raw)
      ? raw
      : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
        ? (raw as { items: unknown[] }).items
        : [];
    return list.filter((item): item is SubmittedFeedbackRecord => {
      if (!item || typeof item !== 'object') return false;
      const obj = item as Partial<SubmittedFeedbackRecord>;
      return (
        typeof obj.id === 'string' &&
        typeof obj.description === 'string' &&
        (obj.feedback_type === 'bug' || obj.feedback_type === 'idea')
      );
    });
  } catch {
    return [];
  }
}

export function feedbackFromNetlifyCsv(text: string): SubmittedFeedbackRecord[] {
  const [head, ...rows] = parseCsv(text);
  if (!head?.length) return [];
  const col = new Map<string, number>();
  head.forEach((h, i) => col.set(h.trim().toLowerCase(), i));
  if (!col.has('description')) return [];

  const get = (row: string[], ...names: string[]): string => {
    for (const n of names) {
      const idx = col.get(n);
      if (idx !== undefined) {
        const val = (row[idx] ?? '').trim();
        if (val) return val;
      }
    }
    return '';
  };

  const out: SubmittedFeedbackRecord[] = [];
  rows.forEach((row, idx) => {
    const description = get(row, 'description');
    if (!description) return;
    const rawType = get(row, 'feedback_type').toLowerCase();
    const feedbackType = rawType === 'bug' ? 'bug' : 'idea';
    const screen = get(row, 'target_screen') || 'Application';
    const type = get(row, 'target_type') || 'general';
    const label = get(row, 'target_label') || 'Retour général';
    const rawDate = get(row, 'created_at', 'created at', 'submitted_at', 'date');
    const createdAt =
      rawDate && !Number.isNaN(Date.parse(rawDate)) ? rawDate : new Date().toISOString();
    const themeRaw = get(row, 'theme');
    const personaRaw = get(row, 'persona');
    const testerName = get(row, 'tester_name');

    out.push({
      id: `fb-csv-${idx + 1}-${createdAt.slice(0, 10)}-${description.slice(0, 12)}`,
      createdAt,
      deliveryStatus: 'netlify',
      feedback_type: feedbackType,
      title: get(row, 'title'),
      description,
      details: get(row, 'details'),
      severity: get(row, 'severity') || (feedbackType === 'bug' ? 'Gênant' : 'Idée'),
      ...(testerName ? { tester_name: testerName } : {}),
      target_screen: screen,
      target_type: type,
      target_label: label,
      target_breadcrumb: `${screen} → ${type} → ${label}`,
      viewport_mode: get(row, 'viewport_mode') || 'Desktop',
      theme: themeRaw === 'dark' ? 'dark' : 'light',
      persona:
        personaRaw === 'prisca' || personaRaw === 'new_user' || personaRaw === 'admin'
          ? personaRaw
          : 'axel',
      app_version: get(row, 'app_version') || FEEDBACK_APP_VERSION,
    });
  });
  return out;
}

const DELIVERY_RANK: Record<SubmittedFeedbackRecord['deliveryStatus'], number> = {
  netlify: 3,
  'local-file': 2,
  'local-only': 1,
};

export function mergeFeedback(
  a: readonly SubmittedFeedbackRecord[],
  b: readonly SubmittedFeedbackRecord[],
): SubmittedFeedbackRecord[] {
  const byId = new Map<string, SubmittedFeedbackRecord>();
  for (const item of [...a, ...b]) {
    const prev = byId.get(item.id);
    if (!prev || DELIVERY_RANK[item.deliveryStatus] >= DELIVERY_RANK[prev.deliveryStatus]) {
      byId.set(item.id, item);
    }
  }
  return [...byId.values()].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
}

export function feedbackToCsv(items: readonly SubmittedFeedbackRecord[]): string {
  const header = [
    'ID',
    'Date',
    'Type',
    'Gravité',
    'Écran',
    'Zone',
    'Élément',
    'Titre',
    'Description',
    'Précisions',
    'Auteur',
    'Support',
    'Thème',
    'Profil',
    'Source',
  ];
  const rows = items.map((r) => [
    r.id,
    r.createdAt,
    r.feedback_type === 'bug' ? 'Bug' : 'Idée',
    r.severity,
    r.target_screen,
    r.target_type,
    r.target_label,
    r.title,
    r.description,
    r.details,
    r.tester_name ?? '',
    r.viewport_mode,
    r.theme,
    r.persona,
    r.deliveryStatus,
  ]);
  return `\uFEFF${[header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n')}`;
}

export function feedbackToMarkdown(items: readonly SubmittedFeedbackRecord[]): string {
  const blocks = [
    '# Retours « Bug ou idée ? » · Myrte',
    '',
    `Exporté le ${new Date().toISOString().slice(0, 10)} · Total : ${items.length}`,
    '',
    '---',
    '',
  ];
  for (const r of items) {
    const tag = r.feedback_type === 'bug' ? 'BUG' : 'IDÉE';
    blocks.push(
      [
        `### [${tag}] ${r.title || 'Sans titre'} (\`${r.id}\`)`,
        `- **Date :** ${r.createdAt.slice(0, 19).replace('T', ' ')} | **Auteur :** ${r.tester_name || 'Anonyme'} | **Gravité :** ${r.severity}`,
        `- **Cible :** ${r.target_breadcrumb}`,
        `- **Support :** ${r.viewport_mode} (${r.theme})`,
        `- **Message :** ${r.description}`,
        ...(r.details ? [`- **Précisions :** ${r.details}`] : []),
        '',
        '---',
        '',
      ].join('\n'),
    );
  }
  return blocks.join('\n');
}
