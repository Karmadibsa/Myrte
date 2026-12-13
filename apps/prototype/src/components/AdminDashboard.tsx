import { useMemo, useState, type FormEvent, type JSX } from 'react';
import {
  AlertCircleIcon,
  BarChartIcon,
  Button,
  CalendarCheckIcon,
  Card,
  CheckCircleIcon,
  ChevronDownIcon,
  DownloadIcon,
  LockIcon,
  QrCodeIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  StatTile,
  StatusBadge,
  UsersIcon,
} from '@myrte/ui';
import {
  buildAnonymizedResearchExport,
  classifyH1Participant,
  computeSankeyFlows,
  evaluateH1CohortVerdict,
  type AdminParticipantRow,
  type H1Classification,
  type SankeyOutcomeId,
} from '../analytics/bilan-metrics';
import { ADMIN_COHORT_SEED, ADMIN_H2_MECHANISMS_SEED } from '../data/admin-cohort-seed';
import { getPersonaStudy, type PrototypeStoreState } from '../state/prototype-store';
import type { ViewportMode } from '../state/prototype-state';
import { useTablistKeyDown } from '../utils/a11y-hooks';
import { runSharedElementTransition } from '../utils/view-transition';
import { SankeyChart } from './SankeyChart';
import { EmptyState } from './ViewFeedback';

export interface AdminDashboardProps {
  viewportMode: ViewportMode;
  store: PrototypeStoreState;
}

type AdminTabId =
  'overview' | 'participants' | 'h1h2' | 'study' | 'exports' | 'technical' | 'settings';

type AdminRoleMode = 'all' | 'researcher_admin' | 'technical_admin';
type ParticipantFilter = 'all' | 'in_progress' | 'completed' | 'withdrawn' | 'purged';
type AuthPreviewState = 'authenticated' | 'signin' | 'mfa';

interface EnrichedParticipantRow extends AdminParticipantRow {
  studyVersion: string;
  appVersionAtEntry: string;
  enrolledAt: string;
  consentVerified: boolean;
  weeksSinceEnrollment: number;
  status: 'in_progress' | 'completed' | 'withdrawn' | 'purged';
  behavioralDataVisible: boolean;
  onboardingCompleted: boolean;
  lastStructuredActivityAt: string | null;
  currentWeekReviewCompleted: boolean | null;
}

interface TechnicalEventDemo {
  eventId: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  source: string;
  errorCode: string;
  appVersion: string;
  occurredAt: string;
  resolvedAt: string | null;
}

const H1_BADGE_MAP: Record<
  H1Classification,
  { label: string; tone: 'success' | 'danger' | 'warning' | 'neutral' }
> = {
  favorable: { label: 'Cas favorable', tone: 'success' },
  defavorable: { label: 'Cas défavorable', tone: 'danger' },
  mixte: { label: 'Cas mixte', tone: 'warning' },
  non_evaluable: { label: 'Non évaluable', tone: 'neutral' },
};

const PARTICIPANT_STATUS_BADGE: Record<
  EnrichedParticipantRow['status'],
  { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'brand' }
> = {
  in_progress: { label: 'En cours', tone: 'brand' },
  completed: { label: 'Terminé', tone: 'success' },
  withdrawn: { label: 'Retiré', tone: 'warning' },
  purged: { label: 'Purgé (retrait)', tone: 'danger' },
};

const SEVERITY_TONE: Record<TechnicalEventDemo['severity'], 'neutral' | 'warning' | 'danger'> = {
  info: 'neutral',
  warning: 'warning',
  error: 'danger',
  critical: 'danger',
};

const INITIAL_TECHNICAL_EVENTS: readonly TechnicalEventDemo[] = [
  {
    eventId: 'evt-push-01',
    severity: 'warning',
    source: 'notifications-worker',
    errorCode: 'PUSH_SUBSCRIPTION_410_EXPIRED',
    appVersion: '0.9.4-beta',
    occurredAt: '2026-12-06T08:14:00Z',
    resolvedAt: null,
  },
  {
    eventId: 'evt-sync-02',
    severity: 'error',
    source: 'bilan-edge-fn',
    errorCode: 'RETRY_TIMEOUT_TRANSIENT',
    appVersion: '0.9.4-beta',
    occurredAt: '2026-12-05T19:42:00Z',
    resolvedAt: null,
  },
  {
    eventId: 'evt-rls-03',
    severity: 'info',
    source: 'admin-audit-guard',
    errorCode: 'EXPORT_SHA256_VERIFIED',
    appVersion: '0.9.4-beta',
    occurredAt: '2026-12-04T11:20:00Z',
    resolvedAt: '2026-12-04T11:25:00Z',
  },
];

const ADMIN_TABS: ReadonlyArray<{
  id: AdminTabId;
  label: string;
  roles: readonly AdminRoleMode[];
}> = [
  { id: 'overview', label: 'Accueil', roles: ['all', 'researcher_admin'] },
  { id: 'participants', label: 'Participants', roles: ['all', 'researcher_admin'] },
  { id: 'h1h2', label: 'H1 & H2', roles: ['all', 'researcher_admin'] },
  { id: 'study', label: 'Étude', roles: ['all', 'researcher_admin'] },
  { id: 'exports', label: 'Exports', roles: ['all', 'researcher_admin'] },
  { id: 'technical', label: 'Technique', roles: ['all', 'technical_admin'] },
  { id: 'settings', label: 'Paramètres', roles: ['all', 'researcher_admin', 'technical_admin'] },
];

const ENROLLED_AT_BY_ID: Record<string, string> = {
  P01: '2026-11-02',
  P02: '2026-11-02',
  P03: '2026-11-04',
  P04: '2026-11-05',
  P05: '2026-11-07',
  P06: '2026-11-10',
  P07: '2026-11-14',
  P08: '2026-11-18',
  P09: '2026-11-23',
  P10: '2026-11-29',
  P11: '2026-12-04',
};

const WEEKS_BY_ID: Record<string, number> = {
  P01: 5,
  P02: 5,
  P03: 5,
  P04: 4,
  P05: 4,
  P06: 4,
  P07: 3,
  P08: 3,
  P09: 2,
  P10: 1,
  P11: 1,
};

function escapeCsvCell(value: string | number | boolean | null): string {
  const str = value === null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Construit un export CSV pseudonymisé prêt pour analyse tableur (BOM UTF-8 + séparateur `;`).
 * N'inclut aucune donnée personnelle ni note libre.
 */
export function buildAdminCohortCsv(rows: readonly AdminParticipantRow[]): string {
  const header = [
    'ID',
    'Jalon',
    'A_initial_pct',
    'A_actif_pct',
    'D_adapt_pct',
    'M_adapt_min',
    'Obstacles',
    'Ajustements_traces',
    'C1_charge',
    'C2a_planB',
    'D1_global',
    'D2_positif',
    'D3_ajuste',
    'J14',
    'J28',
    'Volet_E',
    'Classification_H1',
  ].join(';');

  const lines = rows.map((row) =>
    [
      row.studyId,
      row.stageReached,
      row.aInitialPct,
      row.aActifPct,
      row.dAdaptPct,
      row.mAdaptMinutes,
      row.obstaclesCount,
      row.adjustmentsTracedCount,
      row.c1Score,
      row.c2aScore,
      row.d1Score,
      row.d2Positive ? 'oui' : 'non',
      row.d3Adjusted ? 'oui' : 'non',
      row.hasJ14 ? 'oui' : 'non',
      row.hasJ28 ? 'oui' : 'non',
      row.voletETriggered ? 'oui' : 'non',
      classifyH1Participant(row),
    ]
      .map(escapeCsvCell)
      .join(';'),
  );

  return `\uFEFF${[header, ...lines].join('\r\n')}`;
}

function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatDateFr(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('fr-FR');
}

export function AdminDashboard({ viewportMode, store }: AdminDashboardProps): JSX.Element {
  const [adminTab, setAdminTab] = useState<AdminTabId>('overview');
  const [roleMode, setRoleMode] = useState<AdminRoleMode>('all');
  const [authPreview, setAuthPreview] = useState<AuthPreviewState>('authenticated');
  const [aalVerified, setAalVerified] = useState(true);
  const [loginEmail, setLoginEmail] = useState('chercheur@myrte.fr');
  const [loginPassword, setLoginPassword] = useState('demo-password');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaError, setMfaError] = useState<string | null>(null);

  const [selectedOutcome, setSelectedOutcome] = useState<SankeyOutcomeId | null>(null);
  const [participantFilter, setParticipantFilter] = useState<ParticipantFilter>('all');
  const [participantQuery, setParticipantQuery] = useState('');
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [technicalEvents, setTechnicalEvents] =
    useState<readonly TechnicalEventDemo[]>(INITIAL_TECHNICAL_EVENTS);

  const priscaStudy = getPersonaStudy(store, 'prisca');
  const stephaneStudy = getPersonaStudy(store, 'stephane');
  const newUserStudy = getPersonaStudy(store, 'new_user');
  const q = store.questionnaires;

  // 1. Base cohorte pseudonymisée pour calculs H1 et exports (sans lignes purgées)
  const liveCohort: AdminParticipantRow[] = ADMIN_COHORT_SEED.flatMap((row) => {
    if (row.studyId === 'P01' && priscaStudy.status === 'withdrawn') {
      if (priscaStudy.withdrawalRecord?.dataChoice === 'purge_before_publication') {
        return [];
      }
      return [{ ...row, voletETriggered: true }];
    }
    if (row.studyId === 'P02' && stephaneStudy.status === 'withdrawn') {
      if (stephaneStudy.withdrawalRecord?.dataChoice === 'purge_before_publication') {
        return [];
      }
      return [{ ...row, voletETriggered: true }];
    }
    if (row.studyId === 'P01' && (q.j14 || q.j28 || q.j42 || q.voletE)) {
      return [
        {
          ...row,
          hasJ14: row.hasJ14 || Boolean(q.j14),
          hasJ28: row.hasJ28 || Boolean(q.j28),
          stageReached: q.j42 ? 'J42+' : q.j28 ? 'J28' : row.stageReached,
          c1Score: q.j14?.c1Load ?? row.c1Score,
          c2aScore:
            q.j14?.c2aPlanB && q.j14.c2aPlanB !== 'none'
              ? Number(q.j14.c2aPlanB) || row.c2aScore
              : row.c2aScore,
          d1Score: q.j28?.d1Global ?? row.d1Score,
          d2Positive:
            q.j28?.d2Choice !== undefined
              ? q.j28.d2Choice.includes('adaptée') || q.j28.d2Choice.includes('maintenue')
              : row.d2Positive,
          d3Adjusted:
            q.j28?.d3AdjustedRoutine !== undefined
              ? q.j28.d3AdjustedRoutine === 'yes'
              : row.d3Adjusted,
          voletETriggered: row.voletETriggered || Boolean(q.voletE),
        },
      ];
    }
    return [row];
  });

  if (
    newUserStudy.optIn &&
    store.onboardingDemo.t0Completed &&
    !(
      newUserStudy.status === 'withdrawn' &&
      newUserStudy.withdrawalRecord?.dataChoice === 'purge_before_publication'
    )
  ) {
    liveCohort.push({
      studyId: 'P11',
      stageReached: q.j42 ? 'J42+' : q.j28 ? 'J28' : q.j14 ? 'J14' : 'J0',
      aInitialPct: 50,
      aActifPct: 67,
      dAdaptPct: 25,
      mAdaptMinutes: 25,
      obstaclesCount: 1,
      adjustmentsTracedCount: 1,
      c1Score: q.j14?.c1Load ?? 2,
      c2aScore: q.j14?.c2aPlanB && q.j14.c2aPlanB !== 'none' ? Number(q.j14.c2aPlanB) || 4 : 4,
      d1Score: q.j28?.d1Global ?? null,
      d2Positive: Boolean(q.j28?.d2Choice?.includes('adaptée')),
      d3Adjusted: q.j28?.d3AdjustedRoutine === 'yes',
      hasJ14: Boolean(q.j14),
      hasJ28: Boolean(q.j28),
      voletETriggered: Boolean(q.voletE) || newUserStudy.status === 'withdrawn',
      customTags: [],
    });
  }

  // 2. Liste enrichie pour l'annuaire Participants & fiches détail (inclut le statut purgé)
  const enrichedParticipants: EnrichedParticipantRow[] = useMemo(() => {
    const baseIds = [...ADMIN_COHORT_SEED];
    const hasP11InStore = newUserStudy.optIn && store.onboardingDemo.t0Completed;
    const p11Seed: AdminParticipantRow | null = hasP11InStore
      ? {
          studyId: 'P11',
          stageReached: q.j42 ? 'J42+' : q.j28 ? 'J28' : q.j14 ? 'J14' : 'J0',
          aInitialPct: 50,
          aActifPct: 67,
          dAdaptPct: 25,
          mAdaptMinutes: 25,
          obstaclesCount: 1,
          adjustmentsTracedCount: 1,
          c1Score: q.j14?.c1Load ?? 2,
          c2aScore: q.j14?.c2aPlanB && q.j14.c2aPlanB !== 'none' ? Number(q.j14.c2aPlanB) || 4 : 4,
          d1Score: q.j28?.d1Global ?? null,
          d2Positive: Boolean(q.j28?.d2Choice?.includes('adaptée')),
          d3Adjusted: q.j28?.d3AdjustedRoutine === 'yes',
          hasJ14: Boolean(q.j14),
          hasJ28: Boolean(q.j28),
          voletETriggered: Boolean(q.voletE) || newUserStudy.status === 'withdrawn',
          customTags: [],
        }
      : null;

    const sourceList = p11Seed ? [...baseIds, p11Seed] : baseIds;

    return sourceList.map((row) => {
      const liveMatch = liveCohort.find((item) => item.studyId === row.studyId);
      const effectiveRow = liveMatch ?? row;

      let status: EnrichedParticipantRow['status'] =
        effectiveRow.stageReached === 'J42+' ? 'completed' : 'in_progress';
      let behavioralDataVisible = true;

      if (row.studyId === 'P01' && priscaStudy.status === 'withdrawn') {
        const purged = priscaStudy.withdrawalRecord?.dataChoice === 'purge_before_publication';
        status = purged ? 'purged' : 'withdrawn';
        behavioralDataVisible = !purged;
      } else if (row.studyId === 'P02' && stephaneStudy.status === 'withdrawn') {
        const purged = stephaneStudy.withdrawalRecord?.dataChoice === 'purge_before_publication';
        status = purged ? 'purged' : 'withdrawn';
        behavioralDataVisible = !purged;
      } else if (row.studyId === 'P11' && newUserStudy.status === 'withdrawn') {
        const purged = newUserStudy.withdrawalRecord?.dataChoice === 'purge_before_publication';
        status = purged ? 'purged' : 'withdrawn';
        behavioralDataVisible = !purged;
      }

      return {
        ...effectiveRow,
        studyVersion: 'bêta-2026-v1',
        appVersionAtEntry:
          row.studyId === 'P11' || row.studyId === 'P10' ? '0.9.4-beta' : '0.9.2-beta',
        enrolledAt: ENROLLED_AT_BY_ID[row.studyId] ?? '2026-11-15',
        consentVerified: true,
        weeksSinceEnrollment: WEEKS_BY_ID[row.studyId] ?? 2,
        status,
        behavioralDataVisible,
        onboardingCompleted: true,
        lastStructuredActivityAt: behavioralDataVisible ? '2026-12-06T18:10:00Z' : null,
        currentWeekReviewCompleted: behavioralDataVisible ? row.studyId !== 'P10' : null,
      };
    });
  }, [
    liveCohort,
    newUserStudy.optIn,
    newUserStudy.status,
    newUserStudy.withdrawalRecord?.dataChoice,
    priscaStudy.status,
    priscaStudy.withdrawalRecord?.dataChoice,
    q.j14,
    q.j28,
    q.j42,
    q.voletE,
    stephaneStudy.status,
    stephaneStudy.withdrawalRecord?.dataChoice,
    store.onboardingDemo.t0Completed,
  ]);

  const j0Count = liveCohort.length;
  const j14Count = liveCohort.filter((r) => r.hasJ14).length;
  const j28Count = liveCohort.filter((r) => r.hasJ28).length;
  const j42Count = liveCohort.filter((r) => r.stageReached === 'J42+').length;
  const voletECount = liveCohort.filter((r) => r.voletETriggered).length;

  const verdict = evaluateH1CohortVerdict(liveCohort);
  const pilotDemoSessions = store.sessions.filter((s) => s.personaId !== 'axel');
  const cohortSankey = computeSankeyFlows(pilotDemoSessions);
  const customTagsRollup = Array.from(
    new Set([...store.customTags, ...liveCohort.flatMap((row) => row.customTags)]),
  );

  const visibleTabs = useMemo(
    () => ADMIN_TABS.filter((tab) => tab.roles.includes(roleMode)),
    [roleMode],
  );
  const visibleTabIds = useMemo(() => visibleTabs.map((t) => t.id), [visibleTabs]);
  const effectiveTab: AdminTabId = visibleTabIds.includes(adminTab)
    ? adminTab
    : (visibleTabIds[0] ?? 'settings');

  const handleAdminTabKeyDown = useTablistKeyDown(visibleTabIds, effectiveTab, (nextId) => {
    setAdminTab(nextId);
    if (nextId !== 'participants') {
      setSelectedParticipantId(null);
    }
  });

  const filteredParticipants = enrichedParticipants.filter((p) => {
    if (participantFilter !== 'all' && p.status !== participantFilter) return false;
    const query = participantQuery.trim().toLowerCase();
    if (query.length > 0 && !p.studyId.toLowerCase().includes(query)) return false;
    return true;
  });

  const selectedParticipant = selectedParticipantId
    ? (enrichedParticipants.find((p) => p.studyId === selectedParticipantId) ?? null)
    : null;

  const unresolvedErrorCount = technicalEvents.filter((e) => e.resolvedAt === null).length;
  const criticalCount = technicalEvents.filter(
    (e) => e.severity === 'critical' && e.resolvedAt === null,
  ).length;

  const studyActionsRows = liveCohort.flatMap((row) => [
    {
      participantCode: row.studyId,
      actionType: 'Questionnaire T0 (inclusion)',
      dueAt: ENROLLED_AT_BY_ID[row.studyId] ?? '2026-11-15',
      status: 'Terminée',
      completedAt: ENROLLED_AT_BY_ID[row.studyId] ?? '2026-11-15',
    },
    {
      participantCode: row.studyId,
      actionType: 'Questionnaire J14 (charge & plan B)',
      dueAt: '2026-11-28',
      status: row.hasJ14 ? 'Terminée' : 'En attente',
      completedAt: row.hasJ14 ? '2026-11-29' : null,
    },
    {
      participantCode: row.studyId,
      actionType: 'Questionnaire J28 (effet global H1/H2)',
      dueAt: '2026-12-12',
      status: row.hasJ28 ? 'Terminée' : 'Planifiée',
      completedAt: row.hasJ28 ? '2026-12-03' : null,
    },
    ...(row.voletETriggered
      ? [
          {
            participantCode: row.studyId,
            actionType: 'Volet E (inactivité / retrait)',
            dueAt: '2026-12-05',
            status: 'Déclenchée',
            completedAt: null,
          },
        ]
      : []),
  ]);

  const handleSignInSubmit = (event: FormEvent): void => {
    event.preventDefault();
    setMfaCode('');
    setMfaError(null);
    setAuthPreview('mfa');
  };

  const handleMfaSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const cleaned = mfaCode.replaceAll(/\s+/g, '');
    if (cleaned === '123456') {
      setAalVerified(true);
      setMfaError(null);
      setAuthPreview('authenticated');
      return;
    }
    setMfaError('Code TOTP invalide pour la démo. Utilisez 123456.');
  };

  if (authPreview === 'signin') {
    return (
      <div className="proto-stack" data-myrte-screen="Admin Connexion (apps/admin)">
        <div className="proto-admin-notice" role="note">
          <strong>Aperçu connexion Admin (apps/admin)</strong>
          <span>
            Double garde serveur : compte autorisé (<code>user_admin_roles</code>) + MFA AAL2
            obligatoire.
          </span>
        </div>

        <Card padding="md" className="proto-stack">
          <div className="proto-inline-between">
            <h1 className="proto-card-title">Connexion espace chercheur</h1>
            <Button variant="ghost" size="sm" onClick={() => setAuthPreview('authenticated')}>
              Quitter l’aperçu
            </Button>
          </div>
          <form className="proto-stack" onSubmit={handleSignInSubmit}>
            <div className="proto-field">
              <label className="proto-field__label" htmlFor="admin-login-email">
                Adresse e-mail administrateur
              </label>
              <input
                id="admin-login-email"
                type="email"
                className="proto-input"
                spellCheck={false}
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>
            <div className="proto-field">
              <label className="proto-field__label" htmlFor="admin-login-password">
                Mot de passe
              </label>
              <input
                id="admin-login-password"
                type="password"
                className="proto-input"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            <div className="proto-actions-row">
              <Button type="submit" variant="primary" size="md">
                Continuer vers MFA AAL2
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  if (authPreview === 'mfa') {
    return (
      <div className="proto-stack" data-myrte-screen="Admin MFA AAL2 (apps/admin)">
        <div className="proto-admin-notice" role="note">
          <strong>Vérification MFA TOTP requise (AAL2)</strong>
          <span>Aucune donnée cohorte n’est chargée tant que le second facteur est absent.</span>
        </div>

        <Card padding="md" className="proto-stack">
          <div className="proto-inline-between">
            <div className="proto-inline-label">
              <LockIcon size={18} />
              <h1 className="proto-card-title">Double authentification TOTP (AAL2)</h1>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setAuthPreview('authenticated')}>
              Retour tableau de bord
            </Button>
          </div>

          <Card padding="sm" variant="subtle" className="proto-stack-sm">
            <div className="proto-inline-label">
              <QrCodeIcon size={18} />
              <span>
                Clé TOTP démo : <code>MYRT-AAL2-DEMO-2026</code>
              </span>
            </div>
            <p className="proto-card-text">
              Saisissez le code à 6 chiffres généré par votre application TOTP (code test :{' '}
              <code>123456</code>).
            </p>
          </Card>

          <form className="proto-stack" onSubmit={handleMfaSubmit}>
            <div className="proto-field">
              <label className="proto-field__label" htmlFor="admin-mfa-code">
                Code de vérification (6 chiffres)
              </label>
              <input
                id="admin-mfa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                spellCheck={false}
                maxLength={6}
                placeholder="123456"
                className="proto-input"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
              />
            </div>
            {mfaError ? (
              <div className="proto-inline-error" role="alert">
                {mfaError}
              </div>
            ) : null}
            <div className="proto-actions-row">
              <Button type="submit" variant="primary" size="md">
                Valider AAL2
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={() => setAuthPreview('signin')}
              >
                Changer de compte
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="proto-stack" data-myrte-screen="Dashboard Chercheur (apps/admin)">
      <div className="proto-admin-notice" role="note">
        <strong>Maquette Chercheur &amp; Technique (apps/admin · local)</strong>
        <span>
          Accès dédié via <code>?admin=1</code> ou <code>#admin</code> · hors questionnaire d’avis
          testeur · compte créateur exclu.
        </span>
      </div>

      <div className="proto-page-head">
        <div className="proto-inline-between">
          <div>
            <h1 className="proto-page-title">Console Admin Myrte (P01 à P15 max.)</h1>
            <p className="proto-page-subtitle">
              Cohorte active : {j0Count} participant(s) · AAL2 {aalVerified ? 'vérifié' : 'inactif'}
              .
            </p>
          </div>
          <div className="proto-actions-row">
            <select
              aria-label="Simuler un rôle administrateur"
              className="proto-select"
              value={roleMode}
              onChange={(e) => setRoleMode(e.target.value as AdminRoleMode)}
            >
              <option value="all">Rôle : Chercheur + Technique</option>
              <option value="researcher_admin">Rôle : Chercheur seul</option>
              <option value="technical_admin">Rôle : Technique seul</option>
            </select>
            <Button
              variant="ghost"
              size="sm"
              icon={<LockIcon size={14} />}
              onClick={() => setAuthPreview('mfa')}
            >
              Aperçu MFA
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation par onglets fidèle à apps/admin */}
      <div
        className="proto-chip-row proto-chip-row--scroll"
        role="tablist"
        aria-label="Sections de l’interface administrateur"
      >
        {visibleTabs.map((tab) => {
          const active = effectiveTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`admin-tab-${tab.id}`}
              type="button"
              role="tab"
              tabIndex={active ? 0 : -1}
              aria-selected={active}
              aria-controls={`admin-panel-${tab.id}`}
              className={`proto-chip ${active ? 'proto-chip--active' : ''}`.trim()}
              onKeyDown={handleAdminTabKeyDown}
              onClick={() => {
                setAdminTab(tab.id);
                if (tab.id !== 'participants') {
                  setSelectedParticipantId(null);
                }
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`admin-panel-${effectiveTab}`}
        role="tabpanel"
        aria-labelledby={`admin-tab-${effectiveTab}`}
        className="proto-stack"
      >
        {effectiveTab === 'overview' ? (
          <>
            <div className="proto-grid proto-grid--2">
              <StatTile
                label="Entonnoir étude Bêta"
                value={`${j28Count} / ${j0Count}`}
                meta={`J0 : ${j0Count} · J14 : ${j14Count} · J28 : ${j28Count} · J42+ : ${j42Count} · Volet E : ${voletECount}`}
                tone="brand"
              />
              <StatTile
                label="Verdict H1 automatique"
                value={`${verdict.counts.favorable} / ${verdict.evaluableCount} favorables`}
                meta={`Seuil ≥ 5 évaluables (${verdict.evaluableCount}) · Mixtes : ${verdict.counts.mixte} · Défav. : ${verdict.counts.defavorable}`}
                tone="success"
              />
              <StatTile
                label="Mécanismes sociaux H2"
                value={`${ADMIN_H2_MECHANISMS_SEED.length} mécanismes`}
                meta="Exposés, utilisateurs actifs, D4a/D4b et pression sociale tracés"
                tone="neutral"
              />
              <StatTile
                label="Santé technique"
                value={`${unresolvedErrorCount} alerte(s)`}
                meta={`Critiques 24 h : ${criticalCount} · Release 0.9.4-beta`}
                tone={unresolvedErrorCount > 0 ? 'warning' : 'success'}
              />
            </div>

            <Card padding="md">
              <div className="proto-inline-label">
                <BarChartIcon size={18} />
                <h2 className="proto-card-title">Flux cohorte démo (hors compte créateur)</h2>
              </div>
              <SankeyChart
                summary={cohortSankey}
                viewportMode={viewportMode}
                selectedOutcome={selectedOutcome}
                onSelectOutcome={setSelectedOutcome}
              />
            </Card>

            <details className="proto-native-details">
              <summary className="proto-native-details__summary">
                <span>Cadre réglementaire pilote (15 places max · jusqu’au 30 avril 2027)</span>
                <ChevronDownIcon size={16} className="proto-native-details__chevron" />
              </summary>
              <div className="proto-native-details__content">
                <p className="proto-card-text">
                  Inclusions ouvertes jusqu’au <strong>29 mars 2027</strong> · Clôture de l’étude le{' '}
                  <strong>30 avril 2027</strong> · Le compte créateur (Axel) est systématiquement
                  exclu des métriques cohorte.
                </p>
              </div>
            </details>

            <details className="proto-native-details">
              <summary className="proto-native-details__summary">
                <span>
                  Étiquettes &amp; Sports personnalisés observés ({customTagsRollup.length})
                </span>
                <ChevronDownIcon size={16} className="proto-native-details__chevron" />
              </summary>
              <div className="proto-native-details__content">
                <div className="proto-chip-row">
                  {customTagsRollup.map((tag) => (
                    <StatusBadge key={tag} tone="brand">
                      {tag}
                    </StatusBadge>
                  ))}
                </div>
              </div>
            </details>
          </>
        ) : null}

        {effectiveTab === 'participants' ? (
          selectedParticipant ? (
            <div
              id="admin-participant-detail-card"
              tabIndex={-1}
              data-vt-participant-detail={selectedParticipant.studyId}
            >
              <Card padding="md" className="proto-stack">
                <div className="proto-inline-between">
                  <div className="proto-inline-label">
                    <UsersIcon size={18} />
                    <h2 className="proto-card-title">Participant {selectedParticipant.studyId}</h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const studyId = selectedParticipant.studyId;
                      const detailEl = document.querySelector(
                        `[data-vt-participant-detail="${studyId}"]`,
                      );
                      runSharedElementTransition({
                        sourceElement: detailEl instanceof HTMLElement ? detailEl : null,
                        transitionName: 'myrte-participant-card',
                        targetSelector: `[data-vt-participant="${studyId}"]`,
                        update: () => setSelectedParticipantId(null),
                        focusTargetId: `admin-participant-btn-${studyId}`,
                      });
                    }}
                  >
                    ← Retour aux participants
                  </Button>
                </div>

                <section aria-labelledby="participant-study-title" className="proto-stack-sm">
                  <h3 id="participant-study-title" className="proto-card-title">
                    Suivi de l’étude
                  </h3>
                  <dl className="proto-admin-dl">
                    <div className="proto-admin-dl__item">
                      <dt>Version étude</dt>
                      <dd>{selectedParticipant.studyVersion}</dd>
                    </div>
                    <div className="proto-admin-dl__item">
                      <dt>Version application à l’entrée</dt>
                      <dd>{selectedParticipant.appVersionAtEntry}</dd>
                    </div>
                    <div className="proto-admin-dl__item">
                      <dt>Entrée</dt>
                      <dd>{formatDateFr(selectedParticipant.enrolledAt)}</dd>
                    </div>
                    <div className="proto-admin-dl__item">
                      <dt>Consentement vérifié</dt>
                      <dd>{selectedParticipant.consentVerified ? 'Oui' : 'Non'}</dd>
                    </div>
                    <div className="proto-admin-dl__item">
                      <dt>Semaines depuis l’entrée</dt>
                      <dd>{selectedParticipant.weeksSinceEnrollment}</dd>
                    </div>
                    <div className="proto-admin-dl__item">
                      <dt>Statut étude</dt>
                      <dd>
                        <StatusBadge
                          tone={PARTICIPANT_STATUS_BADGE[selectedParticipant.status].tone}
                        >
                          {PARTICIPANT_STATUS_BADGE[selectedParticipant.status].label}
                        </StatusBadge>
                      </dd>
                    </div>
                  </dl>
                </section>

                <section aria-labelledby="participant-usage-title" className="proto-stack-sm">
                  <h3 id="participant-usage-title" className="proto-card-title">
                    Données d’usage &amp; indicateurs recherche
                  </h3>
                  {!selectedParticipant.behavioralDataVisible ? (
                    <p className="proto-card-text">
                      Les données d’usage de ce participant ne sont pas accessibles dans le
                      périmètre recherche actuel (retrait avec purge demandée avant publication).
                    </p>
                  ) : (
                    <dl className="proto-admin-dl">
                      <div className="proto-admin-dl__item">
                        <dt>Onboarding terminé</dt>
                        <dd>{selectedParticipant.onboardingCompleted ? 'Oui' : 'Non'}</dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>Dernière activité structurée</dt>
                        <dd>
                          {selectedParticipant.lastStructuredActivityAt
                            ? formatDateFr(selectedParticipant.lastStructuredActivityAt)
                            : 'Aucune'}
                        </dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>Bilan semaine courante</dt>
                        <dd>
                          {selectedParticipant.currentWeekReviewCompleted
                            ? 'Terminé'
                            : 'Non terminé'}
                        </dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>A_initial / A_actif</dt>
                        <dd className="myrte-tabular">
                          {selectedParticipant.aInitialPct} % / {selectedParticipant.aActifPct} %
                        </dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>D_adapt / M_adapt</dt>
                        <dd className="myrte-tabular">
                          {selectedParticipant.dAdaptPct} % ({selectedParticipant.mAdaptMinutes}{' '}
                          min)
                        </dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>Scores C1 / C2a / D1</dt>
                        <dd className="myrte-tabular">
                          {selectedParticipant.c1Score} / {selectedParticipant.c2aScore} /{' '}
                          {selectedParticipant.d1Score ?? '—'}
                        </dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>Questionnaires</dt>
                        <dd>
                          T0 : Oui · J14 : {selectedParticipant.hasJ14 ? 'Oui' : 'Non'} · J28 :{' '}
                          {selectedParticipant.hasJ28 ? 'Oui' : 'Non'} · Volet E :{' '}
                          {selectedParticipant.voletETriggered ? 'Déclenché' : 'Non'}
                        </dd>
                      </div>
                      <div className="proto-admin-dl__item">
                        <dt>Verdict H1</dt>
                        <dd>
                          <StatusBadge
                            tone={H1_BADGE_MAP[classifyH1Participant(selectedParticipant)].tone}
                          >
                            {H1_BADGE_MAP[classifyH1Participant(selectedParticipant)].label}
                          </StatusBadge>
                        </dd>
                      </div>
                    </dl>
                  )}
                </section>
              </Card>
            </div>
          ) : (
            <Card padding="md" className="proto-stack">
              <div className="proto-inline-between">
                <h2 className="proto-card-title">Participants pseudonymisés</h2>
                <StatusBadge tone="neutral">{filteredParticipants.length} affiché(s)</StatusBadge>
              </div>
              <p className="proto-card-text">
                Cette vue utilise uniquement le code participant (<code>P01</code> à{' '}
                <code>P15</code>), jamais l’adresse e-mail ni le prénom.
              </p>

              <div className="proto-two-cols">
                <input
                  type="search"
                  className="proto-input"
                  aria-label="Filtrer par code participant"
                  placeholder="Rechercher un code (ex. P01)…"
                  spellCheck={false}
                  value={participantQuery}
                  onChange={(e) => setParticipantQuery(e.target.value)}
                />
                <select
                  aria-label="Filtrer par statut"
                  className="proto-select"
                  value={participantFilter}
                  onChange={(e) => setParticipantFilter(e.target.value as ParticipantFilter)}
                >
                  <option value="all">Tous les statuts</option>
                  <option value="in_progress">En cours</option>
                  <option value="completed">Terminés (J42+)</option>
                  <option value="withdrawn">Retirés (données conservées)</option>
                  <option value="purged">Retirés + purgés</option>
                </select>
              </div>

              {filteredParticipants.length === 0 ? (
                <EmptyState
                  title="Aucun participant correspondant"
                  description="Modifiez la recherche ou réinitialisez les filtres de statut."
                  actionLabel="Réinitialiser les filtres"
                  onAction={() => {
                    setParticipantQuery('');
                    setParticipantFilter('all');
                  }}
                />
              ) : (
                <div className="proto-table-wrap">
                  <table className="proto-table myrte-tabular">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Version étude</th>
                        <th>Entrée</th>
                        <th>Consentement</th>
                        <th>Jalon</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredParticipants.map((participant) => {
                        const badge = PARTICIPANT_STATUS_BADGE[participant.status];
                        return (
                          <tr key={participant.studyId}>
                            <td>
                              <button
                                id={`admin-participant-btn-${participant.studyId}`}
                                type="button"
                                className="proto-admin-row-btn"
                                data-vt-participant={participant.studyId}
                                onClick={(event) => {
                                  const sourceEl = event.currentTarget;
                                  runSharedElementTransition({
                                    sourceElement: sourceEl,
                                    transitionName: 'myrte-participant-card',
                                    targetSelector: `[data-vt-participant-detail="${participant.studyId}"]`,
                                    update: () => setSelectedParticipantId(participant.studyId),
                                    focusTargetId: 'admin-participant-detail-card',
                                  });
                                }}
                              >
                                {participant.studyId}
                              </button>
                            </td>
                            <td>{participant.studyVersion}</td>
                            <td>{formatDateFr(participant.enrolledAt)}</td>
                            <td>{participant.consentVerified ? 'Oui' : 'Non'}</td>
                            <td>{participant.stageReached}</td>
                            <td>
                              <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )
        ) : null}

        {effectiveTab === 'h1h2' ? (
          <>
            <Card padding="md">
              <div className="proto-inline-between">
                <h2 className="proto-card-title">
                  Classement H1 pseudonymisé (4 catégories exclusives)
                </h2>
                <StatusBadge tone="success">
                  {verdict.counts.favorable} / {verdict.evaluableCount} favorables
                </StatusBadge>
              </div>
              <div className="proto-table-wrap proto-mt-2">
                <table className="proto-table myrte-tabular">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Jalon</th>
                      <th>A_initial</th>
                      <th>A_actif</th>
                      <th>D_adapt / M_adapt</th>
                      <th>C1 / C2a / D1</th>
                      <th>Verdict H1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveCohort.map((row) => {
                      const cat = classifyH1Participant(row);
                      const badge = H1_BADGE_MAP[cat];
                      return (
                        <tr key={row.studyId}>
                          <td>
                            <button
                              type="button"
                              className="proto-admin-row-btn"
                              onClick={() => {
                                setAdminTab('participants');
                                setSelectedParticipantId(row.studyId);
                              }}
                            >
                              {row.studyId}
                            </button>
                          </td>
                          <td>{row.stageReached}</td>
                          <td>{row.aInitialPct} %</td>
                          <td>{row.aActifPct} %</td>
                          <td>
                            {row.dAdaptPct} % ({row.mAdaptMinutes} min)
                          </td>
                          <td>
                            {row.c1Score} / {row.c2aScore} / {row.d1Score ?? '—'}
                          </td>
                          <td>
                            <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card padding="md">
              <h2 className="proto-card-title">
                Décompte H2 par mécanisme (Exposés → Utilisateurs → D4)
              </h2>
              <div className="proto-table-wrap proto-mt-2">
                <table className="proto-table myrte-tabular">
                  <thead>
                    <tr>
                      <th>Mécanisme social</th>
                      <th>Exposés</th>
                      <th>Utilisateurs</th>
                      <th>D4a (Motiv.)</th>
                      <th>D4b (Maintien)</th>
                      <th>Pression</th>
                      <th>Liaison séances</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ADMIN_H2_MECHANISMS_SEED.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.label}</strong>
                        </td>
                        <td>{row.exposedCount}</td>
                        <td>{row.activeUsersCount}</td>
                        <td>{row.d4aFavorable}</td>
                        <td>{row.d4bFavorable}</td>
                        <td>{row.pressureCount}</td>
                        <td>{row.linkageNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : null}

        {effectiveTab === 'study' ? (
          <Card padding="md" className="proto-stack">
            <div className="proto-inline-between">
              <div className="proto-inline-label">
                <CalendarCheckIcon size={18} />
                <h2 className="proto-card-title">Suivi de l’étude &amp; jalons (T0 → J42+)</h2>
              </div>
              <StatusBadge tone="brand">{j0Count} / 15 inclus</StatusBadge>
            </div>
            <p className="proto-card-text">
              Plafond cohorte : 15 participants maximum · fin des inclusions le 29 mars 2027 · fin
              de l’étude le 30 avril 2027.
            </p>
            <div className="proto-table-wrap">
              <table className="proto-table myrte-tabular">
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Action de suivi</th>
                    <th>Échéance</th>
                    <th>Statut</th>
                    <th>Terminée</th>
                  </tr>
                </thead>
                <tbody>
                  {studyActionsRows.map((row, index) => (
                    <tr key={`${row.participantCode}-${row.actionType}-${index}`}>
                      <td>
                        <strong>{row.participantCode}</strong>
                      </td>
                      <td>{row.actionType}</td>
                      <td>{formatDateFr(row.dueAt)}</td>
                      <td>
                        <StatusBadge
                          tone={
                            row.status === 'Terminée'
                              ? 'success'
                              : row.status === 'Déclenchée'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {row.status}
                        </StatusBadge>
                      </td>
                      <td>{row.completedAt ? formatDateFr(row.completedAt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : null}

        {effectiveTab === 'exports' ? (
          <Card padding="md" className="proto-stack">
            <div className="proto-inline-label">
              <DownloadIcon size={18} />
              <h2 className="proto-card-title">Exports pseudonymisés de l’étude</h2>
            </div>
            <p className="proto-card-text">
              Ces exports contiennent uniquement les indicateurs structurés et pseudonymes (
              <code>P01</code> à <code>P15</code>). Aucune adresse e-mail ni texte libre n’est
              inclus.
            </p>

            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="md"
                icon={<DownloadIcon size={15} />}
                onClick={() => {
                  const json = buildAnonymizedResearchExport(
                    liveCohort,
                    ADMIN_H2_MECHANISMS_SEED,
                    customTagsRollup,
                  );
                  triggerFileDownload(
                    'myrte-export-recherche-anonymise.json',
                    json,
                    'application/json;charset=utf-8',
                  );
                  setExportNotice(
                    `Export JSON généré (${liveCohort.length} participants pseudonymisés, hors Axel).`,
                  );
                }}
              >
                Exporter JSON anonymisé
              </Button>
              <Button
                variant="secondary"
                size="md"
                icon={<DownloadIcon size={15} />}
                onClick={() => {
                  const csv = buildAdminCohortCsv(liveCohort);
                  triggerFileDownload(
                    'myrte-cohorte-h1-anonymise.csv',
                    csv,
                    'text/csv;charset=utf-8',
                  );
                  setExportNotice(
                    `Export CSV cohorte H1 généré (${liveCohort.length} lignes, séparateur point-virgule).`,
                  );
                }}
              >
                Exporter CSV cohorte H1
              </Button>
            </div>

            {exportNotice ? (
              <div className="proto-callout proto-callout--success" role="status">
                <div className="proto-inline-label">
                  <CheckCircleIcon size={16} />
                  <span>{exportNotice}</span>
                </div>
              </div>
            ) : null}

            <Card padding="sm" variant="subtle" className="proto-stack-sm">
              <h3 className="proto-card-title">Contrôles RGPD avant export</h3>
              <ul className="proto-checklist">
                <li>Compte créateur (Axel) exclu automatiquement de la cohorte et du Sankey.</li>
                <li>
                  Participants retirés avec choix « purge avant publication » exclus du fichier.
                </li>
                <li>
                  Aucun identifiant direct (e-mail, prénom, texte libre) présent dans la sortie.
                </li>
              </ul>
            </Card>
          </Card>
        ) : null}

        {effectiveTab === 'technical' ? (
          <>
            <div className="proto-grid proto-grid--2">
              <StatTile
                label="Erreurs non résolues"
                value={String(unresolvedErrorCount)}
                meta={`Critiques sur 24 h : ${criticalCount}`}
                tone={unresolvedErrorCount > 0 ? 'warning' : 'success'}
              />
              <StatTile
                label="Dernière release"
                value="0.9.4-beta"
                meta="Déployée le 06/12/2026 · Notifications actives : 14"
                tone="brand"
              />
            </div>

            <Card padding="md" className="proto-stack-sm">
              <div className="proto-inline-label">
                <AlertCircleIcon size={18} />
                <h2 className="proto-card-title">Santé des notifications &amp; Push</h2>
              </div>
              <dl className="proto-admin-dl myrte-tabular">
                <div className="proto-admin-dl__item">
                  <dt>En attente / En cours</dt>
                  <dd>1 / 0</dd>
                </div>
                <div className="proto-admin-dl__item">
                  <dt>En réessai / Bloquées</dt>
                  <dd>1 / 0</dd>
                </div>
                <div className="proto-admin-dl__item">
                  <dt>Envoyées / Échouées / Annulées (24 h)</dt>
                  <dd>28 / 1 / 0</dd>
                </div>
                <div className="proto-admin-dl__item">
                  <dt>Abonnements Push actifs / révoqués</dt>
                  <dd>14 / 2</dd>
                </div>
                <div className="proto-admin-dl__item">
                  <dt>Âge maximal en attente</dt>
                  <dd>42 s</dd>
                </div>
              </dl>
            </Card>

            <Card padding="md" className="proto-stack">
              <div className="proto-inline-between">
                <h2 className="proto-card-title">Événements techniques récents</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RotateCcwIcon size={14} />}
                  onClick={() => setTechnicalEvents(INITIAL_TECHNICAL_EVENTS)}
                >
                  Réinitialiser
                </Button>
              </div>
              <div className="proto-table-wrap">
                <table className="proto-table myrte-tabular">
                  <thead>
                    <tr>
                      <th>Horodatage</th>
                      <th>Sévérité</th>
                      <th>Source</th>
                      <th>Code</th>
                      <th>Statut</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {technicalEvents.map((evt) => (
                      <tr key={evt.eventId}>
                        <td>{formatDateFr(evt.occurredAt)}</td>
                        <td>
                          <StatusBadge tone={SEVERITY_TONE[evt.severity]}>
                            {evt.severity}
                          </StatusBadge>
                        </td>
                        <td>{evt.source}</td>
                        <td>
                          <code>{evt.errorCode}</code>
                        </td>
                        <td>{evt.resolvedAt ? 'Résolu' : 'Ouvert'}</td>
                        <td>
                          {evt.resolvedAt === null ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setTechnicalEvents((prev) =>
                                  prev.map((item) =>
                                    item.eventId === evt.eventId
                                      ? { ...item, resolvedAt: new Date().toISOString() }
                                      : item,
                                  ),
                                )
                              }
                            >
                              Marquer résolu
                            </Button>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : null}

        {effectiveTab === 'settings' ? (
          <Card padding="md" className="proto-stack">
            <div className="proto-inline-label">
              <ShieldCheckIcon size={18} />
              <h2 className="proto-card-title">Paramètres &amp; sécurité administrateur</h2>
            </div>

            <dl className="proto-admin-dl">
              <div className="proto-admin-dl__item">
                <dt>Session active</dt>
                <dd>chercheur-pilote (local démo)</dd>
              </div>
              <div className="proto-admin-dl__item">
                <dt>Rôles actifs</dt>
                <dd>{roleMode === 'all' ? 'researcher_admin, technical_admin' : roleMode}</dd>
              </div>
              <div className="proto-admin-dl__item">
                <dt>Niveau d’assurance MFA</dt>
                <dd>
                  <StatusBadge tone={aalVerified ? 'success' : 'warning'}>
                    {aalVerified ? 'aal2 (vérifié)' : 'aal1 (incomplet)'}
                  </StatusBadge>
                </dd>
              </div>
              <div className="proto-admin-dl__item">
                <dt>Contact incident CNIL 72 h</dt>
                <dd>momper.axel.99@gmail.com</dd>
              </div>
            </dl>

            <div className="proto-actions-row">
              <Button variant="secondary" size="md" onClick={() => setAuthPreview('signin')}>
                Simuler Connexion Admin
              </Button>
              <Button variant="ghost" size="md" onClick={() => setAuthPreview('mfa')}>
                Tester l’écran MFA AAL2
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
