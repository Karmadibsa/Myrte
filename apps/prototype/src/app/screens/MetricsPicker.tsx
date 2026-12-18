/* Personnalisation des repères du Bilan : la personne choisit jusqu'à 4 repères.
   Par défaut, ils suivent ses objectifs (régularité, distance, cap, repère sur 10…). */
import { useCallback, useMemo, useState, type JSX } from 'react';
import { ActionButton, BerryIcon, FormGroup, OptionChecklist, Sheet, SlidersIcon } from '@myrte/ui';
import {
  computeMetric,
  defaultMetricIds,
  MAX_METRICS,
  METRIC_CATALOG,
  sanitizeMetricIds,
  type MetricId,
} from '../../analytics/dashboard-metrics';
import type { GoalRecord, SessionRecord } from '../../data/cercle-axel-seed';
import { useMyrte } from '../model';

const key = (edition: string, persona: string): string =>
  `myrte.maquette.metrics.v1.${edition}.${persona}`;

function load(k: string): MetricId[] | null {
  try {
    return sanitizeMetricIds(JSON.parse(window.localStorage.getItem(k) ?? 'null'));
  } catch {
    return null;
  }
}

/** Repères choisis (ou, à défaut, ceux que suggèrent les objectifs). */
export function useMetricPrefs(goals: readonly GoalRecord[]): {
  ids: MetricId[];
  custom: boolean;
  save: (ids: MetricId[]) => void;
  reset: () => void;
} {
  const { ui, persona } = useMyrte();
  const k = key(ui.edition, persona);
  const [saved, setSaved] = useState<MetricId[] | null>(() => load(k));
  const [lastKey, setLastKey] = useState(k);
  if (lastKey !== k) {
    setLastKey(k);
    setSaved(load(k));
  }
  const suggested = useMemo(() => defaultMetricIds(goals), [goals]);
  const save = useCallback(
    (ids: MetricId[]) => {
      setSaved(ids);
      try {
        window.localStorage.setItem(k, JSON.stringify(ids));
      } catch {
        /* stockage plein : le choix reste valable jusqu'à la fermeture */
      }
    },
    [k],
  );
  const reset = useCallback(() => {
    setSaved(null);
    try {
      window.localStorage.removeItem(k);
    } catch {
      /* rien à retirer */
    }
  }, [k]);
  return { ids: saved ?? suggested, custom: saved !== null, save, reset };
}

export function MetricsButton({
  ids,
  custom,
  onSave,
  onReset,
}: {
  ids: MetricId[];
  custom: boolean;
  onSave: (ids: MetricId[]) => void;
  onReset: () => void;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<MetricId[]>(ids);
  const { toast } = useMyrte();
  return (
    <>
      <button
        type="button"
        className="btn soft"
        onClick={() => {
          setDraft(ids);
          setOpen(true);
        }}
      >
        <SlidersIcon className="ic" size={16} /> Personnaliser
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        kicker="Bilan"
        title="Mes repères"
        footer={
          <div className="share-actions">
            <ActionButton
              variant="primary"
              size="l"
              disabled={draft.length === 0}
              onClick={() => {
                onSave(draft);
                setOpen(false);
                toast('Repères mis à jour.');
              }}
            >
              Enregistrer
            </ActionButton>
            {custom ? (
              <ActionButton
                variant="secondary"
                size="l"
                onClick={() => {
                  onReset();
                  setOpen(false);
                  toast('Repères choisis d’après tes objectifs.');
                }}
              >
                Revenir au choix automatique
              </ActionButton>
            ) : null}
          </div>
        }
      >
        <p className="lead">
          Choisis jusqu’à {MAX_METRICS} repères à mettre en avant. Sans choix de ta part, Myrte
          retient ceux qui suivent tes objectifs.
        </p>
        <FormGroup
          footer={`${draft.length} sur ${MAX_METRICS} choisis. Retire-en un pour en changer.`}
        >
          <OptionChecklist
            label="Repères du Bilan"
            options={METRIC_CATALOG.map((m) => ({ id: m.id, label: m.label, hint: m.hint }))}
            value={draft}
            onChange={(next) => {
              if (next.length > MAX_METRICS) {
                toast(`${MAX_METRICS} repères au maximum.`);
                return;
              }
              setDraft(next);
            }}
          />
        </FormGroup>
      </Sheet>
    </>
  );
}

/** Les repères choisis, en cartes <li> (à placer dans la liste des repères du Bilan). */
export function MetricItems({
  ids,
  sessions,
  goals,
  regularityPct,
  savedCount,
}: {
  ids: readonly MetricId[];
  sessions: readonly SessionRecord[];
  goals: readonly GoalRecord[];
  regularityPct: number | null;
  savedCount: number;
}): JSX.Element {
  return (
    <>
      {ids.map((id) => {
        const m = computeMetric(id, { sessions, goals, regularityPct, savedCount });
        return (
          <li key={id} className={`glass${m.planB ? ' planb' : ''}`}>
            <b className="num">
              {m.planB ? <BerryIcon size={20} /> : null}
              {m.value}
            </b>
            <span>{m.label}</span>
          </li>
        );
      })}
    </>
  );
}
