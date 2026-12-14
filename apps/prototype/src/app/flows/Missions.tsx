/* Missions de test : test d'utilisabilité par tâches, non modéré, à distance.
   Chaque mission se valide toute seule quand l'action est faite dans l'appli ;
   on mesure la réussite, le temps, et la facilité perçue (SEQ, 1 à 7 ; Sauro et Dumas, 2009).
   À la fin : UMUX-Lite (2 questions ; Lewis et al., 2013) et e-mail facultatif pour la bêta. */
import { useEffect, useRef, useState, type JSX } from 'react';
import { CheckIcon, ChevronDownIcon, FlagTaskIcon, ScalePicker } from '@myrte/ui';
import { useMyrte, type AppEvent } from '../model';

interface Mission {
  id: string;
  title: string;
  hint: string;
  done: (e: AppEvent, d?: string) => boolean;
}
export const MISSIONS: readonly Mission[] = [
  {
    id: 'account',
    title: 'Crée ton compte.',
    hint: 'Le bouton « Tester Myrte » est sur la page d’accueil.',
    done: (e) => e === 'onboarding.done',
  },
  {
    id: 'planb',
    title: 'Ce soir, le travail déborde : prends ton Plan B.',
    hint: 'Regarde sous la séance du jour.',
    done: (e) => e === 'session.planb',
  },
  {
    id: 'done',
    title: 'Tu as fait ton Plan B : note-le.',
    hint: 'Un seul geste suffit.',
    done: (e) => e === 'session.done',
  },
  {
    id: 'sos',
    title: 'Coup de mou : préviens tes amis proches.',
    hint: 'C’est accessible depuis tous les écrans.',
    done: (e) => e === 'sos.sent',
  },
  {
    id: 'sankey',
    title: 'Dans ton bilan, affiche les séances sauvées par le Plan B.',
    hint: 'Le schéma « Du prévu au réel » se touche.',
    done: (e, d) => e === 'sankey.filter' && d === 'plan_b_rescheduled',
  },
  {
    id: 'encourage',
    title: 'Un proche a un coup de mou : envoie-lui un mot.',
    hint: 'Sur l’écran du jour ou dans le Cercle.',
    done: (e) => e === 'sos.reply',
  },
  {
    id: 'logout',
    title: 'Déconnecte-toi, puis reconnecte-toi.',
    hint: 'Tout se passe dans ton profil.',
    done: (e) => e === 'auth.signin',
  },
  {
    id: 'feedback',
    title: 'Signale un bug ou une idée, même petite.',
    hint: 'Le bouton orange en haut.',
    done: (e) => e === 'feedback.sent',
  },
];

interface Result {
  id: string;
  success: boolean;
  seconds: number;
  seq?: number;
}
interface MissionState {
  index: number;
  startedAt: number;
  results: Result[];
  phase: 'intro' | 'doing' | 'rate' | 'final' | 'sent';
}
const KEY = 'myrte.maquette.missions.v1';
const load = (): MissionState => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as MissionState | null;
    if (s && typeof s.index === 'number') return s;
  } catch {
    /* rien */
  }
  return { index: 0, startedAt: Date.now(), results: [], phase: 'intro' };
};

export function MissionsPanel(): JSX.Element | null {
  const { ui, onEvent, setUi, nm } = useMyrte();
  const [st, setSt] = useState<MissionState>(load);
  const [open, setOpen] = useState(true);
  const stRef = useRef(st);
  stRef.current = st;
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(st)), [st]);
  useEffect(
    () =>
      onEvent((e, d) => {
        const cur = stRef.current;
        const m = MISSIONS[cur.index];
        if (cur.phase !== 'doing' || !m || !m.done(e, d)) return;
        setSt({
          ...cur,
          phase: 'rate',
          results: [
            ...cur.results,
            { id: m.id, success: true, seconds: Math.round((Date.now() - cur.startedAt) / 1000) },
          ],
        });
        setOpen(true);
      }),
    [onEvent],
  );
  if (!ui.missions) return null;
  const m = MISSIONS[st.index];
  /* Pendant une mission, le panneau se replie : la consigne reste lisible dans la barre, l'écran reste libre. */
  const nextMission = (): void => {
    const last = st.index + 1 >= MISSIONS.length;
    setSt((s) =>
      s.index + 1 >= MISSIONS.length
        ? { ...s, phase: 'final' }
        : { ...s, index: s.index + 1, startedAt: Date.now(), phase: 'doing' },
    );
    setOpen(last);
  };
  const giveUp = (): void => {
    if (!m) return;
    setSt((s) => ({
      ...s,
      phase: 'rate',
      results: [
        ...s.results,
        { id: m.id, success: false, seconds: Math.round((Date.now() - s.startedAt) / 1000) },
      ],
    }));
  };
  const rate = (v: number): void => {
    setSt((s) => ({
      ...s,
      results: s.results.map((r, i) => (i === s.results.length - 1 ? { ...r, seq: v } : r)),
    }));
    window.setTimeout(nextMission, 420);
  };

  return (
    <aside
      className={`missions glass${open ? ' open' : ''}`}
      data-feedback-ignore="true"
      aria-label="Missions de test"
      aria-live="polite"
    >
      <button type="button" className="m-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <FlagTaskIcon className="ic" size={18} />
        <span className="m-title">
          <small>
            {st.phase === 'final' || st.phase === 'sent'
              ? 'Missions terminées'
              : `Mission ${st.index + 1} sur ${MISSIONS.length}`}
          </small>
          {st.phase === 'doing' && m && !open ? <b>{m.title}</b> : null}
        </span>
        <span className="m-bar" aria-hidden="true">
          <i style={{ width: `${(st.results.length / MISSIONS.length) * 100}%` }} />
        </span>
        <ChevronDownIcon className="ic chev" size={18} />
      </button>
      {open ? (
        <div className="m-body fade" key={`${st.index}-${st.phase}`}>
          {st.phase === 'intro' ? (
            <>
              <p className="h3">Merci de tester Myrte !</p>
              <p className="small">
                8 petites missions, 10 minutes. Fais comme tu le sentirais, sans aide : c’est
                l’appli qui est testée, pas toi. Bloqué ? « Je n’y arrive pas » est une réponse
                utile.
              </p>
              <button
                type="button"
                className="btn now wide"
                onClick={() => {
                  setSt({ ...st, phase: 'doing', startedAt: Date.now() });
                  setOpen(false);
                }}
              >
                Commencer
              </button>
            </>
          ) : st.phase === 'doing' && m ? (
            <>
              <p className="h3">{m.title}</p>
              {st.index === 1 ? (
                <p className="small muted">
                  Tu es maintenant {nm('Axel')}, qui utilise Myrte depuis 3 semaines.
                </p>
              ) : null}
              <details className="more">
                <summary>
                  <ChevronDownIcon className="ic" size={16} /> Un indice
                </summary>
                <div>
                  <p className="small">{m.hint}</p>
                </div>
              </details>
              <button type="button" className="link" onClick={giveUp}>
                Je n’y arrive pas, passer
              </button>
            </>
          ) : st.phase === 'rate' ? (
            <>
              <p className="h3">
                {st.results.at(-1)?.success ? (
                  <>
                    <CheckIcon className="ic inline" size={18} /> Réussi !
                  </>
                ) : (
                  'Noté, merci.'
                )}{' '}
                C’était facile ?
              </p>
              <ScalePicker
                min={1}
                max={7}
                value={null}
                onChange={rate}
                label="Facilité de la mission, de 1 à 7"
                lowLabel="Très difficile"
                highLabel="Très facile"
              />
            </>
          ) : st.phase === 'final' ? (
            <FinalForm results={st.results} onSent={() => setSt({ ...st, phase: 'sent' })} />
          ) : (
            <>
              <p className="h3">Merci, c’est envoyé.</p>
              <p className="small">
                Tu peux continuer à explorer librement, et signaler ce que tu veux avec « Bug ou
                idée ? ».
              </p>
              <button
                type="button"
                className="btn soft wide"
                onClick={() => setUi({ missions: false })}
              >
                Fermer les missions
              </button>
            </>
          )}
        </div>
      ) : null}
    </aside>
  );
}

function FinalForm({ results, onSent }: { results: Result[]; onSent: () => void }): JSX.Element {
  const { ui } = useMyrte();
  const [u1, setU1] = useState<number | null>(null);
  const [u2, setU2] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const send = async (): Promise<void> => {
    const fields: Record<string, string> = {
      'form-name': 'myrte-missions',
      'bot-field': '',
      results: JSON.stringify(results),
      success_count: String(results.filter((r) => r.success).length),
      umux_needs: String(u1 ?? ''),
      umux_easy: String(u2 ?? ''),
      comment: comment.trim().slice(0, 800),
      email: consent ? email.trim() : '',
      recontact_consent: consent ? 'oui' : 'non',
      device: ui.viewport === 'phone' || innerWidth < 900 ? 'téléphone' : 'ordinateur',
      edition: ui.edition,
    };
    try {
      localStorage.setItem(
        'myrte.maquette.missions.result',
        JSON.stringify({ ...fields, at: new Date().toISOString() }),
      );
      if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
        await fetch('/__forms.html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(fields).toString(),
        });
      }
    } catch {
      /* gardé en local */
    }
    onSent();
  };
  const ok = u1 !== null && u2 !== null && (!consent || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  return (
    <>
      <p className="h3">Deux dernières questions</p>
      <p className="small">Myrte répond à ce dont j’ai besoin.</p>
      <ScalePicker
        min={1}
        max={7}
        value={u1}
        onChange={setU1}
        label="Myrte répond à mes besoins"
        lowLabel="Pas du tout d’accord"
        highLabel="Tout à fait d’accord"
      />
      <p className="small">Myrte est facile à utiliser.</p>
      <ScalePicker
        min={1}
        max={7}
        value={u2}
        onChange={setU2}
        label="Myrte est facile à utiliser"
        lowLabel="Pas du tout d’accord"
        highLabel="Tout à fait d’accord"
      />
      <label className="field">
        <span className="small">Un mot de plus ? (facultatif)</span>
        <textarea
          className="input"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={800}
        />
      </label>
      <label className="check small">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          Je veux être prévenu de la bêta (mon e-mail sert uniquement à ça, puis il est supprimé).
        </span>
      </label>
      {consent ? (
        <label className="field">
          <span className="small">E-mail</span>
          <input
            className="input"
            type="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
      ) : null}
      <button type="button" className="btn now wide" disabled={!ok} onClick={() => void send()}>
        Envoyer mes réponses
      </button>
    </>
  );
}
