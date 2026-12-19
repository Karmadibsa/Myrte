import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BODY_METRICS_NOTICE_VERSION,
  deleteMyWeight,
  getMyBodyMetrics,
  grantMyBodyMetricsConsent,
  recordMyWeight,
  withdrawMyBodyMetricsConsent,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { parseBodyMetricsState, parseWeightInput, type BodyMetricsState } from './read-contract';

const FAIL = 'L’action n’a pas pu être enregistrée. Réessayez dans un instant.';

/**
 * Suivi du poids : donnée de santé (art. 9 RGPD). Le texte `body-metrics-v1` est
 * un PROJET à valider par Axel avant toute exposition à un testeur.
 */
export function BodyMetricsPanel({ onChange }: { onChange?: (s: BodyMetricsState) => void }) {
  const [state, setState] = useState<BodyMetricsState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kg, setKg] = useState('');
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const apply = useCallback(
    (data: unknown): boolean => {
      const parsed = parseBodyMetricsState(data);
      if (!parsed) return false;
      setState(parsed);
      onChange?.(parsed);
      return true;
    },
    [onChange],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const r = await getMyBodyMetrics(supabase);
        if (!active) return;
        if (r.error || !apply(r.data)) setLoadError(true);
      } catch {
        if (active) setLoadError(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [apply]);

  async function run(call: () => PromiseLike<{ data: unknown; error: unknown }>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await call();
      if (r.error || !apply(r.data)) setError(FAIL);
      else return true;
    } catch {
      setError(FAIL);
    } finally {
      setBusy(false);
    }
    return false;
  }

  if (loadError)
    return <p role="alert">Votre suivi du poids n’a pas pu être chargé. Rechargez la page.</p>;
  if (!state) return <p role="status">Chargement…</p>;

  if (!state.consent) {
    return (
      <section aria-labelledby="bm-consent-title" className="myrte-card myrte-card--pad-md">
        <h2 id="bm-consent-title">Suivre mon poids, en privé</h2>
        <p>C’est facultatif. Vous pouvez utiliser Myrte et participer à l’étude sans cela.</p>
        <ul>
          <li>
            <b>Ce que nous gardons :</b> le poids que vous saisissez (en kg) et la date. Rien
            d’autre : pas de tour de taille, pas de mensurations.
          </li>
          <li>
            <b>Qui le voit :</b> vous seul·e. Il n’est jamais partagé avec le Cercle, n’apparaît ni
            dans l’espace chercheur ni dans l’export de recherche.
          </li>
          <li>
            <b>Pourquoi :</b> afficher votre courbe dans le Bilan, si vous avez un objectif lié au
            poids.
          </li>
          <li>
            <b>Votre contrôle :</b> vous supprimez une mesure en un clic. Si vous retirez votre
            consentement, toutes vos mesures sont supprimées tout de suite. Refuser ne change rien
            au reste de l’appli.
          </li>
        </ul>
        <p>
          Le poids est une donnée de santé : nous ne la traitons qu’avec votre accord explicite
          (RGPD, art. 9.2.a). Questions : mail@axel-momper.fr.
        </p>
        {error ? <p role="alert">{error}</p> : null}
        <button
          type="button"
          className="btn now"
          disabled={busy}
          onClick={() => void run(() => grantMyBodyMetricsConsent(supabase))}
        >
          J’accepte de suivre mon poids
        </button>
        <p className="hint">Version du texte : {BODY_METRICS_NOTICE_VERSION}</p>
      </section>
    );
  }

  const latest = state.entries.at(-1);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const value = parseWeightInput(kg);
    if (value === null) {
      setError('Indiquez un poids entre 20 et 500 kg.');
      return;
    }
    if (await run(() => recordMyWeight(supabase, value))) setKg('');
  }

  return (
    <section aria-labelledby="bm-title" className="myrte-card myrte-card--pad-md">
      <h2 id="bm-title">Mon poids (privé)</h2>
      <p>Visible par vous seul·e. Jamais partagé, jamais dans l’export de recherche.</p>
      <form onSubmit={(e) => void onSubmit(e)}>
        <label>
          Poids du jour (kg){' '}
          <input
            inputMode="decimal"
            autoComplete="off"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
          />
        </label>{' '}
        <button type="submit" disabled={busy}>
          Enregistrer
        </button>
      </form>
      {error ? <p role="alert">{error}</p> : null}
      {latest ? (
        <p>
          Dernière mesure :{' '}
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{latest.value}</span> kg le{' '}
          {latest.recorded_on}.
        </p>
      ) : (
        <p>Aucune mesure pour l’instant.</p>
      )}
      <ul>
        {[...state.entries].reverse().map((e) => (
          <li key={e.recorded_on}>
            {e.recorded_on} · {e.value} kg{' '}
            <button
              type="button"
              disabled={busy}
              aria-label={`Supprimer la mesure du ${e.recorded_on}`}
              onClick={() => void run(() => deleteMyWeight(supabase, e.recorded_on))}
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>
      <h3>Retirer mon consentement</h3>
      {confirmWithdraw ? (
        <p>
          Toutes tes mesures seront supprimées, sans retour possible.{' '}
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(() => withdrawMyBodyMetricsConsent(supabase)).then(() =>
                setConfirmWithdraw(false),
              )
            }
          >
            Retirer et tout supprimer
          </button>{' '}
          <button type="button" onClick={() => setConfirmWithdraw(false)}>
            Annuler
          </button>
        </p>
      ) : (
        <button type="button" onClick={() => setConfirmWithdraw(true)}>
          Retirer mon consentement
        </button>
      )}
    </section>
  );
}
