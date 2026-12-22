import { useCallback } from 'react';
import { getAdminCompanyAdherence, type AdminCompanyAdherence } from '@myrte/database';
import { useAdminRead } from '../auth/useAdminRead';
import { supabase } from '../lib/supabase';
import { StackedBar } from '../ui/Bars';
import { ReadState } from '../ui/Page';

const LABEL = {
  solo: 'Seul',
  duo: 'À deux',
  group: 'En groupe',
  unknown: 'Non renseigné',
} as const;

/** KPI 1 par contexte : la réponse « Avec qui ? » de chaque séance prévue. */
export function CompanySection() {
  const load = useCallback(async (): Promise<AdminCompanyAdherence> => {
    const result = await getAdminCompanyAdherence(supabase);
    if (result.error) throw result.error;
    const value = result.data as AdminCompanyAdherence | null;
    if (!value || !Array.isArray(value.contexts)) throw new Error('admin_company_payload_invalid');
    return value;
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'company');
  const known = data?.contexts.some((c) => c.planned > 0) ?? false;

  return (
    <section aria-labelledby="company-title">
      <h2 id="company-title">Seul, à deux ou en groupe</h2>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement des contextes…"
        failed="Impossible de charger les contextes."
        lines={3}
      />
      {phase === 'ready' && !known ? <p>Aucune semaine terminée pour l’instant.</p> : null}
      {phase === 'ready' && data && known ? (
        <>
          <p>Séances prévues qui ont été faites, selon la réponse à « Avec qui ? ».</p>
          <ul className="label-list">
            {data.contexts.map((c) => (
              <li key={c.key}>
                <span>
                  {LABEL[c.key]}{' '}
                  <span className="fine">
                    {c.people} {c.people > 1 ? 'personnes' : 'personne'}
                  </span>
                </span>
                <StackedBar
                  size="sm"
                  total={c.planned}
                  label={LABEL[c.key]}
                  segments={[{ key: c.key, label: 'Faites', value: c.done, tone: 'done' }]}
                />
                <span className="fine">
                  {c.done} sur {c.planned}
                </span>
              </li>
            ))}
          </ul>
          <p className="fine">
            La réponse est facultative et peut être donnée après la séance : cela peut gonfler les
            séances faites. À lire comme une description, pas comme un effet du groupe.
          </p>
        </>
      ) : null}
    </section>
  );
}
