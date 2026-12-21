import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { getAdminStudyStatus } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { Badge } from '../ui/StatusBits';
import { FilterPills } from './FilterPills';
import { applyFilter, countBy, toggleInSet } from './admin-filter';
import {
  ACTION_LABEL,
  ACTION_STATUSES,
  ACTION_STATUS_LABEL,
  ACTION_STATUS_TONE,
  sortStudyActions,
  type ActionStatus,
} from './admin-study-actions-view';

type Row = {
  participant_code: string;
  action_type: string;
  due_at: string | null;
  status: ActionStatus;
  completed_at: string | null;
};

const moment = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Sans date';

export function StudyAdminPage() {
  const load = useCallback(async (): Promise<Row[]> => {
    const result = await getAdminStudyStatus(supabase);
    if (result.error) throw result.error;
    return requireAdminRows<Row>(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load);
  const [statuses, setStatuses] = useState<ReadonlySet<ActionStatus>>(new Set());
  const rows = applyFilter(sortStudyActions(data ?? []), statuses, (row) => row.status);

  return (
    <Page
      id="study-actions-title"
      title="Entretiens"
      lead="Les rendez-vous de recherche à mener. Les questionnaires de l’appli se suivent dans Participants."
    >
      <section aria-label="Entretiens et actions de recherche">
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement des entretiens…"
          failed="Impossible de charger les entretiens."
          lines={5}
        />
        {phase === 'ready' && data?.length === 0 ? <p>Aucun entretien enregistré.</p> : null}
        {phase === 'ready' && data && data.length > 0 ? (
          <>
            <FilterPills
              legend="Filtrer par statut"
              options={countBy(data, ACTION_STATUSES, (row) => row.status)
                .filter((o) => o.count > 0)
                .map((o) => ({ ...o, label: ACTION_STATUS_LABEL[o.value] }))}
              selected={statuses}
              onToggle={(v) => setStatuses((cur) => toggleInSet(cur, v))}
              onClear={() => setStatuses(new Set())}
            />
            <TableWrap label="Entretiens par participant">
              <table className="stack-phone">
                <thead>
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col">Entretien</th>
                    <th scope="col">Échéance</th>
                    <th scope="col">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={`${row.participant_code}-${row.action_type}-${index}`}>
                      <th scope="row">
                        <Link
                          to={`/participants/${encodeURIComponent(row.participant_code)}`}
                          viewTransition
                        >
                          {row.participant_code}
                        </Link>
                      </th>
                      <td data-label="Entretien">
                        {ACTION_LABEL[row.action_type] ?? row.action_type}
                      </td>
                      <td data-label="Échéance">{moment(row.due_at)}</td>
                      <td data-label="Statut">
                        <Badge tone={ACTION_STATUS_TONE[row.status] ?? 'rest'}>
                          {ACTION_STATUS_LABEL[row.status] ?? row.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </>
        ) : null}
      </section>
    </Page>
  );
}
