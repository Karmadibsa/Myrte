import { useCallback, useState } from 'react';
import {
  getAdminWaitlistOverview,
  notifyAdminWaitlistOpen,
  type AdminWaitlistOverview,
} from '@myrte/database';
import { Page, ReadState, TableWrap } from '../ui/Page';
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
          ? 'La création de compte est fermée : rouvrez-la dans Modération avant de prévenir.'
          : 'Impossible de mettre les messages en file. Réessayez.',
      );
      return;
    }
    setNotice(`${String(result.data)} message(s) mis en file d’envoi.`);
    retry();
  }

  return (
    <Page
      id="waitlist-title"
      title="Liste d’attente"
      lead="Combien de personnes prévenir à l’ouverture ? Adresses masquées, chaque personne a donné son accord et peut se désinscrire."
    >
      <section aria-label="Inscrits sur la liste d’attente">
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement de la liste d’attente…"
          failed="Impossible de charger la liste d’attente."
          lines={3}
        />
        {phase === 'ready' && data ? (
          data.total === 0 ? (
            <p>Personne sur la liste d’attente pour l’instant.</p>
          ) : (
            <>
              <dl className="facts">
                <div>
                  <dt>À prévenir</dt>
                  <dd>{data.not_notified}</dd>
                </div>
                <div>
                  <dt>Intéressés par l’étude</dt>
                  <dd>{data.study_interested}</dd>
                </div>
                <div>
                  <dt>Inscrits au total</dt>
                  <dd>{data.total}</dd>
                </div>
                {Object.entries(data.by_source).map(([source, n]) => (
                  <div key={source}>
                    <dt>{SOURCE_LABEL[source] ?? source}</dt>
                    <dd>{n}</dd>
                  </div>
                ))}
              </dl>
              {data.not_notified > 0 ? (
                confirming ? (
                  <div className="inline-row">
                    <p>
                      Envoyer l’e-mail d’ouverture à {data.not_notified}{' '}
                      {data.not_notified > 1 ? 'personnes' : 'personne'} ? L’envoi ne peut pas être
                      annulé.
                    </p>
                    <button
                      type="button"
                      className="btn now"
                      disabled={busy}
                      onClick={() => void notify()}
                    >
                      Confirmer l’envoi
                    </button>
                    <button type="button" className="btn line" onClick={() => setConfirming(false)}>
                      Ne pas envoyer
                    </button>
                  </div>
                ) : (
                  <div className="inline-row">
                    <button type="button" className="btn now" onClick={() => setConfirming(true)}>
                      Prévenir de l’ouverture
                    </button>
                    <p className="fine">
                      Possible seulement quand la création de compte est ouverte.
                    </p>
                  </div>
                )
              ) : null}
              {notice ? <p role="status">{notice}</p> : null}
              <TableWrap label="Personnes en attente">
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
              </TableWrap>
            </>
          )
        ) : null}
      </section>
    </Page>
  );
}
