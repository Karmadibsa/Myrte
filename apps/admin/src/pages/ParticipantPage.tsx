import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { getAdminParticipantSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { requireMatchingParticipantSummary } from './admin-participant-lookup';
import { useAdminRead } from '../auth/useAdminRead';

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
  const load = useCallback(async (): Promise<Summary | null> => {
    if (!participantCode) throw new Error('admin_participant_code_required');
    const result = await getAdminParticipantSummary(supabase, participantCode);
    if (result.error) throw result.error;
    // Zero/one row and exact identifier. Never display A's details on B.
    return requireMatchingParticipantSummary<Summary>(participantCode, result.data);
  }, [participantCode]);
  const { phase, data, error, retry } = useAdminRead(load, `participant:${participantCode ?? ''}`);

  if (phase === 'loading') return <p role="status">Chargement du participant…</p>;

  return (
    <section>
      <h1>Participant {participantCode}</h1>
      <p>
        <Link to="/participants">Retour aux participants</Link>
      </p>
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de consulter ce participant.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && !data ? <p>Participant introuvable.</p> : null}
      {phase === 'ready' && data ? (
        <>
          <section aria-labelledby="participant-study-title">
            <h2 id="participant-study-title">Suivi de l’étude</h2>
            <dl>
              <dt>Version étude</dt>
              <dd>{data.study_version}</dd>
              <dt>Version application à l’entrée</dt>
              <dd>{data.app_version_at_entry}</dd>
              <dt>Entrée</dt>
              <dd>{new Date(data.enrolled_at).toLocaleDateString('fr-FR')}</dd>
              <dt>Consentement vérifié</dt>
              <dd>{data.consent_verified_at ? 'Oui' : 'Non'}</dd>
              <dt>Semaines depuis l’entrée</dt>
              <dd>{data.weeks_since_enrollment}</dd>
              <dt>Statut étude</dt>
              <dd>
                {data.withdrawn_at ? 'Retiré' : data.study_completed_at ? 'Terminé' : 'En cours'}
              </dd>
            </dl>
          </section>

          <section aria-labelledby="participant-usage-title">
            <h2 id="participant-usage-title">Données d’usage</h2>
            {!data.behavioral_data_visible ? (
              <p>
                Les données d’usage de ce participant ne sont pas accessibles dans le périmètre
                recherche actuel.
              </p>
            ) : (
              <dl>
                <dt>Onboarding terminé</dt>
                <dd>{data.onboarding_completed_at ? 'Oui' : 'Non'}</dd>
                <dt>Dernière activité structurée</dt>
                <dd>
                  {data.last_structured_activity_at
                    ? new Date(data.last_structured_activity_at).toLocaleString('fr-FR')
                    : 'Aucune'}
                </dd>
                <dt>Bilan de la semaine courante</dt>
                <dd>{data.current_week_review_completed ? 'Terminé' : 'Non terminé'}</dd>
              </dl>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
