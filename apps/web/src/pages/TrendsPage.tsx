import { useEffect, useState } from 'react';
import {
  evaluateTrends,
  getTrendEvidenceDetails,
  getTrends,
  setTrendStatus,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

type Trend = {
  id: string;
  title: string;
  statement: string;
  numerator: number | null;
  denominator: number | null;
  status: string;
};

type Evidence = {
  evidence_id: string;
  evidence_type: string;
  session_id: string | null;
  activity_label: string | null;
  session_date: string | null;
  planning_event_type: string | null;
  reason_label: string | null;
};

function trendStatusLabel(status: string) {
  if (status === 'relevant') return 'Pertinent';
  if (status === 'not_relevant') return 'Pas pertinent';
  if (status === 'unsure') return 'Je ne sais pas encore';
  if (status === 'archived') return 'Archivé';
  if (status === 'adjusted') return 'Pris en compte dans un ajustement';
  if (status === 'viewed') return 'Vu, sans avis enregistré';
  return 'À regarder';
}

export function TrendsPage() {
  const [trends, setTrends] = useState<Trend[]>([]);
  const [evidenceByTrend, setEvidenceByTrend] = useState<Record<string, Evidence[]>>({});
  const [openTrendId, setOpenTrendId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [evidenceBusyId, setEvidenceBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const result = await getTrends(supabase);
      if (result.error) setError(publicErrorMessage(result.error, 'trends'));
      else setTrends((result.data ?? []) as Trend[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'trends'));
    }
  }

  useEffect(() => { void refresh(); }, []);

  async function evaluate() {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const result = await evaluateTrends(supabase);
      if (result.error) {
        setError(publicErrorMessage(result.error, 'trends'));
        return;
      }
      await refresh();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'trends'));
    } finally {
      setBusy(false);
    }
  }

  async function mark(id: string, status: 'relevant' | 'not_relevant' | 'unsure') {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const result = await setTrendStatus(supabase, { trendId: id, status });
      if (result.error) {
        setError(publicErrorMessage(result.error, 'trends'));
        return;
      }
      await refresh();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'trends'));
    } finally {
      setBusy(false);
    }
  }

  async function toggleEvidence(trendId: string) {
    if (openTrendId === trendId) {
      setOpenTrendId(null);
      return;
    }

    setOpenTrendId(trendId);
    if (evidenceByTrend[trendId]) return;

    setEvidenceBusyId(trendId); setError(null);
    try {
      const result = await getTrendEvidenceDetails(supabase, trendId);
      if (result.error) {
        setError(publicErrorMessage(result.error, 'trends'));
        return;
      }
      setEvidenceByTrend((current) => ({
        ...current,
        [trendId]: (result.data ?? []) as Evidence[],
      }));
    } catch (cause) {
      setError(publicErrorMessage(cause, 'trends'));
    } finally {
      setEvidenceBusyId(null);
    }
  }

  return <section>
    <h1>Tendances</h1>
    <p>Les constats ci-dessous reposent sur des règles explicites, pas sur un modèle opaque.</p>
    <button type="button" disabled={busy} onClick={() => void evaluate()}>
      {busy ? 'Recalcul en cours…' : 'Recalculer les tendances'}
    </button>
    {error ? <p role="alert">{error}</p> : null}
    {trends.length===0 ? <p>Aucune tendance suffisamment étayée pour le moment.</p> : <ul>{trends.map((trend) => {
      const evidence=evidenceByTrend[trend.id] ?? [];
      const open=openTrendId===trend.id;
      return <li key={trend.id}>
        <strong>{trend.title}</strong>
        <p>{trend.statement}</p>
        <p>Base du constat : {trend.numerator ?? '—'}{trend.denominator ? ` / ${trend.denominator}` : ''}</p>
        <p>Votre avis : <strong>{trendStatusLabel(trend.status)}</strong></p>
        <button type="button" disabled={evidenceBusyId===trend.id} onClick={() => void toggleEvidence(trend.id)}>
          {evidenceBusyId===trend.id ? 'Chargement des preuves…' : open ? 'Masquer les preuves' : 'Voir les preuves'}
        </button>{' '}
        <button type="button" disabled={busy} onClick={() => void mark(trend.id,'relevant')}>Pertinent</button>{' '}
        <button type="button" disabled={busy} onClick={() => void mark(trend.id,'not_relevant')}>Pas pertinent</button>{' '}
        <button type="button" disabled={busy} onClick={() => void mark(trend.id,'unsure')}>Je ne sais pas encore</button>
        {open ? <section aria-label={`Preuves du constat : ${trend.title}`}>
          {evidence.length===0 && evidenceBusyId!==trend.id ? <p>Aucun détail de preuve disponible.</p> : <ul>{evidence.map((item) => <li key={item.evidence_id}>
            {item.session_date ? new Date(`${item.session_date}T12:00:00`).toLocaleDateString('fr-FR') : 'Date non disponible'}
            {item.activity_label ? ` — ${item.activity_label}` : ''}
            {item.reason_label ? ` — raison : ${item.reason_label}` : ''}
            {item.planning_event_type ? ` — organisation : ${item.planning_event_type}` : ''}
          </li>)}</ul>}
        </section> : null}
      </li>;
    })}</ul>}
  </section>;
}
