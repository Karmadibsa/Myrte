import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getAdminParticipantSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';
import { currentParticipantLookup, type AdminParticipantLookup } from './admin-participant-lookup';
import { requireAdminSummary } from '../auth/admin-read-payload';

type Summary = {
  participant_code: string;
  study_version: string;
  enrolled_at: string;
  consent_verified_at: string | null;
  withdrawn_at: string | null;
  study_completed_at: string | null;
  onboarding_completed_at: string | null;
  last_structured_activity_at: string | null;
  weeks_since_enrollment: number;
  current_week_review_completed: boolean | null;
  app_version_at_entry: string;
  behavioral_data_visible: boolean;
};

export function ParticipantPage() {
  const { participantCode } = useParams();
  const [lookup, setLookup] = useState<AdminParticipantLookup<Summary>>({
    participantCode: null,
    phase: 'loading',
    value: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!participantCode) return () => { cancelled = true; };

    // Never leave another participant's identity or behavioral summary in
    // local component state while the new RPC is in flight.
    setLookup({ participantCode, phase: 'loading', value: null, error: null });
    void (async () => {
      try {
        const result = await getAdminParticipantSummary(supabase, participantCode);
        if (cancelled) return;
        if (result.error) {
          setLookup({
            participantCode, phase: 'error', value: null,
            error: publicErrorMessage(result.error, 'administration'),
          });
          return;
        }
        const summary = requireAdminSummary<Summary>(result.data);
        // A backend projection bug must never show another participant's
        // details under the requested code, even if the RPC succeeded.
        if (summary && summary.participant_code !== participantCode) {
          throw new Error('admin_participant_receipt_mismatch');
        }
        setLookup({
          participantCode, phase: 'ready', value: summary, error: null,
        });
      } catch (cause) {
        if (!cancelled) setLookup({
          participantCode, phase: 'error', value: null,
          error: publicErrorMessage(cause, 'administration'),
        });
      }
    })();

    // The prior request may finish after a route change, or after the route
    // gate unmounts this screen on an Auth/role transition.
    return () => { cancelled = true; };
  }, [participantCode]);

  const current = currentParticipantLookup(participantCode, lookup);
  if (current.phase === 'loading') return <p role="status">Chargement du participant…</p>;

  return <section>
    <h1>Participant {participantCode}</h1>
    <p><Link to="/participants">Retour aux participants</Link></p>
    {current.error ? <p role="alert">{current.error}</p> : null}
    {current.phase === 'error' ? null
      : !current.value ? <p>Participant introuvable.</p> : <>
      <section aria-labelledby="participant-study-title">
        <h2 id="participant-study-title">Suivi de l’étude</h2>
        <dl>
          <dt>Version étude</dt><dd>{current.value.study_version}</dd>
          <dt>Version application à l’entrée</dt><dd>{current.value.app_version_at_entry}</dd>
          <dt>Entrée</dt><dd>{new Date(current.value.enrolled_at).toLocaleDateString('fr-FR')}</dd>
          <dt>Consentement vérifié</dt><dd>{current.value.consent_verified_at ? 'Oui' : 'Non'}</dd>
          <dt>Semaines depuis l’entrée</dt><dd>{current.value.weeks_since_enrollment}</dd>
          <dt>Statut étude</dt><dd>{current.value.withdrawn_at ? 'Retiré' : current.value.study_completed_at ? 'Terminé' : 'En cours'}</dd>
        </dl>
      </section>

      <section aria-labelledby="participant-usage-title">
        <h2 id="participant-usage-title">Données d’usage</h2>
        {!current.value.behavioral_data_visible ? (
          <p>Les données d’usage de ce participant ne sont pas accessibles dans le périmètre recherche actuel.</p>
        ) : (
          <dl>
            <dt>Onboarding terminé</dt><dd>{current.value.onboarding_completed_at ? 'Oui' : 'Non'}</dd>
            <dt>Dernière activité structurée</dt><dd>{current.value.last_structured_activity_at ? new Date(current.value.last_structured_activity_at).toLocaleString('fr-FR') : 'Aucune'}</dd>
            <dt>Bilan de la semaine courante</dt><dd>{current.value.current_week_review_completed ? 'Terminé' : 'Non terminé'}</dd>
          </dl>
        )}
      </section>
    </>}
  </section>;
}
