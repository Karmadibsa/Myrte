import { useEffect, useRef, useState } from 'react';
import { exportMyData } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { exportMyLocalData } from '../data-export/local';
import { isValidPersonalExport } from '../data-export/validate';
import { visibleAccountState } from '../lib/account-state';
import { supabase } from '../lib/supabase';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';
import { getLocalDataRisk, type LocalDataRisk } from '../offline/local-data-risk';
import { LOCAL_QUEUE_CHANGED_EVENT } from '../offline/queue-events';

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

type DataView = {
  userId: string | null;
  busy: 'server' | 'local' | null;
  error: PublicActionError | null;
  status: string | null;
  localRisk: LocalDataRisk | null;
  riskError: boolean;
};

function initialView(userId: string | null): DataView {
  return { userId, busy: null, error: null, status: null, localRisk: null, riskError: false };
}

export function DataSettingsPage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<DataView>(() => initialView(null));
  const generationRef = useRef(0);
  const activeUserRef = useRef(userId);
  activeUserRef.current = userId;
  const actionLockRef = useRef(false);
  const riskVersionRef = useRef(0);
  const { busy, error, status, localRisk, riskError } =
    visibleAccountState(stored, userId, initialView(userId));

  function commit(owner: string, generation: number, update: (previous: DataView) => DataView) {
    if (generationRef.current !== generation || activeUserRef.current !== owner) return;
    setStored(previous =>
      generationRef.current === generation && activeUserRef.current === owner
        && previous.userId === owner ? update(previous) : previous);
  }

  useEffect(() => {
    const generation = ++generationRef.current;
    actionLockRef.current = false;
    const owner = userId;
    setStored(initialView(owner));
    if (!owner) return () => {
      if (generationRef.current === generation) ++generationRef.current;
    };

    function updateRisk() {
      const version = ++riskVersionRef.current;
      void getLocalDataRisk(owner!).then(
        risk => {
          if (version === riskVersionRef.current)
            commit(owner!, generation, previous => ({ ...previous, localRisk: risk, riskError: false }));
        },
        () => {
          if (version === riskVersionRef.current)
            commit(owner!, generation, previous => ({ ...previous, localRisk: null, riskError: true }));
        },
      );
    }
    updateRisk();
    window.addEventListener(LOCAL_QUEUE_CHANGED_EVENT, updateRisk);
    window.addEventListener('focus', updateRisk);
    return () => {
      if (generationRef.current === generation) ++generationRef.current;
      riskVersionRef.current += 1;
      window.removeEventListener(LOCAL_QUEUE_CHANGED_EVENT, updateRisk);
      window.removeEventListener('focus', updateRisk);
    };
  }, [userId]);

  async function isStillSameAccount(owner: string, generation: number) {
    if (generationRef.current !== generation || activeUserRef.current !== owner) return false;
    const { data, error: sessionError } = await supabase.auth.getSession();
    return generationRef.current === generation && activeUserRef.current === owner
      && !sessionError && data.session?.user.id === owner;
  }

  async function performExport(kind: 'server' | 'local') {
    if (!userId || busy || actionLockRef.current) return;
    const owner = userId;
    const generation = generationRef.current;
    actionLockRef.current = true;
    commit(owner, generation, previous => ({ ...previous, busy: kind, error: null, status: null }));
    try {
      if (!(await isStillSameAccount(owner, generation))) throw new Error('data_export_account_changed');
      if (kind === 'server') {
        const result = await exportMyData(supabase);
        if (generationRef.current !== generation || activeUserRef.current !== owner) return;
        if (result.error) throw result.error;
        if (!(await isStillSameAccount(owner, generation))
          || !isValidPersonalExport(result.data, owner)) {
          throw new Error('data_export_invalid_or_account_changed');
        }
        // No asynchronous pause between this final owner check and the
        // browser download. Do not publish another account's JSON.
        if (activeUserRef.current !== owner || generationRef.current !== generation) return;
        downloadJson(`myrte-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`, result.data);
        commit(owner, generation, previous => ({
          ...previous, status: 'Export du compte généré dans votre navigateur.',
        }));
      } else {
        const data = await exportMyLocalData(supabase, owner);
        if (!(await isStillSameAccount(owner, generation))) throw new Error('local_export_account_changed');
        if (activeUserRef.current !== owner || generationRef.current !== generation) return;
        downloadJson(`myrte-brouillons-locaux-${new Date().toISOString().slice(0, 10)}.json`, data);
        commit(owner, generation, previous => ({
          ...previous,
          status: 'Copie des brouillons de cet appareil générée dans votre navigateur. Aucune synchronisation serveur n’est confirmée par cet export.',
        }));
      }
    } catch (cause) {
      commit(owner, generation, previous => ({
        ...previous, error: toPublicActionError(cause, 'data_export'),
      }));
    } finally {
      if (generationRef.current === generation) actionLockRef.current = false;
      commit(owner, generation, previous => ({ ...previous, busy: null }));
    }
  }

  return <section aria-labelledby="data-title">
    <h1 id="data-title">Mes données</h1>
    <p>Myrte conserve notamment votre profil, vos séances, vos bilans, vos tendances, vos réglages de partage, vos interactions sociales et, si vous participez à l’expérimentation, vos informations de suivi d’étude.</p>
    <h2>Exporter les données du compte</h2>
    <p>L’export JSON contient les données disponibles sur le serveur pour votre compte. Il n’inclut pas les secrets techniques Push ni les saisies encore uniquement sur cet appareil.</p>
    <button type="button" onClick={() => void performExport('server')}
      disabled={busy !== null || !userId}>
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
    {riskError ? <p role="alert">Impossible de vérifier le nombre de saisies conservées localement. Vous pouvez tenter un export, mais aucune absence de données n’est confirmée.</p> : null}
    <p><strong>Confidentialité :</strong> les deux fichiers téléchargés peuvent contenir vos objectifs, commentaires et informations personnelles. Conservez-les dans un emplacement privé.</p>
    <button type="button" onClick={() => void performExport('local')}
      disabled={busy !== null || !userId}>
      {busy === 'local' ? 'Préparation…' : 'Télécharger mes saisies locales'}
    </button>

    {status ? <p role="status">{status}</p> : null}
    {error ? <p role="alert">{error.message} (Code : {error.code})</p> : null}
    <h2>Suppression du compte</h2>
    <p>La suppression complète du compte reste volontairement indisponible dans ce WIP tant que la règle de conservation des données de recherche après retrait ou suppression n’est pas juridiquement validée. Elle ne sera pas simulée côté client.</p>
  </section>;
}
