import { useCallback, useState } from 'react';
import {
  cancelAdminFriendRequest,
  getAdminAccountSignupOpen,
  getAdminPendingSocial,
  getAdminPlatformActivity,
  revokeAdminInvitation,
  setAdminAccountSignupOpen,
  setAdminEnrollmentOpen,
  type AdminPendingSocial,
  type AdminPlatformActivity,
} from '@myrte/database';
import { publicErrorMessage } from '@myrte/domain';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { Badge } from '../ui/StatusBits';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { announceMutation, useMutationListener } from '../lib/mutation-bus';
import { useUndo } from '@myrte/ui';
import { ContentModeration } from './ContentModeration';

type Loaded = {
  activity: AdminPlatformActivity;
  pending: AdminPendingSocial;
  signupOpen: boolean;
};

function isLoaded(value: unknown): value is Loaded {
  const v = value as Loaded | null;
  return (
    !!v &&
    typeof v.activity?.enrollment_open === 'boolean' &&
    Array.isArray(v.pending?.friend_requests)
  );
}

export function ModerationPage() {
  const load = useCallback(async (): Promise<Loaded> => {
    const [activity, pending, signup] = await Promise.all([
      getAdminPlatformActivity(supabase),
      getAdminPendingSocial(supabase, 50),
      getAdminAccountSignupOpen(supabase),
    ]);
    if (activity.error) throw activity.error;
    if (pending.error) throw pending.error;
    if (signup.error) throw signup.error;
    const value = { activity: activity.data, pending: pending.data, signupOpen: signup.data };
    if (!isLoaded(value)) throw new Error('admin_moderation_payload_invalid');
    return value;
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'moderation');
  const undo = useUndo();
  // Lignes retirées tout de suite ; l'action n'est envoyée qu'après le délai d'annulation.
  const [removing, setRemoving] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  useMutationListener('moderation', (r) => {
    if (r.ok) retry();
    else setActionError(publicErrorMessage(r.error, 'social'));
  });

  function removeWithUndo(
    id: string,
    message: string,
    action: () => PromiseLike<{ error: unknown }>,
  ) {
    setActionError(null);
    setRemoving((cur) => new Set(cur).add(id));
    const restore = () =>
      setRemoving((cur) => {
        const next = new Set(cur);
        next.delete(id);
        return next;
      });
    undo({
      message,
      onUndo: restore,
      commit: async () => {
        try {
          const result = await action();
          if (result.error) throw result.error;
          announceMutation('moderation', { ok: true });
        } catch (e) {
          announceMutation('moderation', { ok: false, error: e });
        } finally {
          restore();
        }
      },
    });
  }

  async function run(action: () => PromiseLike<{ error: unknown }>) {
    setBusy(true);
    setActionError(null);
    try {
      const result = await action();
      if (result.error) throw result.error;
      retry();
    } catch (e) {
      setActionError(publicErrorMessage(e, 'social'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      id="moderation-title"
      title="Modération et inscriptions"
      lead="Ouvrir ou fermer les entrées, et intervenir sur un problème précis. Pseudonymes uniquement, chaque action est journalisée."
    >
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement de la modération…"
        failed="Impossible de charger la modération."
        lines={3}
      />
      {actionError ? <p role="alert">{actionError}</p> : null}
      {phase === 'ready' && data ? (
        <>
          <div className="split">
            <section aria-labelledby="enroll-title">
              <div className="section-head">
                <h2 id="enroll-title">Inscriptions à l’étude</h2>
                <Badge tone={data.activity.enrollment_open ? 'done' : 'rest'}>
                  {data.activity.enrollment_open ? 'Ouvertes' : 'Fermées'}
                </Badge>
              </div>
              <p>
                {data.activity.participants} participants sur {data.activity.max_participants}{' '}
                places. Fermer ne change rien pour les comptes existants ni les invitations déjà
                acceptées.
              </p>
              <button
                className="btn line"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(() => setAdminEnrollmentOpen(supabase, !data.activity.enrollment_open))
                }
              >
                {data.activity.enrollment_open
                  ? 'Fermer les inscriptions'
                  : 'Ouvrir les inscriptions'}
              </button>
            </section>

            <section aria-labelledby="signup-title">
              <div className="section-head">
                <h2 id="signup-title">Création de compte</h2>
                <Badge tone={data.signupOpen ? 'done' : 'rest'}>
                  {data.signupOpen ? 'Ouverte' : 'Fermée'}
                </Badge>
              </div>
              <p>
                Fermée, plus aucun compte ne se crée, même par lien d’invitation. Les comptes
                existants ne changent pas.
              </p>
              <details>
                <summary>Réglage Supabase nécessaire</summary>
                <p>
                  Le crochet « Before User Created » doit être activé une fois dans le tableau de
                  bord Supabase, sinon ce bouton reste sans effet.
                </p>
              </details>
              <button
                className="btn line"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(() => setAdminAccountSignupOpen(supabase, !data.signupOpen))
                }
              >
                {data.signupOpen ? 'Fermer la création de compte' : 'Rouvrir la création de compte'}
              </button>
            </section>
          </div>

          <section aria-labelledby="activity-title">
            <h2 id="activity-title">Activité sociale</h2>
            <dl className="facts">
              <div>
                <dt>Demandes d’ami en attente</dt>
                <dd>{data.activity.friend_requests_pending}</dd>
              </div>
              <div>
                <dt>Demandes d’ami sur 24 h</dt>
                <dd>{data.activity.friend_requests_24h}</dd>
              </div>
              <div>
                <dt>Invitations actives</dt>
                <dd>{data.activity.invites_active}</dd>
              </div>
              <div>
                <dt>Encouragements sur 24 h</dt>
                <dd>{data.activity.encouragements_24h}</dd>
              </div>
            </dl>
            {data.activity.to_review.length === 0 ? (
              <p>Aucune activité inhabituelle sur 24 h.</p>
            ) : (
              <>
                <p>
                  À examiner (au moins {data.activity.thresholds.requests_24h} demandes,{' '}
                  {data.activity.thresholds.encouragements_24h} encouragements ou{' '}
                  {data.activity.thresholds.invites_24h} invitations en 24 h) :
                </p>
                <ul>
                  {data.activity.to_review.map((r) => (
                    <li key={r.actor}>
                      {r.actor} : {r.requests_24h} demandes, {r.encouragements_24h} encouragements,{' '}
                      {r.invites_24h} invitations
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <div className="split">
            <section aria-labelledby="requests-title">
              <h2 id="requests-title">Demandes d’ami en attente</h2>
              {data.pending.friend_requests.length === 0 ? (
                <p>Aucune demande en attente.</p>
              ) : (
                <TableWrap label="Tableau des demandes d’ami">
                  <table>
                    <thead>
                      <tr>
                        <th>De</th>
                        <th>Vers</th>
                        <th>Depuis</th>
                        <th>
                          <span className="sr-only">Action</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.pending.friend_requests
                        .filter((r) => !removing.has(r.id))
                        .map((r) => (
                          <tr key={r.id}>
                            <td>{r.from}</td>
                            <td>{r.to}</td>
                            <td>{new Date(r.created_at).toLocaleDateString('fr-FR')}</td>
                            <td>
                              <button
                                type="button"
                                className="btn line"
                                onClick={() =>
                                  removeWithUndo(r.id, 'Demande d’ami annulée', () =>
                                    cancelAdminFriendRequest(supabase, r.id),
                                  )
                                }
                              >
                                Annuler
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </section>

            <section aria-labelledby="invites-title">
              <h2 id="invites-title">Invitations actives</h2>
              {data.pending.invitations.length === 0 ? (
                <p>Aucune invitation active.</p>
              ) : (
                <TableWrap label="Tableau des invitations">
                  <table>
                    <thead>
                      <tr>
                        <th>Créée par</th>
                        <th>Utilisations</th>
                        <th>Expire</th>
                        <th>
                          <span className="sr-only">Action</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.pending.invitations
                        .filter((t) => !removing.has(t.id))
                        .map((t) => (
                          <tr key={t.id}>
                            <td>{t.creator}</td>
                            <td>
                              {t.used_count} / {t.max_uses}
                            </td>
                            <td>{new Date(t.expires_at).toLocaleDateString('fr-FR')}</td>
                            <td>
                              <button
                                type="button"
                                className="btn line"
                                onClick={() =>
                                  removeWithUndo(t.id, 'Invitation révoquée', () =>
                                    revokeAdminInvitation(supabase, t.id),
                                  )
                                }
                              >
                                Révoquer
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </section>
          </div>
        </>
      ) : null}
      <ContentModeration />
    </Page>
  );
}
