import { useEffect, useState } from 'react';
import { getAdminTechnicalSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';

type Summary = { unresolved_error_count: number; critical_last_24h_count: number; latest_release_version: string | null; latest_release_deployed_at: string | null };
export function TechnicalPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void getAdminTechnicalSummary(supabase).then((result) => { if (result.error) setError(result.error.message); else setSummary((((result.data ?? [])[0] ?? null) as Summary | null)); setLoading(false); }); }, []);
  return <section><h1>Technique</h1>{error ? <p role="alert">{error}</p> : null}{loading ? <p role="status">Chargement…</p> : null}
    {summary ? <dl><dt>Erreurs non résolues</dt><dd>{summary.unresolved_error_count}</dd><dt>Critiques sur 24 h</dt><dd>{summary.critical_last_24h_count}</dd><dt>Dernière version</dt><dd>{summary.latest_release_version ?? 'Aucune'}</dd><dt>Déploiement</dt><dd>{summary.latest_release_deployed_at ? new Date(summary.latest_release_deployed_at).toLocaleString('fr-FR') : '—'}</dd></dl> : null}
  </section>;
}
