import { useCallback } from 'react';
import { getAdminH2Mechanisms, getAdminH2Metrics } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';

type Row = {
  participant_code: string;
  accepted_friendships_count: number;
  close_friend_flags_count: number;
  encouragements_sent_count: number;
  encouragements_received_count: number;
  support_requests_sent_count: number;
  support_requests_received_count: number;
  support_requests_responded_count: number;
};

import { parseH2 } from './admin-research-view';

const EFFECT_LABEL: Record<string, string> = {
  favorable: 'Favorable',
  neutral: 'Neutre',
  unfavorable: 'Défavorable',
  unused: 'Non utilisé',
};

function H2Mechanisms() {
  const load = useCallback(async () => {
    const result = await getAdminH2Mechanisms(supabase);
    if (result.error) throw result.error;
    return parseH2(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'h2-mechanisms');
  return (
    <section aria-labelledby="h2-mech-title">
      <h2 id="h2-mech-title">Par mécanisme social</h2>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger les mécanismes.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data ? (
        <>
          <p>
            {data.cohort_size} participants, {data.final_questionnaires} bilans finaux. Les effets
            déclarés (D4) viennent du questionnaire ; exposés et effectifs viennent des traces.
          </p>
          <table>
            <thead>
              <tr>
                <th>Mécanisme</th>
                <th>Exposés</th>
                <th>Effectifs</th>
                <th>Motivation (D4a)</th>
                <th>Maintien (D4b)</th>
                <th>Pression signalée</th>
              </tr>
            </thead>
            <tbody>
              {data.mechanisms.map((m) => (
                <tr key={m.key}>
                  <td>{m.label}</td>
                  <td>{m.trace_available ? m.exposed : 'Traces à venir'}</td>
                  <td>{m.trace_available ? m.effective : 'Traces à venir'}</td>
                  <td>
                    {Object.entries(m.motivation ?? {})
                      .map(([k, v]) => `${EFFECT_LABEL[k] ?? k} ${v}`)
                      .join(' · ')}
                  </td>
                  <td>
                    {Object.entries(m.maintenance ?? {})
                      .map(([k, v]) => `${EFFECT_LABEL[k] ?? k} ${v}`)
                      .join(' · ')}
                  </td>
                  <td>{m.pressure_reported}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Coups de mou : {data.support_24h_link.requests} demande(s), dont{' '}
            {data.support_24h_link.no_session_in_window} sans séance prévue dans les 24 h. État
            final des autres :{' '}
            {Object.entries(data.support_24h_link.by_final_state)
              .map(([k, v]) => `${k} ${v}`)
              .join(' · ') || 'aucun'}
            .
          </p>
        </>
      ) : null}
    </section>
  );
}

export function H2Page() {
  const load = useCallback(async (): Promise<Row[]> => {
    const result = await getAdminH2Metrics(supabase);
    if (result.error) throw result.error;
    return requireAdminRows<Row>(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load);

  return (
    <section>
      <h1>H2 — soutien social</h1>
      <p>
        Ces volumes décrivent l’usage ; ils ne constituent ni un score social ni une mesure de
        réussite.
      </p>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de lire les données de soutien social.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data?.length === 0 ? <p>Aucune donnée pour cette analyse.</p> : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Amis</th>
              <th>Amis proches</th>
              <th>Encouragements envoyés</th>
              <th>Reçus</th>
              <th>Demandes envoyées</th>
              <th>Reçues</th>
              <th>Répondues</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.participant_code}>
                <td>{row.participant_code}</td>
                <td>{row.accepted_friendships_count}</td>
                <td>{row.close_friend_flags_count}</td>
                <td>{row.encouragements_sent_count}</td>
                <td>{row.encouragements_received_count}</td>
                <td>{row.support_requests_sent_count}</td>
                <td>{row.support_requests_received_count}</td>
                <td>{row.support_requests_responded_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <H2Mechanisms />
    </section>
  );
}
