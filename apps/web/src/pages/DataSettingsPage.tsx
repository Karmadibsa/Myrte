import { useEffect, useRef, useState } from 'react';
import { exportMyData } from '@myrte/database';
import { DeleteAccountSection } from '../profile/DeleteAccountSection';
import { useAuth } from '../auth/AuthProvider';
import { exportMyLocalData } from '../data-export/local';
import { isValidPersonalExport } from '../data-export/validate';
import { visibleAccountState } from '../lib/account-state';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { supabase } from '../lib/supabase';
import { buildReadableExport } from '../data-export/readable';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';
import { getLocalDataRisk, type LocalDataRisk } from '../offline/local-data-risk';
import { LOCAL_QUEUE_CHANGED_EVENT } from '../offline/queue-events';

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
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

function downloadJson(filename: string, payload: unknown) {
  downloadFile(filename, JSON.stringify(payload, null, 2), 'application/json');
}

type DataView = {
  userId: string | null;
  busy: 'server' | 'readable' | 'local' | null;
  error: PublicActionError | null;
  status: string | null;
  localRisk: LocalDataRisk | null;
  riskError: boolean;
};

function initialView(userId: string | null): DataView {
  return { userId, busy: null, error: null, status: null, localRisk: null, riskError: false };
}

export function DataSettingsPage() {
  const { user, session } = useAuth();
  // Private downloads must not reuse state from a previous Auth instance,
  // including a new JWT for the same user ID.
  return (
    <ScopedDataSettingsPage
      key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function ScopedDataSettingsPage() {
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<DataView>(() => initialView(null));
  const generationRef = useRef(0);
  const activeUserRef = useRef(userId);
  const authSessionRef = useRef(authSession);
  activeUserRef.current = userId;
  authSessionRef.current = authSession;
  const actionLockRef = useRef(false);
  const riskVersionRef = useRef(0);
  const { busy, error, status, localRisk, riskError } = visibleAccountState(
    stored,
    userId,
    initialView(userId),
  );

  function commit(owner: string, generation: number, update: (previous: DataView) => DataView) {
    if (generationRef.current !== generation || activeUserRef.current !== owner) return;
    setStored((previous) =>
      generationRef.current === generation &&
      activeUserRef.current === owner &&
      previous.userId === owner
        ? update(previous)
        : previous,
    );
  }

  useEffect(() => {
    const generation = ++generationRef.current;
    actionLockRef.current = false;
    const owner = userId;
    setStored(initialView(owner));
    if (!owner)
      return () => {
        if (generationRef.current === generation) ++generationRef.current;
      };

    function updateRisk() {
      const version = ++riskVersionRef.current;
      const token = authSession?.access_token;
      if (!token) return;
      void getLocalDataRisk(owner!).then(
        async (risk) => {
          if (
            version === riskVersionRef.current &&
            (await isStillSameAccount(owner!, generation, token))
          ) {
            commit(owner!, generation, (previous) => ({
              ...previous,
              localRisk: risk,
              riskError: false,
            }));
          }
        },
        async () => {
          if (
            version === riskVersionRef.current &&
            (await isStillSameAccount(owner!, generation, token))
          ) {
            commit(owner!, generation, (previous) => ({
              ...previous,
              localRisk: null,
              riskError: true,
            }));
          }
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
  }, [userId, authSession]);

  async function isStillSameAccount(owner: string, generation: number, token: string) {
    if (
      !owner ||
      !token ||
      generationRef.current !== generation ||
      activeUserRef.current !== owner ||
      authSessionRef.current?.access_token !== token
    )
      return false;
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      return (
        generationRef.current === generation &&
        activeUserRef.current === owner &&
        authSessionRef.current?.access_token === token &&
        !sessionError &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function performExport(kind: 'server' | 'readable' | 'local') {
    if (!userId || busy || actionLockRef.current) return;
    const owner = userId;
    const generation = generationRef.current;
    const token = authSession?.access_token;
    if (!token) return;
    actionLockRef.current = true;
    commit(owner, generation, (previous) => ({
      ...previous,
      busy: kind,
      error: null,
      status: null,
    }));
    try {
      if (!(await isStillSameAccount(owner, generation, token)))
        throw new Error('data_export_account_changed');
      if (kind === 'server' || kind === 'readable') {
        const result = await exportMyData(supabase);
        if (generationRef.current !== generation || activeUserRef.current !== owner) return;
        if (result.error) throw result.error;
        if (
          !(await isStillSameAccount(owner, generation, token)) ||
          !isValidPersonalExport(result.data, owner)
        ) {
          throw new Error('data_export_invalid_or_account_changed');
        }
        // No asynchronous pause between this final owner check and the
        // browser download. Do not publish another account's JSON.
        if (
          activeUserRef.current !== owner ||
          generationRef.current !== generation ||
          authSessionRef.current?.access_token !== token
        )
          return;
        const day = new Date().toISOString().slice(0, 10);
        if (kind === 'readable')
          downloadFile(
            `myrte-mes-donnees-${day}.html`,
            buildReadableExport(result.data),
            'text/html',
          );
        else downloadJson(`myrte-mes-donnees-${day}.json`, result.data);
        commit(owner, generation, (previous) => ({
          ...previous,
          status: 'Export du compte généré dans votre navigateur.',
        }));
      } else {
        const data = await exportMyLocalData(supabase, owner, token);
        if (!(await isStillSameAccount(owner, generation, token)))
          throw new Error('local_export_account_changed');
        if (
          activeUserRef.current !== owner ||
          generationRef.current !== generation ||
          authSessionRef.current?.access_token !== token
        )
          return;
        downloadJson(`myrte-brouillons-locaux-${new Date().toISOString().slice(0, 10)}.json`, data);
        commit(owner, generation, (previous) => ({
          ...previous,
          status:
            'Copie des brouillons de cet appareil générée dans votre navigateur. Aucune synchronisation serveur n’est confirmée par cet export.',
        }));
      }
    } catch (cause) {
      commit(owner, generation, (previous) => ({
        ...previous,
        error: toPublicActionError(cause, 'data_export'),
      }));
    } finally {
      if (generationRef.current === generation) actionLockRef.current = false;
      commit(owner, generation, (previous) => ({ ...previous, busy: null }));
    }
  }

  return (
    <section className="ak-page ak-settings" aria-labelledby="data-title">
      <header className="ak-head">
        <h1 id="data-title" className="h1">
          Mes données
        </h1>
        <p>Récupérez vos données quand vous voulez. Les fichiers restent chez vous.</p>
      </header>
      {status ? <p role="status">{status}</p> : null}
      {error ? (
        <p role="alert">
          {error.message} (Code : {error.code})
        </p>
      ) : null}
      <section className="ak-card" aria-labelledby="data-account-title">
        <h2 id="data-account-title" className="h3">
          Mon compte
        </h2>
        <button
          type="button"
          className="btn soft"
          onClick={() => void performExport('readable')}
          disabled={busy !== null || !userId}
        >
          {busy === 'readable' ? 'Préparation…' : 'Télécharger une version lisible (page web)'}
        </button>
        <button
          type="button"
          className="btn line"
          onClick={() => void performExport('server')}
          disabled={busy !== null || !userId}
        >
          {busy === 'server' ? 'Préparation…' : 'Télécharger mon export JSON'}
        </button>
      </section>
      <section className="ak-card" aria-labelledby="data-device-title">
        <h2 id="data-device-title" className="h3">
          Cet appareil
        </h2>
        {localRisk ? (
          <p role="status" className="ak-plain">
            {localRisk.draftCount + localRisk.unsyncedCount === 0
              ? 'Tout est enregistré sur votre compte.'
              : `${localRisk.draftCount} brouillon${localRisk.draftCount > 1 ? 's' : ''} et ${localRisk.unsyncedCount} saisie${localRisk.unsyncedCount > 1 ? 's' : ''} non synchronisée${localRisk.unsyncedCount > 1 ? 's' : ''}.`}
            {localRisk.expiringSoonCount > 0
              ? ` Attention : ${localRisk.expiringSoonCount} saisie(s) locale(s) arrivent à expiration dans les 24 heures.`
              : ''}
          </p>
        ) : null}
        {riskError ? (
          <p role="alert">
            Impossible de vérifier le nombre de saisies conservées localement. Vous pouvez tenter un
            export, mais aucune absence de données n’est confirmée.
          </p>
        ) : null}
        <button
          type="button"
          className="btn line"
          onClick={() => void performExport('local')}
          disabled={busy !== null || !userId}
        >
          {busy === 'local' ? 'Préparation…' : 'Télécharger mes saisies locales'}
        </button>
      </section>
      <details className="more-details">
        <summary>Ce que contiennent ces fichiers</summary>
        <p>
          <b>Votre compte :</b> profil, séances, bilans, tendances, réglages de partage,
          interactions sociales et, si vous participez à l’étude, vos informations de suivi. Ni les
          secrets techniques Push, ni les saisies encore uniquement sur cet appareil.
        </p>
        <p>
          <b>Cet appareil :</b> vos brouillons et opérations en attente, conservés uniquement sur ce
          navigateur. Ce fichier n’est ni envoyé au serveur ni partagé automatiquement.
        </p>
        <p>
          <b>Confidentialité :</b> ces fichiers peuvent contenir vos objectifs, commentaires et
          informations personnelles. Conservez-les dans un emplacement privé.
        </p>
      </details>
      <DeleteAccountSection />
    </section>
  );
}
