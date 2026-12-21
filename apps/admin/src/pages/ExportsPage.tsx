import { useEffect, useRef, useState } from 'react';
import { exportResearchData, getAdminAssuranceLevel, getMyAdminRoles } from '@myrte/database';
import { Page } from '../ui/Page';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';
import { useAuth } from '../auth/AuthProvider';
import {
  isCurrentAdminRequestScope,
  mayConsumeSensitiveAdminResult,
  type AdminRequestScope,
} from '../auth/admin-request-scope';

function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  try {
    link.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ExportsPage() {
  const { session, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const mountedRef = useRef(false);
  const requestLockRef = useRef(false);
  const currentSessionRef = useRef(session);
  currentSessionRef.current = session;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function matchesCurrentAuth(scope: AdminRequestScope): Promise<boolean> {
    if (!mountedRef.current || !isCurrentAdminRequestScope(scope, currentSessionRef.current))
      return false;
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      return (
        !sessionError &&
        mayConsumeSensitiveAdminResult(
          scope,
          currentSessionRef.current,
          data.session,
          mountedRef.current,
        )
      );
    } catch {
      return false;
    }
  }

  async function exportResearch() {
    if (
      requestLockRef.current ||
      !user ||
      !session ||
      !window.confirm(
        'Générer un export de recherche pseudonymisé ? Cette action sera inscrite dans le journal d’audit administrateur.',
      )
    )
      return;

    const scope = { userId: user.id, accessToken: session.access_token };
    requestLockRef.current = true;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      // A confirmation dialog may have been left open while another tab
      // signed out. Do not send the export RPC under a different session.
      if (!(await matchesCurrentAuth(scope))) return;
      const result = await exportResearchData(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (result.error) {
        setError(publicErrorMessage(result.error, 'research_export'));
        return;
      }

      // The export can contain research information even if pseudonymized.
      // Revalidate assurance and effective role *before* initiating a local
      // browser download. The server's RLS/RPC authorization still applies.
      const assurance = await getAdminAssuranceLevel(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (assurance.error || assurance.data?.currentLevel !== 'aal2') {
        setError('Impossible de confirmer le niveau de sécurité requis pour cet export.');
        return;
      }
      const roles = await getMyAdminRoles(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (roles.error || !roles.roles.includes('researcher_admin')) {
        setError('Impossible de confirmer les droits nécessaires à cet export.');
        return;
      }

      downloadJson(`myrte-recherche-${new Date().toISOString().slice(0, 10)}.json`, result.data);
      setStatus('Export de recherche généré.');
    } catch (cause) {
      if (mountedRef.current && isCurrentAdminRequestScope(scope, currentSessionRef.current)) {
        setError(publicErrorMessage(cause, 'research_export'));
      }
    } finally {
      requestLockRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  }

  return (
    <Page
      id="exports-title"
      title="Exports"
      lead="Récupérer les données pseudonymisées pour les analyser dans le mémoire."
    >
      <section aria-labelledby="export-research-title">
        <h2 id="export-research-title">Export de recherche (JSON)</h2>
        <ul className="bullets">
          <li>Contient les codes participants et le social H2 sous forme de totaux.</li>
          <li>Ne contient ni adresse e-mail, ni texte libre personnel, ni graphe des relations.</li>
          <li>Chaque export est inscrit dans le journal d’audit.</li>
        </ul>
        {status ? <p role="status">{status}</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        <button
          type="button"
          className="btn now"
          disabled={busy}
          onClick={() => void exportResearch()}
        >
          {busy ? 'Génération…' : 'Générer l’export de recherche'}
        </button>
      </section>
    </Page>
  );
}
