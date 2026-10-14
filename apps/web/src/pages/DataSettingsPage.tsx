import { useState } from 'react';
import { exportMyData } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';

function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function DataSettingsPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PublicActionError | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function onExport() {
    if (busy) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = await exportMyData(supabase);
      if (result.error) {
        setError(toPublicActionError(result.error, 'data_export'));
        return;
      }
      const date = new Date().toISOString().slice(0, 10);
      downloadJson(`myrte-mes-donnees-${date}.json`, result.data);
      setStatus('Export JSON généré dans votre navigateur.');
    } catch (cause) {
      setError(toPublicActionError(cause, 'data_export'));
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby="data-title">
    <h1 id="data-title">Mes données</h1>
    <p>Myrte conserve notamment votre profil, vos séances, vos bilans, vos tendances, vos réglages de partage, vos interactions sociales et, si vous participez à l’expérimentation, vos informations de suivi d’étude.</p>
    <h2>Exporter mes données</h2>
    <p>L’export JSON contient les données rattachées à votre compte. Les secrets techniques de notification Push ne sont pas inclus.</p>
    {status ? <p role="status">{status}</p> : null}
    {error ? <p role="alert">{error.message} (Code : {error.code})</p> : null}
    <button type="button" onClick={() => void onExport()} disabled={busy}>{busy ? 'Préparation…' : 'Télécharger mon export JSON'}</button>
    <h2>Suppression du compte</h2>
    <p>La suppression complète du compte reste volontairement indisponible dans ce WIP tant que la règle de conservation des données de recherche après retrait ou suppression n’est pas juridiquement validée. Elle ne sera pas simulée côté client.</p>
  </section>;
}
