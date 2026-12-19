import { useCallback } from 'react';
import {
  getAdminContractAdherence,
  getAdminStudyFunnel,
  type AdminContractAdherence,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { funnelRetention, parseFunnel } from './admin-research-view';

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
  return (
    <section aria-labelledby="adherence-title">
      <h2 id="adherence-title">Régularité par semaine (A_initial et A_actif)</h2>
      <p>
        A_initial se mesure sur le contrat figé du lundi, A_actif sur le contrat révisé hors repos
        choisi. Semaines terminées uniquement. La ventilation solo / à deux / en groupe viendra avec
        le mode social des séances.
      </p>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger la régularité.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data ? (
        data.weeks.length === 0 ? (
          <p>Aucune semaine terminée avec un contrat pour l’instant.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Semaine</th>
                <th>Participants</th>
                <th>Séances faites</th>
                <th>Contrat initial</th>
                <th>Contrat actif</th>
                <th>A_initial</th>
                <th>A_actif</th>
              </tr>
            </thead>
            <tbody>
              {data.weeks.map((w) => (
                <tr key={w.week_index}>
                  <td>S{w.week_index}</td>
                  <td>{w.participants}</td>
                  <td>{w.done}</td>
                  <td>{w.initial_contract}</td>
                  <td>{w.active_contract}</td>
                  <td>{pct(w.a_initial)}</td>
                  <td>{pct(w.a_actif)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : null}
    </section>
  );
}

export function FunnelPage() {
  const load = useCallback(async () => {
    const result = await getAdminStudyFunnel(supabase);
    if (result.error) throw result.error;
    return parseFunnel(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'funnel');

  return (
    <section aria-labelledby="funnel-title">
      <h1 id="funnel-title">Entonnoir de l’étude</h1>
      <p>
        <strong>Décision liée :</strong> repérer l’étape où l’on perd le plus de monde pour décider
        où relancer (rappel, e-mail, simplification du questionnaire). Avec moins de 30 inscrits,
        lire les effectifs, pas les pourcentages.
      </p>
      <p>
        Participants avec données de recherche autorisées, hors retrait. Une personne compte dans
        une étape dès qu’elle l’a franchie ; le compte du créateur est exclu.
      </p>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger l’entonnoir.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data ? (
        data.enrolled === 0 ? (
          <p>Aucun participant inscrit pour l’instant.</p>
        ) : (
          <>
            <p>
              <strong>{data.enrolled}</strong> inscrits · <strong>{data.withdrawn}</strong> retraits
              · <strong>{data.volet_e_responses}</strong> réponses au Volet E
            </p>
            <ol className="funnel" aria-label="Étapes de l’entonnoir">
              {data.steps.map((step, index) => {
                const width =
                  data.enrolled > 0 ? Math.min(100, (step.count / data.enrolled) * 100) : 0;
                const kept = funnelRetention(data.steps, index);
                return (
                  <li key={step.key} className="funnel-step">
                    <span className="funnel-label">{step.label}</span>
                    <span
                      className="funnel-bar"
                      role="img"
                      aria-label={`${step.count} sur ${data.enrolled} inscrits`}
                    >
                      <span style={{ width: `${width}%` }} />
                    </span>
                    <span className="funnel-count">
                      {step.count}
                      {` sur ${data.enrolled}`}
                      {kept !== null ? ` · ${kept} % de l’étape précédente` : ''}
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )
      ) : null}
      <AdherenceSection />
    </section>
  );
}
