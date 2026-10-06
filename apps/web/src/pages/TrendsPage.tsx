import { useEffect, useState } from 'react';
import { evaluateTrends, getTrends, setTrendStatus } from '@myrte/database';
import { supabase } from '../lib/supabase';

export function TrendsPage() {
  const [trends, setTrends] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  async function refresh() {
    const result = await getTrends(supabase);
    if (result.error) setError(result.error.message); else setTrends(result.data ?? []);
  }
  useEffect(() => { void refresh(); }, []);
  async function evaluate() {
    const result = await evaluateTrends(supabase);
    if (result.error) setError(result.error.message); else await refresh();
  }
  async function mark(id: string, status: 'relevant' | 'not_relevant' | 'unsure') {
    const result = await setTrendStatus(supabase, { trendId: id, status });
    if (result.error) setError(result.error.message); else await refresh();
  }
  return <section><h1>Tendances</h1><p>Les constats ci-dessous reposent sur des règles explicites, pas sur un modèle opaque.</p>
    <button type="button" onClick={() => void evaluate()}>Recalculer les tendances</button>
    {error ? <p role="alert">{error}</p> : null}
    {trends.length===0 ? <p>Aucune tendance suffisamment étayée pour le moment.</p> : <ul>{trends.map((t) => <li key={t.id}>
      <strong>{t.title}</strong><p>{t.statement}</p><p>Preuve : {t.numerator ?? '—'}{t.denominator ? ` / ${t.denominator}` : ''}</p>
      <button type="button" onClick={() => void mark(t.id,'relevant')}>Pertinent</button>{' '}
      <button type="button" onClick={() => void mark(t.id,'not_relevant')}>Pas pertinent</button>{' '}
      <button type="button" onClick={() => void mark(t.id,'unsure')}>Je ne sais pas encore</button>
    </li>)}</ul>}
  </section>;
}
