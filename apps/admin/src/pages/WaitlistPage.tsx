import { useCallback, useState } from 'react';
import {
  getAdminWaitlistOverview,
  notifyAdminWaitlistOpen,
  type AdminWaitlistOverview,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';

const SOURCE_LABEL: Record<string, string> = {
  signup_closed: 'Écran d’inscription fermé',
  landing: 'Vitrine',
};

export function WaitlistPage() {
  const load = useCallback(async (): Promise<AdminWaitlistOverview> => {
    const result = await getAdminWaitlistOverview(supabase, 100);
    if (result.error) throw result.error;
    const value = result.data as AdminWaitlistOverview | null;
    if (!value || !Array.isArray(value.entries) || typeof value.total !== 'number') {
      throw new Error('admin_waitlist_payload_invalid');
    }
    return value;
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'waitlist');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function notify() {
    setBusy(true);
    setNotice(null);
    const result = await notifyAdminWaitlistOpen(supabase);
    setBusy(false);
    setConfirming(false);
    if (result.error) {
      setNotice(
        result.error.message === 'signup_closed'
          ? 'La création de compte est fermée : rouvre-la dans Modération avant de prévenir.'
          : 'Impossible de mettre les messages en file. Réessaie.',
      );
      return;
    }
    setNotice(`${String(result.data)} message(s) mis en file d’envoi.`);
    retry();
  }

  return (
    <section aria-labelledby="waitlist-title">
      <h1 id="waitlist-title">Liste d’attente</h1>
      <p>
        <strong>Décision liée :</strong> combien de personnes prévenir à l’ouverture, et combien
        veulent participer à l’étude. Les adresses sont masquées ; chaque personne a donné un
        consentement explicite et peut se désinscrire.
      </p>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger la liste d’attente.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data ? (
        data.total === 0 ? (
          <p>Personne sur la liste d’attente pour l’instant.</p>
        ) : (
          <>
            <ul>
              <li>Inscrits : {data.total}</li>
              <li>Intéressés par l’étude : {data.study_interested}</li>
              <li>Pas encore prévenus : {data.not_notified}</li>
              {Object.entries(data.by_source).map(([source, n]) => (
                <li key={source}>
                  {SOURCE_LABEL[source] ?? source} : {n}
                </li>
              ))}
            </ul>
            {data.not_notified > 0 ? (
              confirming ? (
                <p>
                  Envoyer le message d’ouverture à {data.not_notified} personne(s) ?{' '}
                  <button type="button" disabled={busy} onClick={() => void notify()}>
                    Confirmer l’envoi
                  </button>{' '}
                  <button type="button" onClick={() => setConfirming(false)}>
                    Annuler
                  </button>
                </p>
              ) : (
                <p>
                  <button type="button" onClick={() => setConfirming(true)}>
                    Prévenir l’ouverture
                  </button>{' '}
                  Possible seulement quand la création de compte est ouverte.
                </p>
              )
            ) : null}
            {notice ? <p role="status">{notice}</p> : null}
            <table>
              <thead>
                <tr>
                  <th>Adresse</th>
                  <th>Origine</th>
                  <th>Depuis</th>
                  <th>Prévenu</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((e) => (
                  <tr key={e.id}>
                    <td>{e.email}</td>
                    <td>{SOURCE_LABEL[e.source] ?? e.source}</td>
                    <td>{new Date(e.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>{e.notified ? 'Oui' : 'Non'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )
      ) : null}
    </section>
  );
}
