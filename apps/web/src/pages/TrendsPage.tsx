import { Link } from '../app/Link';
import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import {
  evaluateTrends,
  getTrendEvidenceDetails,
  getTrends,
  setTrendStatus,
} from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { formatDayLabel } from '../lib/format-planned';
import { planningLabel, trendBasis, trendSentence } from '../trends/trend-text';
import { visibleAccountState } from '../lib/account-state';
import { publicErrorMessage } from '../lib/user-errors';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import {
  requireOwnTrends,
  requireTrendEvidenceDetails,
  type OwnedTrend,
  type TrendEvidenceDetail,
} from '../trends/read-contract';

type Trend = OwnedTrend;
type Evidence = TrendEvidenceDetail;

function trendStatusLabel(status: string) {
  if (status === 'relevant') return 'Pertinent';
  if (status === 'not_relevant') return 'Pas pertinent';
  if (status === 'unsure') return 'Je ne sais pas encore';
  if (status === 'archived') return 'Archivé';
  if (status === 'adjusted') return 'Pris en compte dans un ajustement';
  if (status === 'viewed') return 'Vu, sans avis enregistré';
  return 'À regarder';
}

const FEEDBACK = ['relevant', 'not_relevant', 'unsure'] as const;

type TrendsViewState = {
  userId: string | null;
  trends: Trend[] | null;
  evidenceByTrend: Record<string, Evidence[]>;
  openTrendId: string | null;
  evidenceBusyId: string | null;
  evidenceErrorId: string | null;
  busy: boolean;
  loading: boolean;
  error: string | null;
};

function emptyTrendsView(userId: string | null): TrendsViewState {
  return {
    userId,
    trends: null,
    evidenceByTrend: {},
    openTrendId: null,
    evidenceBusyId: null,
    evidenceErrorId: null,
    busy: false,
    loading: true,
    error: null,
  };
}

export function TrendsPage() {
  const { user, session } = useAuth();
  return (
    <AccountTrendsPage key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`} />
  );
}

function AccountTrendsPage() {
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const authRef = useRef(authSession);
  authRef.current = authSession;
  const [stored, setStored] = useState<TrendsViewState>(() => emptyTrendsView(null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const listRequestRef = useRef(0);
  const writeOwnerRef = useRef<string | null>(null);
  const state = visibleAccountState(stored, userId, emptyTrendsView(userId));
  const {
    trends,
    evidenceByTrend,
    openTrendId,
    evidenceBusyId,
    evidenceErrorId,
    busy,
    loading,
    error,
  } = state;

  async function sameTrendsSession(owner: string, token: string): Promise<boolean> {
    if (!owner || !token || userId !== owner || authRef.current?.access_token !== token)
      return false;
    try {
      const { data, error } = await supabase.auth.getSession();
      return (
        !error &&
        userId === owner &&
        authRef.current?.access_token === token &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  function commit(
    owner: string,
    lifecycle: number,
    change: (prev: TrendsViewState) => TrendsViewState,
  ) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored((current) =>
      current.userId === owner && lifecycleRef.current === lifecycle ? change(current) : current,
    );
  }

  async function refresh(owner: string, lifecycle: number) {
    const sequence = ++listRequestRef.current;
    const token = authSession?.access_token;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      loading: true,
      error: null,
    }));
    if (!token || !(await sameTrendsSession(owner, token))) return;
    try {
      const result = await getTrends(supabase);
      if (sequence !== listRequestRef.current || !(await sameTrendsSession(owner, token))) return;
      if (result.error) throw result.error;
      const rows = requireOwnTrends(result.data, owner);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        loading: false,
        error: null,
        trends: rows,
        // An evaluation or a new server read may invalidate prior evidence.
        evidenceByTrend: {},
        openTrendId: null,
        evidenceBusyId: null,
        evidenceErrorId: null,
      }));
    } catch (cause) {
      if (sequence !== listRequestRef.current || !(await sameTrendsSession(owner, token))) return;
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        loading: false,
        trends: null,
        evidenceByTrend: {},
        openTrendId: null,
        evidenceBusyId: null,
        evidenceErrorId: null,
        error: publicErrorMessage(cause, 'trends'),
      }));
    }
  }

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    setStored(emptyTrendsView(userId));
    if (userId) void refresh(userId, lifecycle);
    return () => {
      if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
    };
  }, [userId, reload]);

  async function performWrite(
    operation: 'evaluate' | 'mark',
    input?: { trendId: string; status: 'relevant' | 'not_relevant' | 'unsure' },
  ) {
    if (
      !userId ||
      busy ||
      loading ||
      !trends ||
      writeOwnerRef.current === userId ||
      (operation === 'mark' && (!input || !trends.some((trend) => trend.id === input.trendId)))
    )
      return;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const token = authSession?.access_token;
    if (!token) return;
    writeOwnerRef.current = owner;
    commit(owner, lifecycle, (previous) => ({ ...previous, busy: true, error: null }));
    try {
      if (!(await sameTrendsSession(owner, token))) return;
      const result =
        operation === 'evaluate'
          ? await evaluateTrends(supabase)
          : await setTrendStatus(supabase, input!);
      if (!(await sameTrendsSession(owner, token)) || lifecycleRef.current !== lifecycle) return;
      if (result.error) {
        // A failed transport does not prove the database ignored the write.
        // Refresh the server state before presenting a retryable error.
        await refresh(owner, lifecycle);
        if (!(await sameTrendsSession(owner, token))) return;
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error:
            publicErrorMessage(result.error, 'trends') +
            ' Vérifiez les constats rechargés avant de recommencer.',
        }));
        return;
      }
      await refresh(owner, lifecycle);
    } catch (cause) {
      if (!(await sameTrendsSession(owner, token))) return;
      await refresh(owner, lifecycle);
      if (!(await sameTrendsSession(owner, token))) return;
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error:
          publicErrorMessage(cause, 'trends') +
          ' Vérifiez les constats rechargés avant de recommencer.',
      }));
    } finally {
      if (writeOwnerRef.current === owner) writeOwnerRef.current = null;
      commit(owner, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  function evaluate() {
    void performWrite('evaluate');
  }

  function mark(id: string, status: 'relevant' | 'not_relevant' | 'unsure') {
    void performWrite('mark', { trendId: id, status });
  }

  async function loadEvidence(owner: string, lifecycle: number, trendId: string) {
    const token = authSession?.access_token;
    const listGeneration = listRequestRef.current;
    if (
      !token ||
      !trends?.some((trend) => trend.id === trendId) ||
      !(await sameTrendsSession(owner, token)) ||
      listGeneration !== listRequestRef.current
    )
      return;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      evidenceBusyId: trendId,
      evidenceErrorId: null,
      openTrendId: trendId,
    }));
    try {
      const result = await getTrendEvidenceDetails(supabase, trendId);
      if (listGeneration !== listRequestRef.current || !(await sameTrendsSession(owner, token)))
        return;
      if (result.error) throw result.error;
      const evidence = requireTrendEvidenceDetails(result.data);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        evidenceBusyId: previous.evidenceBusyId === trendId ? null : previous.evidenceBusyId,
        evidenceErrorId: previous.evidenceErrorId === trendId ? null : previous.evidenceErrorId,
        evidenceByTrend: {
          ...previous.evidenceByTrend,
          [trendId]: evidence,
        },
      }));
    } catch {
      if (listGeneration !== listRequestRef.current || !(await sameTrendsSession(owner, token)))
        return;
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        evidenceBusyId: previous.evidenceBusyId === trendId ? null : previous.evidenceBusyId,
        evidenceErrorId: previous.openTrendId === trendId ? trendId : previous.evidenceErrorId,
      }));
    }
  }

  function toggleEvidence(trendId: string) {
    if (!userId || loading || busy || !trends?.some((trend) => trend.id === trendId)) return;
    if (openTrendId === trendId) {
      commit(userId, lifecycleRef.current, (previous) => ({
        ...previous,
        openTrendId: null,
      }));
      return;
    }
    if (evidenceByTrend[trendId]) {
      commit(userId, lifecycleRef.current, (previous) => ({
        ...previous,
        openTrendId: trendId,
        evidenceErrorId: null,
      }));
      return;
    }
    void loadEvidence(userId, lifecycleRef.current, trendId);
  }

  return (
    <section className="ak-page" aria-labelledby="trends-title">
      <header className="ak-head">
        <h1 id="trends-title" className="h1">
          Tendances
        </h1>
        <p className="lead">Des constats tirés de vos séances, avec leurs preuves.</p>
      </header>
      {loading ? <LoadingState label="Chargement des tendances…" /> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button
            type="button"
            className="btn soft"
            disabled={busy}
            onClick={() => setReload((value) => value + 1)}
          >
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {!loading && !error && trends?.length === 0 ? (
        <div className="ak-card ak-empty">
          <h2 className="h2">Rien à signaler, et c’est normal</h2>
          <p>Aucune tendance suffisamment étayée pour le moment.</p>
          <p className="muted">
            Un constat apparaît quand la même chose se répète sur plusieurs séances, par exemple un
            jour souvent déplacé.
          </p>
          <Link className="btn now big" to="/seances/spontanee">
            Noter une activité déjà réalisée
          </Link>
        </div>
      ) : null}
      {!loading && !error && trends && trends.length > 0 ? (
        <ul className="ak-trends">
          {trends.map((trend) => {
            const evidence = evidenceByTrend[trend.id];
            const open = openTrendId === trend.id;
            const evidenceLoading = evidenceBusyId === trend.id;
            const evidenceFailed = evidenceErrorId === trend.id;
            return (
              <li key={trend.id} className="ak-card">
                <h2 className="h3">{trend.title}</h2>
                <p>{trendSentence(trend.statement)}</p>
                <p className="ak-fine">
                  {trendBasis(trend.numerator, trend.denominator)}
                  Votre avis : <strong>{trendStatusLabel(trend.status)}</strong>
                </p>
                <div className="ak-pills" role="group" aria-label="Ce constat vous parle-t-il ?">
                  {FEEDBACK.map((status) => (
                    <button
                      key={status}
                      type="button"
                      className="ak-pill ak-pill-plain"
                      aria-pressed={trend.status === status}
                      disabled={busy || loading || Boolean(error)}
                      onClick={() => mark(trend.id, status)}
                    >
                      {trendStatusLabel(status)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="link ak-aside"
                  aria-expanded={open}
                  disabled={busy || evidenceLoading}
                  onClick={() => toggleEvidence(trend.id)}
                >
                  {evidenceLoading
                    ? 'Chargement des preuves…'
                    : open
                      ? 'Masquer les preuves'
                      : 'Voir les preuves'}
                </button>
                {open ? (
                  <section aria-label={`Preuves du constat : ${trend.title}`}>
                    {evidenceLoading ? (
                      <p role="status">Recherche des éléments qui étayent ce constat…</p>
                    ) : null}
                    {evidenceFailed ? (
                      <div>
                        <p role="alert">
                          Impossible de vérifier les éléments de ce constat pour le moment.
                        </p>
                        <button
                          type="button"
                          className="btn soft"
                          onClick={() => {
                            if (userId) void loadEvidence(userId, lifecycleRef.current, trend.id);
                          }}
                        >
                          Réessayer les preuves
                        </button>
                      </div>
                    ) : null}
                    {!evidenceLoading && !evidenceFailed && evidence?.length === 0 ? (
                      <p>Aucun détail de preuve disponible.</p>
                    ) : null}
                    {evidence && evidence.length > 0 ? (
                      <ul className="ak-friends">
                        {evidence.map((item) => (
                          <li key={item.evidence_id}>
                            {[
                              item.session_date
                                ? formatDayLabel(item.session_date)
                                : 'Date non disponible',
                              item.activity_label,
                              item.reason_label,
                              planningLabel(item.planning_event_type),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      <button
        type="button"
        className="btn soft"
        disabled={busy || loading || !trends || Boolean(error)}
        onClick={evaluate}
      >
        {busy ? 'Recalcul en cours…' : 'Recalculer les tendances'}
      </button>
    </section>
  );
}
