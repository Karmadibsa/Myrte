/* Résultats des tests de la maquette (vue chercheur) : centralise les 3 flux :
   1) Missions d'utilisabilité (`myrte-missions`)
   2) Retours « Bug ou idée ? » (`myrte-feedback`)
   3) Liste d'attente bêta (`myrte-waitlist` + e-mails consentis des missions)
   Sources : stockage navigateur, serveur local (`.local-feedback/`) et imports CSV Netlify / JSON. */
import { useEffect, useMemo, useState, type ChangeEvent, type JSX } from 'react';
import { BugIcon, ChoiceChips, DownloadIcon, LightbulbIcon, Segmented } from '@myrte/ui';
import {
  loadFeedbackHistory,
  type FeedbackKind,
  type SubmittedFeedbackRecord,
} from '../../feedback/feedback-types';
import {
  feedbackFromNetlifyCsv,
  feedbackToCsv,
  feedbackToMarkdown,
  mergeFeedback,
  mergeWaitlist,
  parseFeedbackJson,
  parseWaitlistJson,
  readWaitlistArchive,
  waitlistFromNetlifyCsv,
  waitlistToCsv,
  type WaitlistEntry,
} from '../research-inbox';
import {
  formatClock,
  mergeSessions,
  missionStats,
  clarityRate,
  findabilityRate,
  parseSessions,
  sessionsFromNetlifyCsv,
  sessionsToCsv,
  summarize,
  type TestSession,
  type TrackKind,
} from '../tracking';
import { MISSIONS, readArchive } from './Missions';

const KIND: Record<TrackKind, string> = {
  start: 'Début',
  'mission.start': 'Mission',
  'mission.success': 'Réussie',
  'mission.giveup': 'Abandon',
  'mission.rated': 'Note',
  hint: 'Indice',
  click: 'Geste',
  'dead-click': 'Zone inerte',
  event: 'Action',
  screen: 'Écran',
  hidden: 'Sort',
  visible: 'Revient',
  error: 'Erreur',
  finish: 'Fin',
};

function download(name: string, text: string, type: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

async function fetchLocalJson(url: string): Promise<string | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const ct = r.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) return null;
    return await r.text();
  } catch {
    return null;
  }
}

export function TestsResults(): JSX.Element {
  const [stream, setStream] = useState<'missions' | 'feedback' | 'waitlist'>('missions');
  const [sessions, setSessions] = useState<TestSession[]>(() => mergeSessions(readArchive(), []));
  const [feedbacks, setFeedbacks] = useState<SubmittedFeedbackRecord[]>(() =>
    mergeFeedback(loadFeedbackHistory(), []),
  );
  const [rawWaitlist, setRawWaitlist] = useState<WaitlistEntry[]>(() => readWaitlistArchive());
  const [fbFilter, setFbFilter] = useState<'all' | FeedbackKind>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
    let alive = true;
    void (async () => {
      const [mText, fText, wText] = await Promise.all([
        fetchLocalJson('/__local-missions'),
        fetchLocalJson('/__local-feedback'),
        fetchLocalJson('/__local-waitlist'),
      ]);
      if (!alive) return;
      if (mText) {
        try {
          const parsed = parseSessions(mText);
          if (parsed.length) setSessions((cur) => mergeSessions(cur, parsed));
        } catch {
          /* ignoré */
        }
      }
      if (fText) {
        const parsedFb = parseFeedbackJson(fText);
        if (parsedFb.length) setFeedbacks((cur) => mergeFeedback(cur, parsedFb));
      }
      if (wText) {
        const parsedWl = parseWaitlistJson(wText);
        if (parsedWl.length) setRawWaitlist((cur) => [...parsedWl, ...cur]);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const waitlist = useMemo(() => mergeWaitlist(rawWaitlist, sessions), [rawWaitlist, sessions]);

  const onImportMissions = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = [...(e.target.files ?? [])];
    let found: TestSession[] = [];
    for (const f of files) {
      const text = await f.text();
      try {
        found = found.concat(
          f.name.toLowerCase().endsWith('.csv')
            ? sessionsFromNetlifyCsv(text)
            : parseSessions(text),
        );
      } catch {
        /* fichier ignoré */
      }
    }
    setSessions((cur) => mergeSessions(cur, found));
    setNote(
      found.length
        ? `${found.length} session(s) importée(s).`
        : 'Aucune session reconnue dans ce fichier.',
    );
    e.target.value = '';
  };

  const onImportFeedback = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = [...(e.target.files ?? [])];
    let found: SubmittedFeedbackRecord[] = [];
    for (const f of files) {
      const text = await f.text();
      found = found.concat(
        f.name.toLowerCase().endsWith('.csv')
          ? feedbackFromNetlifyCsv(text)
          : parseFeedbackJson(text),
      );
    }
    setFeedbacks((cur) => mergeFeedback(cur, found));
    setNote(
      found.length
        ? `${found.length} retour(s) « Bug ou idée ? » importé(s).`
        : 'Aucun retour reconnu dans ce fichier.',
    );
    e.target.value = '';
  };

  const onImportWaitlist = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = [...(e.target.files ?? [])];
    let found: WaitlistEntry[] = [];
    for (const f of files) {
      const text = await f.text();
      found = found.concat(
        f.name.toLowerCase().endsWith('.csv')
          ? waitlistFromNetlifyCsv(text)
          : parseWaitlistJson(text),
      );
    }
    setRawWaitlist((cur) => [...found, ...cur]);
    setNote(
      found.length
        ? `${found.length} inscription(s) liste d’attente importée(s).`
        : 'Aucune adresse e-mail reconnue dans ce fichier.',
    );
    e.target.value = '';
  };

  const stats = useMemo(() => missionStats(sessions, MISSIONS), [sessions]);
  const sums = sessions.map(summarize);
  const finished = sessions.filter((s) => s.status === 'terminée');
  const tried = sums.reduce((n, s) => n + s.missionCount, 0);
  const succeeded = sums.reduce((n, s) => n + s.successCount, 0);
  const umuxes = sums.flatMap((s) => (s.umux === null ? [] : [s.umux]));
  const durations = finished.map((s) => summarize(s).totalSeconds);
  const sel = sessions.find((s) => s.id === picked) ?? null;
  const stamp = new Date().toISOString().slice(0, 10);

  const visibleFeedbacks = useMemo(
    () => (fbFilter === 'all' ? feedbacks : feedbacks.filter((f) => f.feedback_type === fbFilter)),
    [feedbacks, fbFilter],
  );
  const bugCount = feedbacks.filter((f) => f.feedback_type === 'bug').length;
  const ideaCount = feedbacks.filter((f) => f.feedback_type === 'idea').length;
  const criticalCount = feedbacks.filter(
    (f) => f.feedback_type === 'bug' && /bloquant|gênant/i.test(f.severity),
  ).length;

  return (
    <div className="stack tests" key="tests">
      <Segmented
        className="rv"
        value={stream}
        onChange={(v) => {
          setStream(v);
          setNote('');
        }}
        label="Flux de retours"
        options={[
          { id: 'missions', label: `Missions (${sessions.length})` },
          { id: 'feedback', label: `Bug ou idée (${feedbacks.length})` },
          { id: 'waitlist', label: `Liste d’attente (${waitlist.length})` },
        ]}
      />

      {stream === 'missions' ? (
        <>
          <header className="head rv">
            <div>
              <p className="lead">
                Test d’utilisabilité par missions · réussite, temps, facilité (SEQ), UMUX-Lite
              </p>
              <h1 className="h1">
                {sessions.length ? `${sessions.length} testeur(s)` : 'Aucun test pour l’instant'}
              </h1>
            </div>
            <div className="row-actions">
              <label className="btn soft">
                Importer
                <input
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  multiple
                  className="sr-only"
                  onChange={(e) => void onImportMissions(e)}
                />
              </label>
              <button
                type="button"
                className="btn soft"
                disabled={!sessions.length}
                onClick={() =>
                  download(
                    `myrte-tests-${stamp}.csv`,
                    sessionsToCsv(sessions),
                    'text/csv;charset=utf-8',
                  )
                }
              >
                <DownloadIcon className="ic" size={16} /> CSV
              </button>
              <button
                type="button"
                className="btn soft"
                disabled={!sessions.length}
                onClick={() =>
                  download(
                    `myrte-tests-${stamp}.json`,
                    JSON.stringify({ exportedAt: new Date().toISOString(), sessions }, null, 2),
                    'application/json',
                  )
                }
              >
                <DownloadIcon className="ic" size={16} /> JSON
              </button>
            </div>
          </header>
          {note ? (
            <p className="note ok" role="status">
              {note}
            </p>
          ) : null}
          <p className="hint rv">
            En local, chaque test est enregistré dans <code>.local-feedback/tests/</code>. En ligne,
            les réponses arrivent dans Netlify, formulaire « myrte-missions » : exporte-les en CSV
            puis importe le fichier ici.
          </p>

          <ul className="kpirow rv" style={{ ['--i' as string]: 1 }}>
            <li className="glass">
              <b className="num">
                {finished.length}/{sessions.length}
              </b>
              <span>tests terminés</span>
            </li>
            <li className="glass">
              <b className="num">{tried ? `${Math.round((succeeded / tried) * 100)} %` : '—'}</b>
              <span>missions réussies</span>
            </li>
            <li className="glass">
              <b className="num">
                {umuxes.length
                  ? Math.round(umuxes.reduce((a, b) => a + b, 0) / umuxes.length)
                  : '—'}
              </b>
              <span>UMUX-Lite moyen sur 100</span>
            </li>
            <li className="glass">
              <b className="num">
                {durations.length ? formatClock((median(durations) ?? 0) * 1000) : '—'}
              </b>
              <span>durée médiane</span>
            </li>
          </ul>

          <section
            className="glass pad rv table-wrap"
            style={{ ['--i' as string]: 2 }}
            aria-labelledby="tm"
          >
            <h2 className="h2" id="tm">
              Par mission
            </h2>
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">Mission</th>
                  <th scope="col">Réussite</th>
                  <th scope="col">Temps médian</th>
                  <th scope="col">Facilité /7</th>
                  <th scope="col">Indice</th>
                  <th scope="col">Zones inertes</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((m, i) => (
                  <tr key={m.id}>
                    <th scope="row">
                      <span className="muted num">{i + 1}. </span>
                      {m.title}
                      <small className="muted block">{m.attempts} essai(s)</small>
                    </th>
                    <td>
                      {m.successRate === null ? (
                        '—'
                      ) : (
                        <span className="meter" title={`${m.successRate} %`}>
                          <span className="track" aria-hidden="true">
                            <i style={{ width: `${m.successRate}%` }} />
                          </span>
                          <b className="num">{m.successRate} %</b>
                        </span>
                      )}
                    </td>
                    <td className="num">
                      {m.medianSeconds === null ? '—' : formatClock(m.medianSeconds * 1000)}
                    </td>
                    <td className="num">{m.meanSeq ?? '—'}</td>
                    <td className="num">{m.hintRate === null ? '—' : `${m.hintRate} %`}</td>
                    <td className="num">{m.meanDeadClicks ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hint">
              Une mission sous 78 % de réussite ou sous 5,5 de facilité mérite d’être revue. Les
              zones inertes sont des touchers sur un élément qui ne réagit pas : il a l’air
              cliquable.
            </p>
          </section>

          <section
            className="glass pad rv table-wrap"
            style={{ ['--i' as string]: 3 }}
            aria-labelledby="tt"
          >
            <h2 className="h2" id="tt">
              Par testeur
            </h2>
            {sessions.length ? (
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">Testeur</th>
                    <th scope="col">Appareil · mode</th>
                    <th scope="col">Réussies</th>
                    <th scope="col">Durée</th>
                    <th scope="col">UMUX</th>
                    <th scope="col">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s, i) => {
                    const sum = sums[i]!;
                    return (
                      <tr key={s.id} className={picked === s.id ? 'on' : undefined}>
                        <th scope="row">
                          <button
                            type="button"
                            className="link"
                            aria-expanded={picked === s.id}
                            onClick={() => setPicked(picked === s.id ? null : s.id)}
                          >
                            {s.tester.firstName || 'Sans prénom'}
                          </button>
                          <small className="muted block">
                            {s.tester.email || 'pas d’e-mail'}
                            {s.tester.recontactConsent ? ' · recontact ok' : ''}
                          </small>
                        </th>
                        <td>
                          {s.device.type}
                          <small className="muted block">{s.mode ?? 'guidé'}</small>
                        </td>
                        <td className="num">
                          {sum.successCount}/{MISSIONS.length}
                        </td>
                        <td className="num">{formatClock(sum.totalSeconds * 1000)}</td>
                        <td className="num">{sum.umux ?? '—'}</td>
                        <td>{s.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="hint">
                Lance la version test (missions), fais le parcours, puis reviens ici : ton test
                apparaîtra.
              </p>
            )}
          </section>

          {sel ? <SessionDetail s={sel} /> : null}
        </>
      ) : stream === 'feedback' ? (
        <>
          <header className="head rv">
            <div>
              <p className="lead">
                Signalements localisés · contexte écran → zone → élément, sans saisie privée
              </p>
              <h1 className="h1">
                {feedbacks.length
                  ? `${feedbacks.length} retour(s) « Bug ou idée ? »`
                  : 'Aucun retour reçu pour l’instant'}
              </h1>
            </div>
            <div className="row-actions">
              <label className="btn soft">
                Importer CSV/JSON
                <input
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  multiple
                  className="sr-only"
                  onChange={(e) => void onImportFeedback(e)}
                />
              </label>
              <button
                type="button"
                className="btn soft"
                disabled={!feedbacks.length}
                onClick={() =>
                  download(
                    `myrte-retours-${stamp}.csv`,
                    feedbackToCsv(feedbacks),
                    'text/csv;charset=utf-8',
                  )
                }
              >
                <DownloadIcon className="ic" size={16} /> CSV
              </button>
              <button
                type="button"
                className="btn soft"
                disabled={!feedbacks.length}
                onClick={() =>
                  download(
                    `myrte-retours-${stamp}.md`,
                    feedbackToMarkdown(feedbacks),
                    'text/markdown;charset=utf-8',
                  )
                }
              >
                <DownloadIcon className="ic" size={16} /> Markdown
              </button>
            </div>
          </header>
          {note ? (
            <p className="note ok" role="status">
              {note}
            </p>
          ) : null}
          <p className="hint rv">
            En local, chaque retour s’ajoute dans <code>.local-feedback/retours.json</code>. En
            ligne, importe ici l’export CSV Netlify du formulaire « myrte-feedback ».
          </p>

          <ul className="kpirow rv" style={{ ['--i' as string]: 1 }}>
            <li className="glass">
              <b className="num">{feedbacks.length}</b>
              <span>total des retours</span>
            </li>
            <li className="glass">
              <b className="num">{bugCount}</b>
              <span>bugs signalés</span>
            </li>
            <li className="glass">
              <b className="num">{ideaCount}</b>
              <span>idées proposées</span>
            </li>
            <li className="glass">
              <b className="num">{criticalCount}</b>
              <span>bloquants ou gênants</span>
            </li>
          </ul>

          <section className="glass pad rv table-wrap" aria-labelledby="fbt">
            <div className="fb-bar-head">
              <h2 className="h2" id="fbt">
                Tickets de terrain
              </h2>
              <ChoiceChips
                label="Filtrer par type"
                value={fbFilter}
                onChange={(v) => setFbFilter((v as 'all' | FeedbackKind) ?? 'all')}
                options={[
                  { id: 'all', label: `Tous (${feedbacks.length})` },
                  {
                    id: 'bug',
                    label: `Bugs (${bugCount})`,
                    icon: <BugIcon className="ic" size={16} />,
                  },
                  {
                    id: 'idea',
                    label: `Idées (${ideaCount})`,
                    icon: <LightbulbIcon className="ic" size={16} />,
                  },
                ]}
              />
            </div>
            {visibleFeedbacks.length ? (
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">Type</th>
                    <th scope="col">Gravité</th>
                    <th scope="col">Écran → Élément</th>
                    <th scope="col">Message</th>
                    <th scope="col">Auteur · Support</th>
                    <th scope="col">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleFeedbacks.map((fb) => (
                    <tr key={fb.id}>
                      <td>
                        <span
                          className={`tag ${fb.feedback_type === 'bug' ? 'st-cancelled' : 'st-planb'}`}
                        >
                          {fb.feedback_type === 'bug' ? 'Bug' : 'Idée'}
                        </span>
                      </td>
                      <td>{fb.severity}</td>
                      <td>
                        <small>{fb.target_breadcrumb}</small>
                      </td>
                      <td className="fb-msg-cell">
                        {fb.title ? <b className="block">{fb.title}</b> : null}
                        <span>{fb.description}</span>
                      </td>
                      <td>
                        {fb.tester_name || 'Anonyme'}
                        <small className="muted block">{fb.viewport_mode}</small>
                      </td>
                      <td className="num">{new Date(fb.createdAt).toLocaleDateString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="hint">
                Ouvre le bouton orange « Bug ou idée ? » en haut d’un écran pour tester l’envoi.
              </p>
            )}
          </section>
        </>
      ) : (
        <>
          <header className="head rv">
            <div>
              <p className="lead">
                Adresses collectées avec accord explicite (vitrine et fin de test)
              </p>
              <h1 className="h1">
                {waitlist.length
                  ? `${waitlist.length} inscrit(s) à la bêta`
                  : 'Aucune adresse pour l’instant'}
              </h1>
            </div>
            <div className="row-actions">
              <label className="btn soft">
                Importer CSV Netlify
                <input
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  multiple
                  className="sr-only"
                  onChange={(e) => void onImportWaitlist(e)}
                />
              </label>
              <button
                type="button"
                className="btn now"
                disabled={!waitlist.length}
                onClick={() =>
                  download(
                    `myrte-liste-attente-${stamp}.csv`,
                    waitlistToCsv(waitlist),
                    'text/csv;charset=utf-8',
                  )
                }
              >
                <DownloadIcon className="ic" size={16} /> Exporter CSV bêta
              </button>
            </div>
          </header>
          {note ? (
            <p className="note ok" role="status">
              {note}
            </p>
          ) : null}
          <p className="hint rv">
            Déduplication automatique entre le formulaire « myrte-waitlist » de la vitrine et les
            testeurs ayant coché le recontact à la fin des missions. Supprimer après l’ouverture de
            la bêta.
          </p>

          <ul className="kpirow rv" style={{ ['--i' as string]: 1 }}>
            <li className="glass">
              <b className="num">{waitlist.length}</b>
              <span>adresses uniques</span>
            </li>
            <li className="glass">
              <b className="num">
                {waitlist.filter((w) => w.source === 'vitrine' || w.source === 'local').length}
              </b>
              <span>depuis la vitrine</span>
            </li>
            <li className="glass">
              <b className="num">{waitlist.filter((w) => w.source === 'missions').length}</b>
              <span>depuis les missions</span>
            </li>
          </ul>

          <section className="glass pad rv table-wrap" aria-labelledby="wlt">
            <h2 className="h2" id="wlt">
              Liste d’attente bêta
            </h2>
            {waitlist.length ? (
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">E-mail</th>
                    <th scope="col">Source</th>
                    <th scope="col">Consentement</th>
                    <th scope="col">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {waitlist.map((w) => (
                    <tr key={w.id}>
                      <th scope="row">{w.email}</th>
                      <td>
                        {w.source === 'missions'
                          ? 'Missions'
                          : w.source === 'netlify-csv'
                            ? 'Netlify CSV'
                            : w.source === 'local'
                              ? 'Vitrine (local)'
                              : 'Vitrine'}
                      </td>
                      <td>
                        <span className="tag st-done">Explicite</span>
                      </td>
                      <td className="num">{new Date(w.createdAt).toLocaleDateString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="hint">
                Aucune inscription enregistrée. Remplis « Être prévenu de la bêta » en bas de la
                vitrine ou importe l’export CSV Netlify.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function SessionDetail({ s }: { s: TestSession }): JSX.Element {
  return (
    <section className="glass pad table-wrap fade" aria-labelledby="td">
      <h2 className="h2" id="td">
        {s.tester.firstName} · {s.id}
      </h2>
      <p className="hint">
        Débuté le {new Date(s.startedAt).toLocaleString('fr-FR')} · {s.device.type} {s.device.width}
        ×{s.device.height}
        {s.device.standalone ? ' · appli installée' : ''}
      </p>
      <table className="tbl">
        <thead>
          <tr>
            <th scope="col">Mission</th>
            <th scope="col">Résultat</th>
            <th scope="col">Temps</th>
            <th scope="col">1er geste</th>
            <th scope="col">Gestes</th>
            <th scope="col">Facilité</th>
            <th scope="col">Parcours</th>
          </tr>
        </thead>
        <tbody>
          {s.missions.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.title}</th>
              <td>
                <span className={`tag ${r.success ? 'st-done' : 'st-cancelled'}`}>
                  {r.success ? 'Réussie' : 'Abandon'}
                </span>
                {r.hintUsed ? <small className="muted block">avec indice</small> : null}
              </td>
              <td className="num">{formatClock(r.seconds * 1000)}</td>
              <td className="num">
                {r.firstActionSeconds === null ? '—' : `${r.firstActionSeconds} s`}
              </td>
              <td className="num">
                {r.clicks}
                {r.deadClicks ? (
                  <small className="muted block">{r.deadClicks} inerte(s)</small>
                ) : null}
              </td>
              <td className="num">{r.seq ?? '—'}</td>
              <td>
                <small>{r.screens.join(' › ') || '—'}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.final ? (
        <dl className="t-answers">
          <dt>Ce qui a plu</dt>
          <dd>{s.final.liked || '—'}</dd>
          <dt>Ce qui a gêné</dt>
          <dd>{s.final.disliked || '—'}</dd>
          <dt>Autre</dt>
          <dd>{s.final.comment || '—'}</dd>
          <dt>Champs jugés clairs</dt>
          <dd>
            {s.final.fields?.length
              ? `${clarityRate(s.final.fields) ?? '—'} % · ${s.final.fields
                  .map((f) => `${f.field} : ${f.clarity}${f.touched ? '' : ' (non essayé)'}`)
                  .join(', ')}`
              : '—'}
          </dd>
          <dt>Repères trouvés</dt>
          <dd>
            {s.final.findability?.length
              ? `${findabilityRate(s.final.findability) ?? '—'} % · ${s.final.findability
                  .map(
                    (f) =>
                      `${f.task} → ${f.answer}${f.correct ? ' (bon)' : ` (attendu : ${f.expected})`}`,
                  )
                  .join(' ; ')}`
              : '—'}
          </dd>
        </dl>
      ) : null}
      <details className="more">
        <summary>Journal complet ({s.log.length} entrées)</summary>
        <ol className="timeline">
          {s.log.map((e, i) => (
            <li key={i} className={`k-${e.kind.replace('.', '-')}`}>
              <span className="num muted">{formatClock(e.t)}</span>
              <b>{KIND[e.kind]}</b>
              <span>
                {e.what}
                {e.where ? <small className="muted"> · {e.where}</small> : null}
              </span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
