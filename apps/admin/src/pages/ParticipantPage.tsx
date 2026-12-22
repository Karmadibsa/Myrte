import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import {
  getAdminAnswerEvolution,
  getAdminH1Classification,
  getAdminParticipantFollowup,
  getAdminParticipantSummary,
  getAdminStatisticsExclusion,
  type AdminH1Classification,
  type AdminStatisticsExclusion,
} from '@myrte/database';
import { ChevronLeftIcon } from '@myrte/ui';
import { supabase } from '../lib/supabase';
import { requireMatchingParticipantSummary } from './admin-participant-lookup';
import { useAdminRead } from '../auth/useAdminRead';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { Badge, MilestoneCell } from '../ui/StatusBits';
import {
  MILESTONE_NAME,
  followupSituation,
  parseFollowup,
  shortDay,
  studyDayLabel,
  type FollowupParticipant,
} from './admin-followup-view';
import {
  MILESTONES,
  MILESTONE_LABEL,
  formatNote,
  parseEvolution,
  personRows,
} from './admin-evolution-view';
import { StatisticsExclusion } from './StatisticsExclusion';
import { H1_CATEGORY_LABEL, H1_CATEGORY_TONE, h1ReasonFr, parseH1 } from './admin-research-view';

type Summary = {
  participant_code: string;
  study_version: string;
  enrolled_at: string;
  consent_verified_at: string | null;
  withdrawn_at: string | null;
  study_completed_at: string | null;
  onboarding_completed_at: string | null;
  weeks_since_enrollment: number;
  current_week_review_completed: boolean | null;
  app_version_at_entry: string;
  behavioral_data_visible: boolean;
};

type H1Entry = AdminH1Classification['participants'][number];
type Data = {
  summary: Summary | null;
  followup: FollowupParticipant | null;
  h1: H1Entry | null;
  exclusion: AdminStatisticsExclusion | null;
  notes: ReturnType<typeof personRows>;
};

const day = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');

export function ParticipantPage() {
  const { participantCode } = useParams();
  const load = useCallback(async (): Promise<Data> => {
    if (!participantCode) throw new Error('admin_participant_code_required');
    const [summary, followup, h1, exclusion, evolution] = await Promise.all([
      getAdminParticipantSummary(supabase, participantCode),
      getAdminParticipantFollowup(supabase),
      getAdminH1Classification(supabase),
      getAdminStatisticsExclusion(supabase, participantCode),
      getAdminAnswerEvolution(supabase),
    ]);
    if (summary.error) throw summary.error;
    if (followup.error) throw followup.error;
    if (h1.error) throw h1.error;
    if (exclusion.error) throw exclusion.error;
    if (evolution.error) throw evolution.error;
    const own = (p: { participant_code: string }) => p.participant_code === participantCode;
    return {
      // Zero/one row and exact identifier. Never display A's details on B.
      summary: requireMatchingParticipantSummary<Summary>(participantCode, summary.data),
      followup: parseFollowup(followup.data).participants.find(own) ?? null,
      h1: parseH1(h1.data).participants.find(own) ?? null,
      exclusion: exclusion.data as AdminStatisticsExclusion | null,
      notes: personRows(parseEvolution(evolution.data).answers, participantCode),
    };
  }, [participantCode]);
  const { phase, data, error, retry } = useAdminRead(load, `participant:${participantCode ?? ''}`);
  const summary = phase === 'ready' ? (data?.summary ?? null) : null;
  const followup = phase === 'ready' ? (data?.followup ?? null) : null;
  const h1 = phase === 'ready' && !data?.exclusion?.kind ? (data?.h1 ?? null) : null;

  const notes = phase === 'ready' && !data?.exclusion?.kind ? (data?.notes ?? []) : [];
  const exclusion = phase === 'ready' ? (data?.exclusion ?? null) : null;

  const state = !summary
    ? null
    : summary.withdrawn_at
      ? 'Retiré de l’étude'
      : exclusion?.kind
        ? 'Hors statistiques'
        : followup
          ? `${studyDayLabel(followup.study_day)} · ${followupSituation(followup).label}`
          : summary.study_completed_at
            ? 'Suivi terminé'
            : 'Suivi des questionnaires indisponible pour cette personne';

  return (
    <Page
      id="participant-title"
      title={`Participant ${participantCode ?? ''}`}
      lead={state}
      actions={
        <Link to="/participants" className="btn line" viewTransition>
          <ChevronLeftIcon className="ic" size={18} />
          Tous les participants
        </Link>
      }
    >
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement du participant…"
        failed="Impossible de consulter ce participant."
        lines={5}
      />
      {phase === 'ready' && !summary ? (
        <p>Aucun participant ne porte ce code. Vérifiez l’adresse ou revenez à la liste.</p>
      ) : null}
      {summary ? (
        <>
          {followup ? (
            <section aria-labelledby="participant-milestones-title">
              <h2 id="participant-milestones-title">Questionnaires</h2>
              <ol className="milestones">
                {followup.milestones.map((m) => (
                  <li key={m.key} className={`milestone is-${m.state}`}>
                    <strong>{MILESTONE_NAME[m.key]}</strong>
                    <MilestoneCell milestone={m} />
                    <span className="fine">
                      Du {shortDay(m.opens_on)} au {shortDay(m.closes_on)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          <div className="split">
            <section aria-labelledby="participant-h1-title">
              <h2 id="participant-h1-title">Classement H1</h2>
              {h1 ? (
                <>
                  <p className="inline-row">
                    <Badge tone={H1_CATEGORY_TONE[h1.category]}>
                      {H1_CATEGORY_LABEL[h1.category]}
                    </Badge>
                    <span>{h1ReasonFr(h1)}</span>
                  </p>
                  {h1.c2a !== null || h1.c1 !== null || h1.d1 !== null ? (
                    <dl>
                      <dt>Utilité des adaptations (C2a)</dt>
                      <dd>{h1.c2a !== null ? `${h1.c2a} / 5` : '—'}</dd>
                      <dt>Charge de saisie (C1)</dt>
                      <dd>{h1.c1 !== null ? `${h1.c1} / 5` : '—'}</dd>
                      <dt>Note globale (D1)</dt>
                      <dd>{h1.d1 !== null ? `${h1.d1} / 10` : '—'}</dd>
                    </dl>
                  ) : null}
                </>
              ) : (
                <p>Cette personne n’entre pas dans le classement H1.</p>
              )}
            </section>
            <section aria-labelledby="participant-study-title">
              <h2 id="participant-study-title">Repères</h2>
              <dl>
                <dt>Entrée dans l’étude</dt>
                <dd>{day(summary.enrolled_at)}</dd>
                <dt>Consentement vérifié</dt>
                <dd>{summary.consent_verified_at ? 'Oui' : 'Non'}</dd>
                {summary.withdrawn_at ? (
                  <>
                    <dt>Retrait</dt>
                    <dd>{day(summary.withdrawn_at)}</dd>
                  </>
                ) : null}
                {summary.behavioral_data_visible ? (
                  <>
                    <dt>Prise en main terminée</dt>
                    <dd>{summary.onboarding_completed_at ? 'Oui' : 'Non'}</dd>
                    <dt>Bilan de cette semaine</dt>
                    <dd>{summary.current_week_review_completed ? 'Fait' : 'Pas encore'}</dd>
                  </>
                ) : null}
                <dt>Version de l’étude et de l’appli</dt>
                <dd>
                  {summary.study_version} · {summary.app_version_at_entry}
                </dd>
              </dl>
              {!summary.behavioral_data_visible && !exclusion?.kind ? (
                <p className="fine">
                  Données d’usage masquées : la personne s’est retirée ou a désactivé le partage
                  pour la recherche.
                </p>
              ) : null}
              {exclusion && participantCode ? (
                <StatisticsExclusion
                  participantCode={participantCode}
                  exclusion={exclusion}
                  onChanged={retry}
                />
              ) : null}
            </section>
          </div>
          {notes.length > 0 ? (
            <section aria-labelledby="participant-notes-title">
              <h2 id="participant-notes-title">Ses réponses dans le temps</h2>
              <details>
                <summary>Voir les {notes.length} questions</summary>
                <TableWrap label="Réponses de cette personne par échéance">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Question</th>
                        {MILESTONES.map((m) => (
                          <th key={m} scope="col" className="num">
                            {MILESTONE_LABEL[m]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {notes.map((row) => (
                        <tr key={row.item.id}>
                          <th scope="row">
                            {row.item.label} <span className="fine">sur {row.item.max}</span>
                          </th>
                          {row.notes.map((note, index) => (
                            <td key={MILESTONES[index]} className="num">
                              {note === null ? '—' : formatNote(note)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </details>
            </section>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}
