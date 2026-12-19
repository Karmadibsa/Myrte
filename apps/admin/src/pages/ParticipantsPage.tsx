import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { getAdminParticipantList } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';
import { FilterPills } from './FilterPills';
import {
  PARTICIPANT_STATUS_LABEL,
  applyFilter,
  countBy,
  participantStatus,
  toggleInSet,
  type ParticipantStatus,
} from './admin-filter';

const STATUSES = ['in_progress', 'completed', 'withdrawn', 'research_off'] as const;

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
  const [statuses, setStatuses] = useState<ReadonlySet<ParticipantStatus>>(new Set());
  const shown = applyFilter(data ?? [], statuses, participantStatus);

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
        <>
          <FilterPills
            legend="Filtrer par statut"
            options={countBy(data, STATUSES, participantStatus).map((o) => ({
              ...o,
              label: PARTICIPANT_STATUS_LABEL[o.value],
            }))}
            selected={statuses}
            onToggle={(v) => setStatuses((cur) => toggleInSet(cur, v))}
            onClear={() => setStatuses(new Set())}
          />
          <p className="home-tile-note">
            {shown.length} sur {data.length} participants.
          </p>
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
              {shown.map((participant) => (
                <tr key={participant.participant_code}>
                  <td>
                    <Link to={`/participants/${encodeURIComponent(participant.participant_code)}`}>
                      {participant.participant_code}
                    </Link>
                  </td>
                  <td>{participant.study_version}</td>
                  <td>{new Date(participant.enrolled_at).toLocaleDateString('fr-FR')}</td>
                  <td>{participant.consent_verified_at ? 'Oui' : 'Non'}</td>
                  <td>{PARTICIPANT_STATUS_LABEL[participantStatus(participant)]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
    </section>
  );
}
