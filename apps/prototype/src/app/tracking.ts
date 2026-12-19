/* Suivi des sessions de test (test d'utilisabilité par tâches, non modéré).
   Module pur : aucune dépendance au DOM, testable.
   Ce qu'on enregistre : les gestes (élément touché, jamais le texte tapé), les événements de
   l'appli, les écrans, les temps, les indices et les abandons. Ce qu'on n'enregistre jamais :
   le contenu saisi dans les champs, les mots de passe, la position. */

export type TrackKind =
  | 'start'
  | 'mission.start'
  | 'mission.success'
  | 'mission.giveup'
  | 'mission.rated'
  | 'hint'
  | 'click'
  | 'dead-click'
  | 'event'
  | 'screen'
  | 'hidden'
  | 'visible'
  | 'error'
  | 'finish';

export interface TrackEntry {
  /** Millisecondes depuis le début de la session. */
  t: number;
  kind: TrackKind;
  /** Mission en cours au moment du geste (identifiant), ou null hors mission. */
  mission: string | null;
  what: string;
  where?: string | undefined;
}

export interface MissionResult {
  id: string;
  title: string;
  success: boolean;
  seconds: number;
  /** Délai avant le premier geste dans l'appli, en secondes. */
  firstActionSeconds: number | null;
  clicks: number;
  deadClicks: number;
  hintUsed: boolean;
  /** Facilité perçue (SEQ, 1 à 7). */
  seq: number | null;
  /** Écrans traversés pendant la mission, dans l'ordre. */
  screens: string[];
}

export interface Tester {
  firstName: string;
  email: string;
  /** Consentement à l'enregistrement des gestes pour le mémoire (obligatoire pour démarrer). */
  researchConsent: boolean;
  /** Accord pour être recontacté (bêta, entretien). */
  recontactConsent: boolean;
}

/** Clarté perçue d'un type de champ du design system (étape « Les champs » du formulaire final). */
export type Clarity = 'clear' | 'unsure' | 'confusing' | 'skipped';

export interface FieldClarity {
  /** Identifiant du champ essayé (ex. `option_list`). */
  field: string;
  clarity: Clarity;
  /** Le testeur a réellement manipulé le champ d'exemple avant de répondre. */
  touched: boolean;
}

/** « Où irais-tu pour… ? » : l'onglet cité est comparé à l'onglet attendu. */
export interface FindAnswer {
  task: string;
  answer: string;
  expected: string;
  correct: boolean;
}

export interface FinalAnswers {
  umuxNeeds: number;
  umuxEasy: number;
  liked: string;
  disliked: string;
  comment: string;
  fields?: FieldClarity[];
  findability?: FindAnswer[];
}

/** Part de champs jugés clairs parmi ceux qui ont été essayés, en pourcentage (null sans réponse). */
export function clarityRate(fields: readonly FieldClarity[] | undefined): number | null {
  const answered = (fields ?? []).filter((f) => f.clarity !== 'skipped');
  if (answered.length === 0) return null;
  return Math.round((100 * answered.filter((f) => f.clarity === 'clear').length) / answered.length);
}

/** Part de bonnes réponses aux questions de navigation, en pourcentage (null sans réponse). */
export function findabilityRate(found: readonly FindAnswer[] | undefined): number | null {
  if (!found || found.length === 0) return null;
  return Math.round((100 * found.filter((f) => f.correct).length) / found.length);
}

/** Test guidé (missions) ou exploration libre ; « libre puis guidé » si le testeur bascule. */
export type TestMode = 'guidé' | 'libre' | 'libre puis guidé';

export interface TestSession {
  id: string;
  version: 1;
  mode?: TestMode;
  startedAt: string;
  finishedAt: string | null;
  status: 'en cours' | 'terminée' | 'abandonnée';
  edition: string;
  device: { type: 'téléphone' | 'ordinateur'; width: number; height: number; standalone: boolean };
  tester: Tester;
  missions: MissionResult[];
  final: FinalAnswers | null;
  log: TrackEntry[];
}

/** Au-delà, les plus vieux clics sont résumés pour garder un envoi léger. */
export const LOG_CAP = 600;

export function newSessionId(now = Date.now(), rand = Math.random): string {
  return `T-${now.toString(36).toUpperCase()}-${Math.floor(rand() * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0')}`;
}

export function createSession(input: {
  tester: Tester;
  edition: string;
  device: TestSession['device'];
  now?: number;
  id?: string;
  mode?: TestMode;
}): TestSession {
  const now = input.now ?? Date.now();
  return {
    id: input.id ?? newSessionId(now),
    version: 1,
    mode: input.mode ?? 'guidé',
    startedAt: new Date(now).toISOString(),
    finishedAt: null,
    status: 'en cours',
    edition: input.edition,
    device: input.device,
    tester: input.tester,
    missions: [],
    final: null,
    log: [{ t: 0, kind: 'start', mission: null, what: 'Session démarrée' }],
  };
}

export function elapsed(session: TestSession, now = Date.now()): number {
  return Math.max(0, now - Date.parse(session.startedAt));
}

export function addEntry(
  session: TestSession,
  entry: Omit<TrackEntry, 't'>,
  now = Date.now(),
): TestSession {
  const log = [...session.log, { ...entry, t: elapsed(session, now) }];
  if (log.length <= LOG_CAP) return { ...session, log };
  /* On garde le début et la fin : on retire les clics les plus anciens après le démarrage. */
  const idx = log.findIndex((e, i) => i > 0 && (e.kind === 'click' || e.kind === 'event'));
  if (idx > 0) log.splice(idx, 1);
  else log.splice(1, 1);
  return { ...session, log };
}

/** Résultat d'une mission calculé depuis le journal, entre son début et maintenant. */
export function closeMission(
  session: TestSession,
  mission: { id: string; title: string },
  success: boolean,
  now = Date.now(),
): MissionResult {
  const startIdx = session.log.findLastIndex(
    (e) => e.kind === 'mission.start' && e.mission === mission.id,
  );
  const slice = startIdx >= 0 ? session.log.slice(startIdx) : [];
  const t0 = slice[0]?.t ?? elapsed(session, now);
  const t1 = elapsed(session, now);
  const gestures = slice.filter((e) => e.kind === 'click' || e.kind === 'dead-click');
  const screens: string[] = [];
  for (const e of slice) {
    if (e.kind === 'screen' && screens.at(-1) !== e.what) screens.push(e.what);
  }
  return {
    id: mission.id,
    title: mission.title,
    success,
    seconds: Math.round((t1 - t0) / 1000),
    firstActionSeconds: gestures[0] ? Math.round((gestures[0].t - t0) / 1000) : null,
    clicks: gestures.length,
    deadClicks: gestures.filter((e) => e.kind === 'dead-click').length,
    hintUsed: slice.some((e) => e.kind === 'hint'),
    seq: null,
    screens,
  };
}

/** Score UMUX-Lite sur 100 (Lewis et al., 2013) à partir de deux items sur 7. */
export function umuxLite(needs: number, easy: number): number {
  return Math.round((((needs - 1 + (easy - 1)) / 12) * 100 + Number.EPSILON) * 10) / 10;
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
function mean(values: number[]): number | null {
  if (!values.length) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

export interface MissionStats {
  id: string;
  title: string;
  attempts: number;
  successRate: number | null;
  medianSeconds: number | null;
  meanSeq: number | null;
  hintRate: number | null;
  meanDeadClicks: number | null;
}

export function missionStats(
  sessions: readonly TestSession[],
  missions: readonly { id: string; title: string }[],
): MissionStats[] {
  return missions.map((m) => {
    const rs = sessions.flatMap((s) => s.missions.filter((r) => r.id === m.id));
    const pct = (n: number): number | null =>
      rs.length ? Math.round((n / rs.length) * 100) : null;
    return {
      id: m.id,
      title: m.title,
      attempts: rs.length,
      successRate: pct(rs.filter((r) => r.success).length),
      medianSeconds: median(rs.map((r) => r.seconds)),
      meanSeq: mean(rs.flatMap((r) => (r.seq === null ? [] : [r.seq]))),
      hintRate: pct(rs.filter((r) => r.hintUsed).length),
      meanDeadClicks: mean(rs.map((r) => r.deadClicks)),
    };
  });
}

export interface SessionSummary {
  successCount: number;
  missionCount: number;
  totalSeconds: number;
  meanSeq: number | null;
  umux: number | null;
}

export function summarize(session: TestSession): SessionSummary {
  const end = session.finishedAt ? Date.parse(session.finishedAt) : null;
  const last = session.log.at(-1)?.t ?? 0;
  return {
    successCount: session.missions.filter((r) => r.success).length,
    missionCount: session.missions.length,
    totalSeconds: Math.round((end !== null ? end - Date.parse(session.startedAt) : last) / 1000),
    meanSeq: mean(session.missions.flatMap((r) => (r.seq === null ? [] : [r.seq]))),
    umux: session.final ? umuxLite(session.final.umuxNeeds, session.final.umuxEasy) : null,
  };
}

function cell(v: string | number | boolean | null): string {
  const s = v === null ? '' : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Une ligne par testeur et par mission : prêt pour un tableur (BOM UTF-8, séparateur `;`). */
export function sessionsToCsv(sessions: readonly TestSession[]): string {
  const header = [
    'Session',
    'Prénom',
    'E-mail',
    'Recontact',
    'Appareil',
    'Mode',
    'Statut',
    'Début',
    'Mission',
    'Réussie',
    'Secondes',
    'Premier_geste_s',
    'Gestes',
    'Zones_inertes',
    'Indice',
    'SEQ',
    'Écrans',
    'UMUX_Lite',
    'Champs_clairs_pct',
    'Reperes_trouves_pct',
    'A_plu',
    'A_gêné',
    'Commentaire',
  ];
  const rows = sessions.flatMap((s) => {
    const sum = summarize(s);
    const base = [
      s.id,
      s.tester.firstName,
      s.tester.email,
      s.tester.recontactConsent,
      s.device.type,
      s.mode ?? 'guidé',
      s.status,
      s.startedAt,
    ];
    const tail = [
      sum.umux,
      clarityRate(s.final?.fields),
      findabilityRate(s.final?.findability),
      s.final?.liked ?? '',
      s.final?.disliked ?? '',
      s.final?.comment ?? '',
    ];
    if (!s.missions.length) return [[...base, '', '', '', '', '', '', '', '', '', ...tail]];
    return s.missions.map((r) => [
      ...base,
      r.id,
      r.success,
      r.seconds,
      r.firstActionSeconds,
      r.clicks,
      r.deadClicks,
      r.hintUsed,
      r.seq,
      r.screens.join(' > '),
      ...tail,
    ]);
  });
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}`;
}

/** Lit un fichier JSON exporté (une session, une liste, ou l'export complet). */
export function parseSessions(text: string): TestSession[] {
  const raw: unknown = JSON.parse(text);
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { sessions?: unknown }).sessions)
      ? (raw as { sessions: unknown[] }).sessions
      : [raw];
  return list.filter(
    (s): s is TestSession =>
      !!s &&
      typeof s === 'object' &&
      typeof (s as TestSession).id === 'string' &&
      Array.isArray((s as TestSession).log) &&
      Array.isArray((s as TestSession).missions),
  );
}

/** Fusionne en gardant, pour un même identifiant, la version la plus avancée. */
export function mergeSessions(a: readonly TestSession[], b: readonly TestSession[]): TestSession[] {
  const byId = new Map<string, TestSession>();
  for (const s of [...a, ...b]) {
    const cur = byId.get(s.id);
    if (!cur || s.log.length >= cur.log.length) byId.set(s.id, s);
  }
  return [...byId.values()].sort((x, y) => y.startedAt.localeCompare(x.startedAt));
}

export function formatClock(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Lecteur CSV (RFC 4180) : guillemets, retours à la ligne dans les cellules ; séparateur deviné. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const sep =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v !== ''));
}

/** Export CSV des soumissions Netlify : chaque ligne porte la session complète (`session_json`). */
export function sessionsFromNetlifyCsv(text: string): TestSession[] {
  const [head, ...rows] = parseCsv(text);
  const col = head?.indexOf('session_json') ?? -1;
  if (col < 0) return [];
  return rows.flatMap((r) => {
    try {
      return parseSessions(r[col] ?? '');
    } catch {
      return [];
    }
  });
}
