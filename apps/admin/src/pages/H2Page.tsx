import { useCallback } from 'react';
import { Link } from 'react-router';
import { getAdminH2Mechanisms, getAdminH2Metrics, type AdminH2Mechanism } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { StackedBar, type BarSegment } from '../ui/Bars';
import { Badge } from '../ui/StatusBits';
import {
  H2_READING_LABEL,
  SESSION_STATE_LABEL,
  parseH2,
  withoutCreatorNote,
} from './admin-research-view';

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

const EFFECTS = [
  { key: 'favorable', label: 'Favorable', tone: 'done' },
  { key: 'neutral', label: 'Neutre', tone: 'rest' },
  { key: 'unfavorable', label: 'Défavorable', tone: 'cancelled' },
] as const;

const READING_TONE = { too_few: 'rest', encouraging: 'done', not_encouraging: 'adapted' } as const;

function effectSegments(counts: Record<string, number> | null): BarSegment[] {
  return EFFECTS.map((e) => ({ ...e, value: counts?.[e.key] ?? 0 }));
}

function Effect({ counts, name }: { counts: Record<string, number> | null; name: string }) {
  const segments = effectSegments(counts);
  const answers = segments.reduce((n, s) => n + s.value, 0);
  if (answers === 0) return <span className="fine">Aucune réponse</span>;
  return (
    <span className="effect">
      <StackedBar size="sm" segments={segments} label={name} />
      <span className="fine" aria-hidden="true">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => `${s.value} ${s.label.toLowerCase()}${s.value > 1 ? 's' : ''}`)
          .join(', ')}
      </span>
    </span>
  );
}

function Usage({ m }: { m: AdminH2Mechanism }) {
  if (!m.trace_available) {
    return <span className="fine">Usage pas encore compté</span>;
  }
  const used = m.effective ?? 0;
  // Sans exposés connus, pas de barre : elle suggérerait une proportion qu'on ne mesure pas.
  if (m.exposed === null) {
    return (
      <span className="fine">
        {used} {used > 1 ? 'personnes' : 'personne'}, exposés non mesurés
      </span>
    );
  }
  return (
    <span className="effect">
      <StackedBar
        size="sm"
        total={m.exposed}
        label="Usage"
        segments={[{ key: 'used', label: 'Utilisateurs', value: used, tone: 'now' }]}
      />
      <span className="fine">
        {used} sur {m.exposed} {m.exposed > 1 ? 'exposés' : 'exposé'}
      </span>
    </span>
  );
}

function H2Mechanisms() {
  const load = useCallback(async () => {
    const result = await getAdminH2Mechanisms(supabase);
    if (result.error) throw result.error;
    return parseH2(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'h2-mechanisms');
  if (phase !== 'ready' || !data) {
    return (
      <section aria-label="Mécanismes sociaux">
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement des mécanismes…"
          failed="Impossible de charger les mécanismes."
          lines={5}
        />
      </section>
    );
  }
  const link = data.support_24h_link;
  const states = Object.entries(link.by_final_state);
  return (
    <>
      <section aria-labelledby="h2-mech-title">
        <div className="section-head">
          <h2 id="h2-mech-title">Mécanisme par mécanisme</h2>
          <ul className="legend">
            {EFFECTS.map((e) => (
              <li key={e.key}>
                <span className={`dot tone-${e.tone}`} aria-hidden="true" /> {e.label}
              </li>
            ))}
          </ul>
        </div>
        <p>
          {data.final_questionnaires === 0
            ? 'Aucun bilan final reçu : les effets déclarés arriveront avec les premiers bilans J28.'
            : `Effets déclarés dans ${data.final_questionnaires} bilans finaux, sur ${data.cohort_size} participants. À si petit effectif, lire les nombres, pas les proportions.`}
        </p>
        <TableWrap label="Usage et effets déclarés par mécanisme social">
          <table className="stack-phone">
            <thead>
              <tr>
                <th scope="col">Mécanisme</th>
                <th scope="col">Usage réel</th>
                <th scope="col">Motivation (D4a)</th>
                <th scope="col">Maintien des séances (D4b)</th>
                <th scope="col" className="num">
                  Pression signalée
                </th>
                <th scope="col">Lecture</th>
              </tr>
            </thead>
            <tbody>
              {data.mechanisms.map((m) => (
                <tr key={m.key}>
                  <th scope="row">{m.label}</th>
                  <td data-label="Usage réel">
                    <Usage m={m} />
                  </td>
                  <td data-label="Motivation (D4a)">
                    <Effect counts={m.motivation} name="Motivation" />
                  </td>
                  <td data-label="Maintien (D4b)">
                    <Effect counts={m.maintenance} name="Maintien" />
                  </td>
                  <td className="num" data-label="Pression signalée">
                    {m.pressure_reported}
                  </td>
                  <td data-label="Lecture">
                    <span className="effect">
                      <Badge tone={READING_TONE[m.reading]}>{H2_READING_LABEL[m.reading]}</Badge>
                      <span className="fine">{withoutCreatorNote(m)}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <details>
          <summary>Comment lire ce tableau</summary>
          <p>
            « Encourageant » suit la règle du Livrable 2 : au moins 3 utilisateurs ont donné leur
            avis, plus de la moitié se disent aidés sur la motivation ou le maintien sans effet
            défavorable sur l’autre, et personne ne signale de pression.
          </p>
          <p>
            « Sans vos interactions » retire vos amitiés, vos sorties et vos défis, et les coups de
            mou envoyés à vous seul. Le défi coopératif reste compté, car il est toujours ouvert
            depuis cet espace.
          </p>
          <p>
            « Exposé » : la personne a au moins un ami accepté, elle pouvait donc utiliser le
            mécanisme. Pour les sorties locales et le défi coopératif, il faudrait savoir qui a
            ouvert l’onglet : l’appli ne l’enregistre pas. « Usage réel » vient des traces de
            l’appli. Pour une sortie ou un défi, la personne l’a créé ou rejoint et ne l’a pas
            quitté. La motivation et le maintien viennent du questionnaire final. Les réponses « Non
            utilisé » ne sont pas dans les barres. L’ensemble est descriptif : il ne prouve pas de
            lien de cause à effet.
          </p>
        </details>
      </section>

      <section aria-labelledby="h2-support-title">
        <h2 id="h2-support-title">Après un « Coup de mou »</h2>
        {link.requests === 0 ? (
          <p>Aucune demande envoyée pour l’instant.</p>
        ) : (
          <>
            <p>
              {link.requests} {link.requests > 1 ? 'demandes envoyées' : 'demande envoyée'}, dont{' '}
              {link.no_session_in_window} sans séance prévue dans les 24 h.
            </p>
            <dl className="facts">
              {states.map(([state, n]) => (
                <div key={state}>
                  <dt>{SESSION_STATE_LABEL[state] ?? state}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
              <div>
                <dt>Aucune séance prévue</dt>
                <dd>{link.no_session_in_window}</dd>
              </div>
            </dl>
          </>
        )}
      </section>
    </>
  );
}

function H2Participants() {
  const load = useCallback(async (): Promise<Row[]> => {
    const result = await getAdminH2Metrics(supabase);
    if (result.error) throw result.error;
    return requireAdminRows<Row>(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'h2-participants');

  return (
    <section aria-labelledby="h2-people-title">
      <h2 id="h2-people-title">Volumes par participant</h2>
      <p>Ces volumes décrivent l’usage. Ils ne sont ni un score social ni une réussite.</p>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement des volumes…"
        failed="Impossible de lire les données de soutien social."
        lines={5}
      />
      {phase === 'ready' && data?.length === 0 ? <p>Aucune donnée pour l’instant.</p> : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <TableWrap label="Volumes sociaux par participant">
          <table>
            <thead>
              <tr>
                <td rowSpan={2}>Code</td>
                <th scope="colgroup" colSpan={2}>
                  Amis
                </th>
                <th scope="colgroup" colSpan={2}>
                  Encouragements
                </th>
                <th scope="colgroup" colSpan={3}>
                  Coups de mou
                </th>
              </tr>
              <tr>
                <th scope="col" className="num">
                  Tous
                </th>
                <th scope="col" className="num">
                  Proches
                </th>
                <th scope="col" className="num">
                  Envoyés
                </th>
                <th scope="col" className="num">
                  Reçus
                </th>
                <th scope="col" className="num">
                  Envoyés
                </th>
                <th scope="col" className="num">
                  Reçus
                </th>
                <th scope="col" className="num">
                  Répondus
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.participant_code}>
                  <th scope="row">
                    <Link
                      to={`/participants/${encodeURIComponent(row.participant_code)}`}
                      viewTransition
                    >
                      {row.participant_code}
                    </Link>
                  </th>
                  <td className="num">{row.accepted_friendships_count}</td>
                  <td className="num">{row.close_friend_flags_count}</td>
                  <td className="num">{row.encouragements_sent_count}</td>
                  <td className="num">{row.encouragements_received_count}</td>
                  <td className="num">{row.support_requests_sent_count}</td>
                  <td className="num">{row.support_requests_received_count}</td>
                  <td className="num">{row.support_requests_responded_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : null}
    </section>
  );
}

export function H2Page() {
  return (
    <Page
      id="h2-title"
      title="H2 · Soutien social"
      lead="Quels mécanismes sociaux sont utilisés, et aident-ils à se motiver et à maintenir ses séances ?"
    >
      <H2Mechanisms />
      <H2Participants />
    </Page>
  );
}
