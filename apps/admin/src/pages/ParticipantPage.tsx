import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getAdminParticipantSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';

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
  current_week_review_completed: boolean;
  app_version_at_entry: string;
};

export function ParticipantPage() {
  const { participantCode } = useParams();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!participantCode) return;
    void getAdminParticipantSummary(supabase, participantCode).then((result) => {
      if (result.error) setError(result.error.message);
      else setSummary((((result.data ?? [])[0] ?? null) as Summary | null));
      setLoading(false);
    });
  }, [participantCode]);
  if (loading) return <p role="status">Chargement du participant…</p>;
  return <section><h1>Participant {participantCode}</h1><p><Link to="/participants">Retour aux participants</Link></p>
    {error ? <p role="alert">{error}</p> : null}
    {!summary ? <p>Participant introuvable.</p> : <dl>
      <dt>Version étude</dt><dd>{summary.study_version}</dd>
      <dt>Version application à l’entrée</dt><dd>{summary.app_version_at_entry}</dd>
      <dt>Semaines depuis l’entrée</dt><dd>{summary.weeks_since_enrollment}</dd>
      <dt>Onboarding terminé</dt><dd>{summary.onboarding_completed_at ? 'Oui' : 'Non'}</dd>
      <dt>Dernière activité structurée</dt><dd>{summary.last_structured_activity_at ? new Date(summary.last_structured_activity_at).toLocaleString('fr-FR') : 'Aucune'}</dd>
      <dt>Bilan de la semaine courante</dt><dd>{summary.current_week_review_completed ? 'Terminé' : 'Non terminé'}</dd>
      <dt>Statut étude</dt><dd>{summary.withdrawn_at ? 'Retiré' : summary.study_completed_at ? 'Terminé' : 'En cours'}</dd>
    </dl>}
  </section>;
}
