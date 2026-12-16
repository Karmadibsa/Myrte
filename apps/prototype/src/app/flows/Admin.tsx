/* Vue chercheur (apps/admin, CDC §7.2) : entonnoir, Sankey de groupe, classement H1 en
   4 catégories exclusives, décomptes H2 par mécanisme, export pseudonymisé. Cohorte fictive. */
import { useMemo, useState, type JSX } from 'react';
import { DownloadIcon, MyrteFlower, Segmented } from '@myrte/ui';
import { ADMIN_COHORT_SEED, ADMIN_H2_MECHANISMS_SEED } from '../../data/admin-cohort-seed';
import {
  buildAnonymizedResearchExport,
  classifyH1Participant,
  evaluateH1CohortVerdict,
  type H1Classification,
} from '../../analytics/bilan-metrics';
import { createInitialSessions } from '../../data/cercle-axel-seed';
import { buildAdminCohortCsv } from '../../analytics/admin-export';
import { useMyrte, withViewTransition } from '../model';
import { SankeySvg } from '../screens/Bilan';
import { TestsResults } from './TestsResults';
import { type SkNodeId } from '../sankey-model';

const H1_LABEL: Record<H1Classification, { t: string; d: string; cls: string }> = {
  favorable: {
    t: 'Favorable',
    d: 'Imprévu, ajustement tracé, retour positif, charge légère',
    cls: 'st-done',
  },
  defavorable: {
    t: 'Défavorable',
    d: 'Imprévus sans ajustement, ou charge trop lourde',
    cls: 'st-cancelled',
  },
  mixte: { t: 'Mixte', d: 'Un critère favorable et un défavorable', cls: 'st-adapted' },
  non_evaluable: { t: 'Non évaluable', d: 'Arrêt avant J14, ou aucun imprévu', cls: 'st-rest' },
};

export function AdminDashboard(): JSX.Element {
  const { setUi, store } = useMyrte();
  const [view, setView] = useState<'overview' | 'h1' | 'h2' | 'tests'>(() =>
    new URLSearchParams(location.search).has('tests') ? 'tests' : 'overview',
  );
  const [pick, setPick] = useState<SkNodeId | null>(null);
  const rows = ADMIN_COHORT_SEED;
  const verdict = evaluateH1CohortVerdict(rows);
  const group = useMemo(
    () => createInitialSessions().filter((s) => s.personaId !== 'new_user'),
    [],
  );
  const funnel = [
    { t: 'Inscrits J0', n: rows.length },
    { t: 'Point J14', n: rows.filter((r) => r.hasJ14).length },
    { t: 'Bilan J28', n: rows.filter((r) => r.hasJ28).length },
    { t: 'Suivi J42+', n: rows.filter((r) => r.stageReached === 'J42+').length },
  ];
  const avg = (k: 'aInitialPct' | 'aActifPct' | 'dAdaptPct'): number =>
    Math.round(rows.reduce((n, r) => n + r[k], 0) / Math.max(1, rows.length));
  const download = (name: string, text: string, type: string): void => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const exportJson = (): void =>
    download(
      'myrte-export-recherche-pseudonymise.json',
      buildAnonymizedResearchExport(rows, ADMIN_H2_MECHANISMS_SEED, store.customTags),
      'application/json',
    );
  const exportCsv = (): void =>
    download(
      'myrte-cohorte-h1-pseudonymisee.csv',
      buildAdminCohortCsv(rows),
      'text/csv;charset=utf-8',
    );
  return (
    <div className="mv-app admin" data-feedback-screen="Vue chercheur">
      <header className="top">
        <span className="brand">
          <MyrteFlower size={32} />
          <span>Myrte · recherche</span>
        </span>
        <span className="grow" />
        <button type="button" className="btn soft" onClick={exportJson}>
          <DownloadIcon className="ic" size={16} /> Export JSON
        </button>
        <button
          type="button"
          className="btn soft"
          onClick={exportCsv}
          title="Tableur, séparateur point-virgule"
        >
          <DownloadIcon className="ic" size={16} /> Export CSV
        </button>
        <button
          type="button"
          className="btn line"
          onClick={() => withViewTransition(() => setUi({ screen: 'app', persona: 'axel' }))}
        >
          Quitter
        </button>
      </header>
      <main className="view admin-view">
        {view === 'tests' ? null : (
          <>
            <header className="head rv">
              <div>
                <p className="lead">
                  Cohorte fictive · {rows.length} participants · identifiants P01 à P
                  {String(rows.length).padStart(2, '0')}
                </p>
                <h1 className="h1">
                  H1{' '}
                  {verdict.meetsPilotThreshold && verdict.majorityFavorable
                    ? 'soutenue'
                    : 'non soutenue'}{' '}
                  sur ce pilote
                </h1>
              </div>
            </header>
            <ul className="kpirow rv" style={{ ['--i' as string]: 1 }}>
              <li className="glass">
                <b className="num">{avg('aInitialPct')} %</b>
                <span>A initial (contrat du lundi)</span>
              </li>
              <li className="glass">
                <b className="num">{avg('aActifPct')} %</b>
                <span>A actif</span>
              </li>
              <li className="glass">
                <b className="num">{avg('dAdaptPct')} %</b>
                <span>D adapt</span>
              </li>
              <li className="glass">
                <b className="num">
                  {verdict.evaluableCount}/{rows.length}
                </b>
                <span>cas évaluables H1 (seuil 5)</span>
              </li>
            </ul>
          </>
        )}
        <Segmented
          className="rv"
          value={view}
          onChange={setView}
          label="Vue"
          options={[
            { id: 'overview', label: 'Ensemble' },
            { id: 'h1', label: 'H1 · Plan B' },
            { id: 'h2', label: 'H2 · Social' },
            { id: 'tests', label: 'Tests' },
          ]}
        />
        {view === 'tests' ? (
          <TestsResults />
        ) : view === 'overview' ? (
          <div className="admin-grid" key="o">
            <section
              className="glass pad rv"
              style={{ ['--i' as string]: 2 }}
              aria-labelledby="fun"
            >
              <h2 className="h2" id="fun">
                Entonnoir
              </h2>
              <ul className="funnel">
                {funnel.map((f) => (
                  <li key={f.t}>
                    <span>{f.t}</span>
                    <span className="track" aria-hidden="true">
                      <i style={{ width: `${(f.n / Math.max(1, rows.length)) * 100}%` }} />
                    </span>
                    <b className="num">{f.n}</b>
                  </li>
                ))}
              </ul>
              <p className="hint">
                Volet E déclenché pour {rows.filter((r) => r.voletETriggered).length} participant(s)
                après 14 jours sans visite.
              </p>
            </section>
            <section className="glass pad rv" style={{ ['--i' as string]: 3 }} aria-labelledby="gs">
              <h2 className="h2" id="gs">
                Sankey du groupe
              </h2>
              <SankeySvg sessions={group} active={pick} onPick={setPick} />
            </section>
          </div>
        ) : view === 'h1' ? (
          <div className="admin-grid" key="h1">
            <section
              className="glass pad rv"
              style={{ ['--i' as string]: 2 }}
              aria-labelledby="h1c"
            >
              <h2 className="h2" id="h1c">
                Classement à J28 · 4 catégories exclusives
              </h2>
              <ul className="rows">
                {(Object.keys(H1_LABEL) as H1Classification[]).map((k) => (
                  <li key={k}>
                    <span className={`tag ${H1_LABEL[k].cls}`}>{H1_LABEL[k].t}</span>
                    <small className="muted">{H1_LABEL[k].d}</small>
                    <b className="num big-sm">{verdict.counts[k]}</b>
                  </li>
                ))}
              </ul>
              <p className="hint">
                H1 est soutenue si au moins 5 cas sont évaluables (catégories 1 à 3) et qu’une
                majorité est favorable.
              </p>
            </section>
            <section
              className="glass pad rv table-wrap"
              style={{ ['--i' as string]: 3 }}
              aria-labelledby="h1t"
            >
              <h2 className="h2" id="h1t">
                Participants
              </h2>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Étape</th>
                    <th scope="col">A actif</th>
                    <th scope="col">Imprévus</th>
                    <th scope="col">Ajustements</th>
                    <th scope="col">C1</th>
                    <th scope="col">C2a</th>
                    <th scope="col">Catégorie</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const c = classifyH1Participant(r);
                    return (
                      <tr key={r.studyId}>
                        <th scope="row">{r.studyId}</th>
                        <td>{r.stageReached}</td>
                        <td className="num">{r.aActifPct} %</td>
                        <td className="num">{r.obstaclesCount}</td>
                        <td className="num">{r.adjustmentsTracedCount}</td>
                        <td className="num">{r.c1Score}</td>
                        <td className="num">{r.c2aScore}</td>
                        <td>
                          <span className={`tag ${H1_LABEL[c].cls}`}>{H1_LABEL[c].t}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </div>
        ) : (
          <section
            className="glass pad rv table-wrap"
            style={{ ['--i' as string]: 2 }}
            aria-labelledby="h2t"
            key="h2"
          >
            <h2 className="h2" id="h2t">
              H2 · décomptes par mécanisme social
            </h2>
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">Mécanisme</th>
                  <th scope="col">Exposés</th>
                  <th scope="col">Utilisateurs</th>
                  <th scope="col">D4a favorable</th>
                  <th scope="col">D4b favorable</th>
                  <th scope="col">Pression</th>
                </tr>
              </thead>
              <tbody>
                {ADMIN_H2_MECHANISMS_SEED.map((m) => (
                  <tr key={m.id}>
                    <th scope="row">
                      {m.label}
                      <small className="muted block">{m.linkageNote}</small>
                    </th>
                    <td className="num">{m.exposedCount}</td>
                    <td className="num">{m.activeUsersCount}</td>
                    <td className="num">{m.d4aFavorable}</td>
                    <td className="num">{m.d4bFavorable}</td>
                    <td className="num">{m.pressureCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hint">
              Motivation déclarée (D4a), maintien perçu (D4b) et pression ressentie sont séparés,
              avec leurs dénominateurs d’exposition.
            </p>
          </section>
        )}
      </main>
      <div id="mv-sheet-host" className="sheet-host" />
    </div>
  );
}
