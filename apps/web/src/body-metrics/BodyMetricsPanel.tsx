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
      <section aria-labelledby="bm-consent-title" className="ak-card ak-weight-notice">
        <h2 id="bm-consent-title" className="h2">
          Suivre mon poids, en privé
        </h2>
        <p>C’est facultatif. Vous pouvez utiliser Myrte et participer à l’étude sans cela.</p>
        <ul className="ak-points">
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

  const day = (iso: string) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  return (
    <>
      <section aria-labelledby="bm-title" className="ak-card">
        <h2 id="bm-title" className="h3">
          Mon poids (privé)
        </h2>
        {latest ? (
          <p className="ak-goal-figures">
            <strong>{latest.value.toLocaleString('fr-FR')}</strong> kg, le {day(latest.recorded_on)}
          </p>
        ) : (
          <p>Aucune mesure pour l’instant.</p>
        )}
        <form className="ak-form" onSubmit={(e) => void onSubmit(e)}>
          <div className="ak-field">
            <label htmlFor="bm-kg">Poids du jour (kg)</label>
            <input
              id="bm-kg"
              inputMode="decimal"
              autoComplete="off"
              value={kg}
              onChange={(e) => setKg(e.target.value)}
            />
          </div>
          {error ? <p role="alert">{error}</p> : null}
          <button type="submit" className="btn now" disabled={busy}>
            Enregistrer
          </button>
        </form>
        <p className="ak-fine">
          Visible par vous seul·e. Jamais partagé, jamais dans l’export de recherche.
        </p>
      </section>
      {state.entries.length > 0 ? (
        <details className="more-details">
          <summary>Mes mesures ({state.entries.length})</summary>
          <ul className="ak-list">
            {[...state.entries].reverse().map((e) => (
              <li key={e.recorded_on} className="ak-row">
                <span>
                  {e.value.toLocaleString('fr-FR')} kg
                  <small>{day(e.recorded_on)}</small>
                </span>
                <button
                  type="button"
                  className="btn line"
                  disabled={busy}
                  aria-label={`Supprimer la mesure du ${day(e.recorded_on)}`}
                  onClick={() => void run(() => deleteMyWeight(supabase, e.recorded_on))}
                >
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <details className="more-details">
        <summary>Retirer mon consentement</summary>
        <p>Toutes vos mesures seront supprimées, sans retour possible.</p>
        <button
          type="button"
          className="btn ak-danger-btn"
          disabled={busy}
          onClick={() => void run(() => withdrawMyBodyMetricsConsent(supabase))}
        >
          Retirer et tout supprimer
        </button>
      </details>
    </>
  );
}
