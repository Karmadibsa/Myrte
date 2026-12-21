import { useCallback, useState, type FormEvent } from 'react';
import {
  cancelAdminCommunityChallenge,
  createAdminCommunityChallenge,
  getAdminCommunityChallenges,
  type AdminCommunityChallenge,
} from '@myrte/database';
import { publicErrorMessage } from '@myrte/domain';
import { Reveal, useUndo } from '@myrte/ui';
import { Page, ReadState } from '../ui/Page';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { announceMutation, useMutationListener } from '../lib/mutation-bus';
import { CHALLENGE_STATUS_LABEL, checkChallengeForm, gaugeWidth } from './admin-challenges-view';

const EMPTY_FORM = { title: '', startsOn: '', endsOn: '', target: '' };

function parseChallenges(value: unknown): AdminCommunityChallenge[] {
  const list = (value as { challenges?: unknown } | null)?.challenges;
  if (!Array.isArray(list)) throw new Error('admin_challenges_payload_invalid');
  return list as AdminCommunityChallenge[];
}

export function ChallengesPage() {
  const load = useCallback(async () => {
    const result = await getAdminCommunityChallenges(supabase);
    if (result.error) throw result.error;
    return parseChallenges(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'community-challenges');
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const undo = useUndo();
  const [cancelling, setCancelling] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  useMutationListener('challenges', (r) => {
    if (r.ok) retry();
    else setFormError(publicErrorMessage(r.error, 'social'));
  });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    const check = checkChallengeForm(form);
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError(null);
    setBusy(true);
    try {
      const result = await createAdminCommunityChallenge(supabase, check.value);
      if (result.error) throw result.error;
      setForm(EMPTY_FORM);
      setNotice(`Défi « ${check.value.title} » créé. Les membres peuvent le rejoindre.`);
      retry();
    } catch (e) {
      setFormError(publicErrorMessage(e, 'social'));
    } finally {
      setBusy(false);
    }
  }

  function cancel(c: AdminCommunityChallenge) {
    setNotice(null);
    setFormError(null);
    setCancelling((cur) => new Set(cur).add(c.id));
    const restore = () =>
      setCancelling((cur) => {
        const next = new Set(cur);
        next.delete(c.id);
        return next;
      });
    undo({
      message: `Défi « ${c.title} » annulé`,
      onUndo: restore,
      commit: async () => {
        try {
          const result = await cancelAdminCommunityChallenge(supabase, c.id);
          if (result.error) throw result.error;
          announceMutation('challenges', { ok: true });
        } catch (e) {
          announceMutation('challenges', { ok: false, error: e });
        } finally {
          restore();
        }
      },
    });
  }

  return (
    <Page
      id="challenges-title"
      title="Défis communautaires"
      lead="Lancer un défi collectif et voir s’il mobilise. Le suivi reste collectif : jamais de nom ni de classement."
    >
      <div className="split is-form">
        <section aria-labelledby="challenge-form-title">
          <h2 id="challenge-form-title">Créer un défi</h2>
          <form
            onSubmit={(e) => void onSubmit(e)}
            noValidate
            aria-labelledby="challenge-form-title"
          >
            <label>
              Titre
              <input
                value={form.title}
                maxLength={80}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                autoComplete="off"
              />
            </label>
            <label>
              Début
              <input
                type="date"
                value={form.startsOn}
                onChange={(e) => setForm({ ...form, startsOn: e.target.value })}
              />
            </label>
            <label>
              Fin (92 jours maximum)
              <input
                type="date"
                value={form.endsOn}
                onChange={(e) => setForm({ ...form, endsOn: e.target.value })}
              />
            </label>
            <label>
              Cible collective (séances)
              <input
                inputMode="numeric"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
              />
            </label>
            {formError ? <p role="alert">{formError}</p> : null}
            <button type="submit" className="btn now" disabled={busy}>
              Créer le défi
            </button>
          </form>
          {notice ? <p role="status">{notice}</p> : null}
        </section>
        <section aria-labelledby="challenge-list-title">
          <h2 id="challenge-list-title">Suivi</h2>
          <ReadState
            phase={phase}
            error={error}
            onRetry={retry}
            loading="Chargement des défis…"
            failed="Impossible de charger les défis."
            lines={3}
          />
          {phase === 'ready' && data ? (
            data.length === 0 ? (
              <p>Aucun défi communautaire pour l’instant.</p>
            ) : (
              <ul className="challenge-list">
                {data
                  .filter((c) => !cancelling.has(c.id))
                  .map((c, index) => (
                    <li key={c.id}>
                      <Reveal index={index} className="challenge-card">
                        <div className="challenge-head">
                          <h3>{c.title}</h3>
                          <span className={`challenge-status is-${c.status}`}>
                            {CHALLENGE_STATUS_LABEL[c.status]}
                          </span>
                        </div>
                        <p className="challenge-dates">
                          Du {new Date(c.starts_on).toLocaleDateString('fr-FR')} au{' '}
                          {new Date(c.ends_on).toLocaleDateString('fr-FR')} · {c.participants_count}{' '}
                          {c.participants_count > 1 ? 'participants' : 'participant'}
                        </p>
                        <div
                          className="challenge-gauge"
                          role="meter"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={gaugeWidth(c.collective_pct)}
                          aria-label={`Avancement collectif de ${c.title}`}
                        >
                          <span style={{ width: `${gaugeWidth(c.collective_pct)}%` }} />
                        </div>
                        <p className="challenge-dates">
                          {c.total_sessions} séances sur {c.target_sessions} visées (
                          {c.collective_pct} %)
                        </p>
                        {!c.cancelled && c.status !== 'ended' && !cancelling.has(c.id) ? (
                          <button type="button" className="btn line" onClick={() => cancel(c)}>
                            Annuler le défi
                          </button>
                        ) : null}
                      </Reveal>
                    </li>
                  ))}
              </ul>
            )
          ) : null}
        </section>
      </div>
    </Page>
  );
}
