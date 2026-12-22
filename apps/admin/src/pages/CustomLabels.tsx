import { useCallback } from 'react';
import { getAdminCustomLabels, type AdminCustomLabels } from '@myrte/database';
import { useAdminRead } from '../auth/useAdminRead';
import { supabase } from '../lib/supabase';
import { StackedBar } from '../ui/Bars';
import { ReadState } from '../ui/Page';
import { customLabelsNote, parseCustomLabels } from './admin-labels-view';

const TITLE = { tags: 'Étiquettes', sports: 'Sports' } as const;

/** Étiquettes et sports créés par les participants, pour enrichir les choix par défaut. */
export function CustomLabels() {
  const load = useCallback(async (): Promise<AdminCustomLabels> => {
    const result = await getAdminCustomLabels(supabase);
    if (result.error) throw result.error;
    return parseCustomLabels(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'custom-labels');

  return (
    <section aria-labelledby="labels-title">
      <h2 id="labels-title">Étiquettes et sports créés</h2>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement des étiquettes…"
        failed="Impossible de charger les étiquettes."
        lines={2}
      />
      {phase === 'ready' && data ? (
        <>
          <p>Un nom qui revient souvent mérite d’entrer dans les choix par défaut.</p>
          <div className="label-groups">
            {data.groups.map((group) => (
              <div key={group.kind}>
                <h3>{TITLE[group.kind]}</h3>
                {group.labels.length > 0 ? (
                  <ul className="label-list">
                    {group.labels.map((item) => (
                      <li key={item.label}>
                        <span>{item.label}</span>
                        <StackedBar
                          size="sm"
                          total={data.cohort_size}
                          label={item.label}
                          segments={[
                            { key: 'people', label: 'Personnes', value: item.people, tone: 'now' },
                          ]}
                        />
                        <span className="fine">
                          {item.people} sur {data.cohort_size}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="fine">{customLabelsNote(group, data.min_people)}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
