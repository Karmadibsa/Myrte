import { useEffect, useState } from 'react';
import { exportMyData } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { exportMyLocalData } from '../data-export/local';
import { getLocalDataRisk, type LocalDataRisk } from '../offline/local-data-risk';
import { LOCAL_QUEUE_CHANGED_EVENT } from '../offline/queue-events';
import { isValidPersonalExport } from '../data-export/validate';
import { supabase } from '../lib/supabase';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';

function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Do not revoke the object URL in the same task as the click: some
    // browsers still need it to start the download asynchronously.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export function DataSettingsPage() {
  const { user } = useAuth();
  const [busy, setBusy] = useState<'server' | 'local' | null>(null);
  const [error, setError] = useState<PublicActionError | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [localRisk, setLocalRisk] = useState<LocalDataRisk | null>(null);

  useEffect(() => {
    let active = true;
    const userId = user?.id;
    if (!userId) return () => { active = false; };

    function updateRisk() {
      void getLocalDataRisk(userId!).then(
        (risk) => { if (active) setLocalRisk(risk); },
        () => { if (active) setLocalRisk(null); },
      );
    }
    updateRisk();
    window.addEventListener(LOCAL_QUEUE_CHANGED_EVENT, updateRisk);
    return () => {
      active = false;
      window.removeEventListener(LOCAL_QUEUE_CHANGED_EVENT, updateRisk);
    };
  }, [user?.id]);

  async function isStillSameAccount(userId: string) {
    const { data, error: sessionError } = await supabase.auth.getSession();
    return !sessionError && data.session?.user.id === userId;
  }

  async function onExport() {
    if (busy || !user) return;
    const userId = user.id;
    setBusy('server');
    setError(null);
    setStatus(null);
    try {
      if (!(await isStillSameAccount(userId))) throw new Error('data_export_account_changed');
      const result = await exportMyData(supabase);
      if (result.error) {
        setError(toPublicActionError(result.error, 'data_export'));
        return;
      }
      if (!(await isStillSameAccount(userId)) || !isValidPersonalExport(result.data, userId)) {
        throw new Error('data_export_invalid_or_account_changed');
      }
      downloadJson(`myrte-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`, result.data);
      setStatus('Export du compte généré dans votre navigateur.');
    } catch (cause) {
      setError(toPublicActionError(cause, 'data_export'));
    } finally {
      setBusy(null);
    }
  }

  async function onExportLocal() {
    if (busy || !user) return;
    setBusy('local');
    setError(null);
    setStatus(null);
    try {
      const data = await exportMyLocalData(supabase, user.id);
      downloadJson(`myrte-brouillons-locaux-${new Date().toISOString().slice(0, 10)}.json`, data);
      setStatus('Copie des brouillons de cet appareil générée dans votre navigateur. Aucune synchronisation serveur n’est confirmée par cet export.');
    } catch (cause) {
      setError(toPublicActionError(cause, 'data_export'));
    } finally {
      setBusy(null);
    }
  }

  return <section aria-labelledby="data-title">
    <h1 id="data-title">Mes données</h1>
    <p>Myrte conserve notamment votre profil, vos séances, vos bilans, vos tendances, vos réglages de partage, vos interactions sociales et, si vous participez à l’expérimentation, vos informations de suivi d’étude.</p>
    <h2>Exporter les données du compte</h2>
    <p>L’export JSON contient les données disponibles sur le serveur pour votre compte. Il n’inclut pas les secrets techniques Push ni les saisies encore uniquement sur cet appareil.</p>
    <button type="button" onClick={() => void onExport()} disabled={busy !== null}>
      {busy === 'server' ? 'Préparation…' : 'Télécharger mon export JSON'}
    </button>

    <h2>Exporter mes saisies locales</h2>
    <p>Ce fichier distinct contient vos brouillons et opérations en attente, conservés uniquement sur ce navigateur. Certaines données peuvent ne pas encore être synchronisées. Il n’est ni envoyé au serveur ni partagé automatiquement.</p>
    {localRisk ? <p role="status">
      Cet appareil contient actuellement {localRisk.draftCount} brouillon{localRisk.draftCount > 1 ? 's' : ''}
      {' '}et {localRisk.unsyncedCount} saisie{localRisk.unsyncedCount > 1 ? 's' : ''} non synchronisée{localRisk.unsyncedCount > 1 ? 's' : ''}.
      {localRisk.expiringSoonCount > 0
        ? ` Attention : ${localRisk.expiringSoonCount} saisie(s) locale(s) arrivent à expiration dans les 24 heures.`
        : ''}
    </p> : null}
    <p><strong>Confidentialité :</strong> les deux fichiers téléchargés peuvent contenir vos objectifs, commentaires et informations personnelles. Conservez-les dans un emplacement privé.</p>
    <button type="button" onClick={() => void onExportLocal()} disabled={busy !== null}>
      {busy === 'local' ? 'Préparation…' : 'Télécharger mes saisies locales'}
    </button>

    {status ? <p role="status">{status}</p> : null}
    {error ? <p role="alert">{error.message} (Code : {error.code})</p> : null}
    <h2>Suppression du compte</h2>
    <p>La suppression complète du compte reste volontairement indisponible dans ce WIP tant que la règle de conservation des données de recherche après retrait ou suppression n’est pas juridiquement validée. Elle ne sera pas simulée côté client.</p>
  </section>;
}
