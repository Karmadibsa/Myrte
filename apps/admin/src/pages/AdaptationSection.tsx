import { useCallback } from 'react';
import { getAdminAdaptationMetrics, type AdminAdaptationMetrics } from '@myrte/database';
import { useAdminRead } from '../auth/useAdminRead';
import { supabase } from '../lib/supabase';
import { StackedBar } from '../ui/Bars';
import { ReadState, TableWrap } from '../ui/Page';
import { adaptationRows, adaptedVolume, parseAdaptation } from './admin-adaptation-view';

/** KPI 2 : adapter, déplacer ou prendre le Plan B sauve-t-il des séances ? */
export function AdaptationSection() {
  const load = useCallback(async (): Promise<AdminAdaptationMetrics> => {
    const result = await getAdminAdaptationMetrics(supabase);
    if (result.error) throw result.error;
    return parseAdaptation(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'adaptation');

  return (
    <section aria-labelledby="adaptation-title">
      <h2 id="adaptation-title">Adapter ou déplacer sauve-t-il des séances ?</h2>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement des adaptations…"
        failed="Impossible de charger les adaptations."
        lines={3}
      />
      {phase === 'ready' && data?.participants.length === 0 ? (
        <p>Aucune semaine terminée pour l’instant.</p>
      ) : null}
      {phase === 'ready' && data && data.participants.length > 0 ? (
        <>
          <ul className="label-list">
            {adaptationRows(data.total).map((row) => (
              <li key={row.key}>
                <span>{row.label}</span>
                <StackedBar
                  size="sm"
                  total={row.total}
                  label={row.label}
                  segments={[{ key: row.key, label: row.short, value: row.value, tone: row.tone }]}
                />
                <span className="fine">
                  {row.value} sur {row.total}
                </span>
              </li>
            ))}
          </ul>
          <p>{adaptedVolume(data.total)}</p>
          <details>
            <summary>Voir par participant</summary>
            <TableWrap label="Adaptations par participant">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col" className="num">
                      Adaptées (D_adapt)
                    </th>
                    <th scope="col" className="num">
                      Déplacées puis faites (R)
                    </th>
                    <th scope="col" className="num">
                      Plan B faits
                    </th>
                    <th scope="col" className="num">
                      Minutes adaptées
                    </th>
                    <th scope="col" className="num">
                      D+ adapté (m)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.participants.map((p) => (
                    <tr key={p.participant_code}>
                      <th scope="row">{p.participant_code}</th>
                      <td className="num">
                        {p.adapted} / {p.active_contract}
                      </td>
                      <td className="num">
                        {p.moved_done} / {p.moved}
                      </td>
                      <td className="num">
                        {p.plan_b_done} / {p.plan_b}
                      </td>
                      <td className="num">{p.adapted_minutes}</td>
                      <td className="num">{p.adapted_gain_meters}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <p className="fine">
              Semaines terminées uniquement. « Faite » veut dire validée avant le dimanche 23 h 59.
              Le contrat est celui de la semaine, sans les repos choisis. Le D+ compte s’il a été
              noté le jour de la séance ou après, jamais s’il était seulement prévu.
            </p>
          </details>
        </>
      ) : null}
    </section>
  );
}
