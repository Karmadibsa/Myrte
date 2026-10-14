import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getAdminParticipantList } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';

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
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void (async () => {
      try {
        const result = await getAdminParticipantList(supabase);
        if (result.error) setError(publicErrorMessage(result.error, 'administration'));
        else setParticipants((result.data ?? []) as Participant[]);
      } catch (cause) {
        setError(publicErrorMessage(cause, 'administration'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  if (loading) return <p role="status">Chargement des participants…</p>;
  return <section><h1>Participants</h1>{error ? <p role="alert">{error}</p> : null}
    <p>Cette vue utilise uniquement le code participant, jamais l’adresse e-mail.</p>
    {participants.length === 0 ? <p>Aucun participant.</p> : <table><thead><tr><th>Code</th><th>Version étude</th><th>Entrée</th><th>Consentement vérifié</th><th>Statut</th></tr></thead><tbody>{participants.map((participant) => <tr key={participant.participant_code}>
      <td><Link to={`/participants/${participant.participant_code}`}>{participant.participant_code}</Link></td>
      <td>{participant.study_version}</td>
      <td>{new Date(participant.enrolled_at).toLocaleDateString('fr-FR')}</td>
      <td>{participant.consent_verified_at ? 'Oui' : 'Non'}</td>
      <td>{participant.withdrawn_at ? 'Retiré' : participant.study_completed_at ? 'Terminé' : participant.research_data_allowed ? 'En cours' : 'Données recherche désactivées'}</td>
    </tr>)}</tbody></table>}
  </section>;
}
