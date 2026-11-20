import { useCallback } from 'react';
import { Link } from 'react-router';
import { getAdminParticipantList } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';

type Participant = {
  participant_code: string;
  study_version: string;
  enrolled_at: string;
  consent_verified_at: string | null;
  withdrawn_at: string | null;
  study_completed_at: string | null;
  research_data_allowed: boolean;
};

export function ParticipantsPage() {
  const load = useCallback(async (): Promise<Participant[]> => {
    const result = await getAdminParticipantList(supabase);
    if (result.error) throw result.error;
    return requireAdminRows<Participant>(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load);

  return (
    <section>
      <h1>Participants</h1>
      <p>Cette vue utilise uniquement le code participant, jamais l’adresse e-mail.</p>
      {phase === 'loading' ? <p role="status">Chargement des participants…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger les participants.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data?.length === 0 ? <p>Aucun participant.</p> : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Version étude</th>
              <th>Entrée</th>
              <th>Consentement vérifié</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {data.map((participant) => (
              <tr key={participant.participant_code}>
                <td>
                  <Link to={`/participants/${encodeURIComponent(participant.participant_code)}`}>
                    {participant.participant_code}
                  </Link>
                </td>
                <td>{participant.study_version}</td>
                <td>{new Date(participant.enrolled_at).toLocaleDateString('fr-FR')}</td>
                <td>{participant.consent_verified_at ? 'Oui' : 'Non'}</td>
                <td>
                  {participant.withdrawn_at
                    ? 'Retiré'
                    : participant.study_completed_at
                      ? 'Terminé'
                      : participant.research_data_allowed
                        ? 'En cours'
                        : 'Données recherche désactivées'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
