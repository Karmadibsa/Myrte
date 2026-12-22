import { useCallback, useEffect, useState } from 'react';
import {
  ChevronRightIcon,
  EmptyState,
  InlineNotice,
  LoadingState,
  PlusIcon,
  useUndo,
} from '@myrte/ui';
import {
  cancelChallenge,
  leaveChallenge,
  listMyChallenges,
  type ChallengeSummary,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { ChallengeDetail } from './ChallengeDetail';
import { ChallengeForm } from './ChallengeForm';
import { FORMAT_LABELS, localIsoDate, periodLabel } from './challenge-labels';
import { SubView } from './SubView';

type Row = Pick<ChallengeSummary, 'id' | 'format' | 'title' | 'starts_on' | 'ends_on'> & {
  my_status: ChallengeSummary['my_status'] | null;
  cancelled: boolean;
  my_pct: number | null;
};
type View = { kind: 'list' } | { kind: 'new' } | { kind: 'detail'; id: string; title: string };

const FIRST = 5;

/** Les invitations d'abord, puis ce qui est en cours, puis le passé. */
function rank(row: Row, today: string) {
  if (row.cancelled || row.ends_on < today) return 2;
  return row.my_status === 'invited' ? 0 : 1;
}

export function ChallengesTab() {
  const [list, setList] = useState<Row[] | null>(null);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const undo = useUndo();

  const load = useCallback(async () => {
    const today = localIsoDate(new Date());
    const [mine, community] = await Promise.all([
      listMyChallenges(supabase),
      // Les défis ouverts à tous n'arrivent dans « mes défis » qu'une fois rejoints.
      supabase
        .from('challenges')
        .select('id,format,title,starts_on,ends_on')
        .eq('format', 'community')
        .is('cancelled_at', null)
        .gte('ends_on', today),
    ]);
    if (mine.error) {
      setError(socialErrorMessage(mine.error));
      setList((current) => current ?? []);
      return;
    }
    setError(community.error ? socialErrorMessage(community.error) : null);
    const rows = (mine.data ?? []) as Row[];
    const known = new Set(rows.map((row) => row.id));
    const open = (
      (community.data ?? []) as Pick<Row, 'id' | 'format' | 'title' | 'starts_on' | 'ends_on'>[]
    )
      .filter((row) => !known.has(row.id))
      .map((row) => ({ ...row, my_status: null, cancelled: false, my_pct: null }));
    setList([...rows, ...open].sort((a, b) => rank(a, today) - rank(b, today)));
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  /** Droit à l'erreur : le défi disparaît tout de suite, le départ ou l'arrêt n'est envoyé qu'après 5 s. */
  function leave(id: string, stop: boolean) {
    setLeavingId(id);
    setView({ kind: 'list' });
    undo({
      message: stop ? 'Défi arrêté pour tout le monde' : 'Vous avez quitté le défi',
      onUndo: () => setLeavingId(null),
      commit: async () => {
        const { error: err } = await (stop ? cancelChallenge : leaveChallenge)(supabase, id);
        await load();
        setLeavingId(null);
        if (err) setError(socialErrorMessage(err));
      },
    });
  }

  const toList = () => setView({ kind: 'list' });

  if (view.kind === 'new')
    return (
      <SubView back="Défis" onBack={toList} title="Lancer un défi">
        <ChallengeForm
          onCreated={(id) => {
            void load();
            setView(id ? { kind: 'detail', id, title: 'Votre défi' } : { kind: 'list' });
          }}
        />
      </SubView>
    );
  if (view.kind === 'detail') {
    const title = list?.find((row) => row.id === view.id)?.title ?? view.title;
    return (
      <SubView key={view.id} back="Défis" onBack={toList} title={title}>
        <ChallengeDetail
          id={view.id}
          onChanged={() => void load()}
          onLeft={() => {
            void load();
            toList();
          }}
          onLeave={() => leave(view.id, false)}
          onStop={() => leave(view.id, true)}
        />
      </SubView>
    );
  }

  const visible = list?.filter((row) => row.id !== leavingId) ?? null;
  const shown = showAll ? visible : visible?.slice(0, FIRST);
  return (
    <div className="ak-stack">
      <button type="button" className="btn soft" onClick={() => setView({ kind: 'new' })}>
        <PlusIcon />
        Lancer un défi
      </button>
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {visible === null ? <LoadingState label="Chargement des défis" lines={2} /> : null}
      {visible?.length === 0 && !error ? (
        <EmptyState title="Aucun défi en cours">
          Lancez un défi entre amis : chacun est mesuré à son propre contrat.
        </EmptyState>
      ) : null}
      {shown && shown.length > 0 ? (
        <ul className="ak-list">
          {shown.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="ak-row"
                onClick={() => setView({ kind: 'detail', id: row.id, title: row.title })}
              >
                <span>
                  <strong>{row.title}</strong>
                  <small>
                    {FORMAT_LABELS[row.format]}
                    {row.cancelled ? ' · annulé' : ''}
                    {row.my_status === null ? ' · ouvert à tous' : ''}
                  </small>
                  <small>{periodLabel(row.starts_on, row.ends_on)}</small>
                </span>
                {row.my_status === 'invited' && !row.cancelled ? (
                  <b className="ak-tag">Invitation</b>
                ) : row.my_pct !== null ? (
                  <b className="cf-num">{row.my_pct} %</b>
                ) : null}
                <ChevronRightIcon size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {!showAll && visible && visible.length > FIRST ? (
        <button type="button" className="link ak-aside" onClick={() => setShowAll(true)}>
          {visible.length - FIRST === 1
            ? 'Voir l’autre défi'
            : `Voir les ${visible.length - FIRST} autres défis`}
        </button>
      ) : null}
    </div>
  );
}
