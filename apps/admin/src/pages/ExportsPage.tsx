import { useState } from 'react';
import { exportResearchData } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';

function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ExportsPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function exportResearch() {
    if (busy || !window.confirm('Générer un export de recherche pseudonymisé ? Cette action sera inscrite dans le journal d’audit administrateur.')) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = await exportResearchData(supabase);
      if (result.error) {
        setError(publicErrorMessage(result.error, 'research_export'));
        return;
      }
      downloadJson(`myrte-recherche-${new Date().toISOString().slice(0, 10)}.json`, result.data);
      setStatus('Export de recherche généré.');
    } catch (cause) {
      setError(publicErrorMessage(cause, 'research_export'));
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby="exports-title"><h1 id="exports-title">Exports</h1>
    <p>L’export de recherche utilise les codes participants, exclut les adresses e-mail et les champs libres personnels, et agrège le social H2 plutôt que d’exporter un graphe relationnel.</p>
    {status ? <p role="status">{status}</p> : null}{error ? <p role="alert">{error}</p> : null}
    <button type="button" disabled={busy} onClick={() => void exportResearch()}>{busy ? 'Génération…' : 'Générer l’export de recherche'}</button>
  </section>;
}
