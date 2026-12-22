import { useCallback } from 'react';
import { Link } from 'react-router';
import {
  getAdminContractAdherence,
  getAdminParticipantFollowup,
  getAdminStudyFunnel,
  type AdminContractAdherence,
  type AdminParticipantFollowup,
  type AdminStudyFunnel,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { StackedBar } from '../ui/Bars';
import { CompanySection } from './CompanySection';
import { parseFunnel } from './admin-research-view';
import { biggestGap, funnelRows, parseFollowup, type FunnelRow } from './admin-followup-view';

function pct(value: number | null) {
  return value === null ? '—' : `${Math.round(value * 100)} %`;
}

function AdherenceSection() {
  const load = useCallback(async (): Promise<AdminContractAdherence> => {
    const result = await getAdminContractAdherence(supabase);
    if (result.error) throw result.error;
    const value = result.data as AdminContractAdherence | null;
    if (!value || !Array.isArray(value.weeks)) throw new Error('admin_adherence_payload_invalid');
    return value;
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'adherence');
  // Échelle commune à toutes les barres : 100 %, ou plus si une semaine dépasse son contrat.
  const scale = Math.max(
    1,
    ...(data?.weeks ?? []).flatMap((w) => [w.a_initial ?? 0, w.a_actif ?? 0]),
  );
  return (
    <section aria-labelledby="adherence-title">
      <h2 id="adherence-title">Régularité par semaine</h2>
      <p>
        Séances faites par rapport au contrat du lundi (A_initial), puis au contrat révisé hors
        repos choisi (A_actif). Semaines terminées uniquement.
      </p>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement de la régularité…"
        failed="Impossible de charger la régularité."
      />
      {phase === 'ready' && data?.weeks.length === 0 ? (
        <p>Aucune semaine terminée avec un contrat pour l’instant.</p>
      ) : null}
      {phase === 'ready' && data && data.weeks.length > 0 ? (
        <TableWrap label="Régularité par semaine de suivi">
          <table className="stack-phone">
            <thead>
              <tr>
                <th scope="col">Semaine</th>
                <th scope="col">Contrat du lundi (A_initial)</th>
                <th scope="col">Contrat révisé (A_actif)</th>
                <th scope="col" className="num">
                  Séances faites
                </th>
                <th scope="col" className="num">
                  Participants
                </th>
              </tr>
            </thead>
            <tbody>
              {data.weeks.map((w) => (
                <tr key={w.week_index}>
                  <th scope="row">Semaine {w.week_index}</th>
                  <td data-label="A_initial">
                    <span className="rate">
                      <strong>{pct(w.a_initial)}</strong>
                      <span className="bar bar-sm" aria-hidden="true">
                        <span
                          className="bar-seg tone-now"
                          style={{ width: `${((w.a_initial ?? 0) / scale) * 100}%` }}
                        />
                      </span>
                      <span className="fine">sur {w.initial_contract}</span>
                    </span>
                  </td>
                  <td data-label="A_actif">
                    <span className="rate">
                      <strong>{pct(w.a_actif)}</strong>
                      <span className="bar bar-sm" aria-hidden="true">
                        <span
                          className="bar-seg tone-now"
                          style={{ width: `${((w.a_actif ?? 0) / scale) * 100}%` }}
                        />
                      </span>
                      <span className="fine">sur {w.active_contract}</span>
                    </span>
                  </td>
                  <td className="num" data-label="Séances faites">
                    {w.done}
                  </td>
                  <td className="num" data-label="Participants">
                    {w.participants}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : null}
    </section>
  );
}

function stepSummary(row: FunnelRow): string {
  const isWeek = row.key.startsWith('s');
  return [
    row.missing > 0
      ? `${row.missing} ${isWeek ? 'sans séance' : 'manqué'}${!isWeek && row.missing > 1 ? 's' : ''}`
      : null,
    row.open > 0 ? `${row.open} en attente` : null,
    row.notYet > 0 ? `${row.notYet} pas encore là` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function FunnelPage() {
  const load = useCallback(async (): Promise<{
    funnel: AdminStudyFunnel;
    followup: AdminParticipantFollowup;
  }> => {
    const [funnel, followup] = await Promise.all([
      getAdminStudyFunnel(supabase),
      getAdminParticipantFollowup(supabase),
    ]);
    if (funnel.error) throw funnel.error;
    if (followup.error) throw followup.error;
    return { funnel: parseFunnel(funnel.data), followup: parseFollowup(followup.data) };
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'funnel');
  const rows = data ? (funnelRows(data.funnel, data.followup) ?? []) : [];
  const gap = biggestGap(rows);

  return (
    <Page
      id="funnel-title"
      title="Entonnoir de l’étude"
      lead="À quelle étape perd-on des participants, et où faut-il simplifier ou rappeler ?"
    >
      <section aria-labelledby="funnel-steps-title">
        <h2 id="funnel-steps-title">Étapes du suivi</h2>
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement de l’entonnoir…"
          failed="Impossible de charger l’entonnoir."
          lines={6}
        />
        {phase === 'ready' && data?.funnel.enrolled === 0 ? (
          <p>Aucun participant inscrit pour l’instant.</p>
        ) : null}
        {phase === 'ready' && data && data.funnel.enrolled > 0 ? (
          <>
            <p className="key-sentence">
              {gap ? (
                <>
                  Étape la plus fragile : <strong>{gap.label}</strong>. {gap.missing}{' '}
                  {gap.missing > 1 ? 'personnes manquent' : 'personne manque'} parmi celles qui
                  l’ont atteinte. <Link to="/participants">Voir qui suivre</Link>
                </>
              ) : (
                'Personne n’a manqué d’étape pour l’instant.'
              )}
            </p>
            <ul className="legend">
              <li>
                <span className="dot tone-now" aria-hidden="true" /> Étape franchie
              </li>
              <li>
                <span className="dot tone-cancelled" aria-hidden="true" /> Manquée ou sans séance
              </li>
              <li>
                <span className="dot tone-adapted" aria-hidden="true" /> Questionnaire en attente
              </li>
              <li>
                <span className="dot is-empty" aria-hidden="true" /> Pas encore arrivé à l’étape
              </li>
            </ul>
            <ol className="funnel" aria-label="Étapes de l’entonnoir">
              {rows.map((row) => (
                <li key={row.key} className="funnel-step">
                  <span className="funnel-label">{row.label}</span>
                  <strong className="funnel-count">{row.count}</strong>
                  <StackedBar
                    total={data.funnel.enrolled}
                    segments={[
                      { key: 'count', label: 'Franchie', value: row.count, tone: 'now' },
                      { key: 'missing', label: 'Manquée', value: row.missing, tone: 'cancelled' },
                      { key: 'open', label: 'En attente', value: row.open, tone: 'adapted' },
                    ]}
                  />
                  <span className="fine">{stepSummary(row) || 'Tout le monde'}</span>
                </li>
              ))}
            </ol>
            <p className="fine">
              {data.funnel.enrolled} personnes suivies, données de recherche autorisées et hors
              retrait. {data.funnel.withdrawn}{' '}
              {data.funnel.withdrawn > 1 ? 'personnes se sont retirées' : 'personne s’est retirée'},{' '}
              {data.funnel.volet_e_responses}{' '}
              {data.funnel.volet_e_responses > 1 ? 'réponses' : 'réponse'} au questionnaire de pause
              (Volet E).
            </p>
          </>
        ) : null}
      </section>
      <AdherenceSection />
      <CompanySection />
    </Page>
  );
}
