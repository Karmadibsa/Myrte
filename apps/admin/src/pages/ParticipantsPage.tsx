import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import {
  getAdminParticipantFollowup,
  getAdminParticipantList,
  type AdminParticipantFollowup,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { MilestoneCell, SituationText } from '../ui/StatusBits';
import { FilterPills } from './FilterPills';
import { applyFilter, countBy, toggleInSet } from './admin-filter';
import { parseFollowup, studyDayLabel } from './admin-followup-view';
import {
  GROUP_LABEL,
  PARTICIPANT_GROUPS,
  buildParticipantRows,
  type ParticipantGroup,
  type ParticipantRecord,
} from './admin-participants-view';

type Data = { list: ParticipantRecord[]; followup: AdminParticipantFollowup };

export function ParticipantsPage() {
  const load = useCallback(async (): Promise<Data> => {
    const [list, followup] = await Promise.all([
      getAdminParticipantList(supabase),
      getAdminParticipantFollowup(supabase),
    ]);
    if (list.error) throw list.error;
    if (followup.error) throw followup.error;
    return {
      list: requireAdminRows<ParticipantRecord>(list.data),
      followup: parseFollowup(followup.data),
    };
  }, []);
  const { phase, data, error, retry } = useAdminRead(load);
  const [groups, setGroups] = useState<ReadonlySet<ParticipantGroup>>(new Set());
  const rows = data ? buildParticipantRows(data.list, data.followup) : [];
  const shown = applyFilter(rows, groups, (row) => row.group);

  return (
    <Page
      id="participants-title"
      title="Participants"
      lead="Qui doit encore rendre un questionnaire, et qui en a manqué un. Codes pseudonymes uniquement, les plus pressés en premier."
    >
      <section aria-label="Suivi des participants">
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement des participants…"
          failed="Impossible de charger les participants."
          lines={6}
        />
        {phase === 'ready' && rows.length === 0 ? (
          <p>Aucun participant pour l’instant. La liste se remplit dès la première inscription.</p>
        ) : null}
        {phase === 'ready' && rows.length > 0 ? (
          <>
            <FilterPills
              legend="Filtrer par situation"
              options={countBy(rows, PARTICIPANT_GROUPS, (row) => row.group)
                .filter((o) => o.count > 0)
                .map((o) => ({ ...o, label: GROUP_LABEL[o.value] }))}
              selected={groups}
              onToggle={(v) => setGroups((cur) => toggleInSet(cur, v))}
              onClear={() => setGroups(new Set())}
            />
            <TableWrap label="Tableau des participants">
              <table className="fit-phone">
                <thead>
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col">Suivi</th>
                    <th scope="col">Situation</th>
                    <th scope="col" className="wide-only">
                      J0
                    </th>
                    <th scope="col" className="wide-only">
                      J14
                    </th>
                    <th scope="col" className="wide-only">
                      J28
                    </th>
                    <th scope="col" className="wide-only">
                      J42
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr key={row.code}>
                      <th scope="row">
                        <Link to={`/participants/${encodeURIComponent(row.code)}`} viewTransition>
                          {row.code}
                        </Link>
                      </th>
                      <td className="nowrap">
                        {row.followup ? studyDayLabel(row.followup.study_day) : '—'}
                      </td>
                      <td>
                        {row.situation ? (
                          <SituationText situation={row.situation} />
                        ) : (
                          <span className="situation is-off">{row.note}</span>
                        )}
                      </td>
                      {(['J0', 'J14', 'J28', 'J42'] as const).map((key) => (
                        <td key={key} className="wide-only">
                          <MilestoneCell
                            milestone={row.followup?.milestones.find((m) => m.key === key)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <p className="fine">
              {shown.length} sur {rows.length} participants. J14, J28 et J42 se comptent depuis J1,
              le premier lundi du suivi, et restent ouverts cinq jours.
            </p>
          </>
        ) : null}
      </section>
    </Page>
  );
}
