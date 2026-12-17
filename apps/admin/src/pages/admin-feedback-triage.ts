import type {
  FeedbackKind,
  FeedbackReportRow,
  FeedbackSeverity,
  FeedbackStatus,
} from '@myrte/database';

export type FeedbackFilter = 'all' | FeedbackStatus;

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: 'Nouveau',
  triaged: 'En cours',
  resolved: 'Résolu',
  wontfix: 'Écarté',
};

export const FEEDBACK_SEVERITY_LABELS: Record<FeedbackSeverity, string> = {
  blocking: 'Bloquant',
  annoying: 'Gênant',
  minor: 'Mineur',
  suggestion: 'Suggestion',
};

export const FEEDBACK_FILTER_OPTIONS: ReadonlyArray<{
  value: FeedbackFilter;
  label: string;
}> = [
  { value: 'all', label: 'Tous' },
  { value: 'new', label: 'Nouveaux' },
  { value: 'triaged', label: 'En cours' },
  { value: 'resolved', label: 'Résolus' },
  { value: 'wontfix', label: 'Écartés' },
];

const VALID_KINDS = new Set<FeedbackKind>(['bug', 'idea']);
const VALID_SEVERITIES = new Set<FeedbackSeverity>(['blocking', 'annoying', 'minor', 'suggestion']);
const VALID_STATUSES = new Set<FeedbackStatus>(['new', 'triaged', 'resolved', 'wontfix']);

/** Validates and normalizes feedback report rows returned by the admin RPC. */
export function requireAdminFeedbackReports(data: unknown): FeedbackReportRow[] {
  if (!Array.isArray(data)) return [];
  const rows: FeedbackReportRow[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (
      typeof record.id !== 'string' ||
      typeof record.route_path !== 'string' ||
      typeof record.category !== 'string' ||
      typeof record.summary !== 'string' ||
      typeof record.created_at !== 'string' ||
      !VALID_KINDS.has(record.kind as FeedbackKind) ||
      !VALID_SEVERITIES.has(record.severity as FeedbackSeverity) ||
      !VALID_STATUSES.has(record.status as FeedbackStatus)
    ) {
      continue;
    }
    rows.push({
      id: record.id,
      kind: record.kind as FeedbackKind,
      route_path: record.route_path,
      category: record.category,
      severity: record.severity as FeedbackSeverity,
      summary: record.summary,
      status: record.status as FeedbackStatus,
      created_at: record.created_at,
    });
  }
  return rows;
}

/** Summarizes total, open, bug, and idea counts for the triage KPI strip. */
export function summarizeFeedbackReports(rows: ReadonlyArray<FeedbackReportRow>) {
  let open = 0;
  let bugs = 0;
  let ideas = 0;
  for (const row of rows) {
    if (row.status === 'new' || row.status === 'triaged') open += 1;
    if (row.kind === 'bug') bugs += 1;
    if (row.kind === 'idea') ideas += 1;
  }
  return {
    total: rows.length,
    open,
    bugs,
    ideas,
  };
}
