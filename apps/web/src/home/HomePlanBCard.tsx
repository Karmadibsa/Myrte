import { useState } from 'react';
import { activateSessionPlanB, setSessionPlanB, type DayCondition } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

const DAY_CONDITIONS: ReadonlyArray<{ value: DayCondition; label: string }> = [
  { value: 'tired', label: 'Fatigue' },
  { value: 'rain', label: 'Météo' },
  { value: 'busy', label: 'Journée chargée' },
  { value: 'low_mood', label: 'Élan bas' },
  { value: 'pain', label: 'Gêne / douleur' },
  { value: 'other', label: 'Autre' },
];

export interface HomePlanBSession {
  id: string;
  planned_date: string | null;
  planned_time: string | null;
  planned_week_start: string | null;
}

interface HomePlanBCardProps {
  session: HomePlanBSession;
  onUpdated?: () => void;
}

export function HomePlanBCard({ session, onUpdated }: HomePlanBCardProps) {
  const [planBText, setPlanBText] = useState('');
  const [dayCondition, setDayCondition] = useState<DayCondition>('tired');
  const [counterfactualSaved, setCounterfactualSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSavePlanB() {
    const trimmed = planBText.trim();
    if (!trimmed) {
      setError('Indiquez une alternative courte pour votre Plan B (ex. : marche 15 min).');
      return;
    }
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const result = await setSessionPlanB(supabase, {
        sessionId: session.id,
        planBDescription: trimmed,
      });
      if (result.error) throw result.error;
      setStatus('Plan B enregistré pour cette séance.');
      onUpdated?.();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'home'));
    } finally {
      setBusy(false);
    }
  }

  async function onActivatePlanB() {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const trimmed = planBText.trim();
      if (trimmed) {
        const prep = await setSessionPlanB(supabase, {
          sessionId: session.id,
          planBDescription: trimmed,
        });
        if (prep.error) throw prep.error;
      }
      const result = await activateSessionPlanB(supabase, {
        sessionId: session.id,
        dayCondition,
        markCompleted: true,
        counterfactualSaved,
      });
      if (result.error) throw result.error;
      setStatus('Plan B activé et séance comptée comme adaptée.');
      onUpdated?.();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'home'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="planb-card" aria-labelledby="home-planb-title">
      <div className="planb-head">
        <span className="planb-badge">Plan B à portée de main</span>
        <h2 id="home-planb-title">Adapter la prochaine séance sans culpabiliser</h2>
        <p className="muted">
          Séance cible : {session.planned_date ?? session.planned_week_start}{' '}
          {session.planned_time ? `à ${session.planned_time.slice(0, 5)}` : ''}
        </p>
      </div>

      <div className="planb-field">
        <label htmlFor="home-planb-input">Alternative réaliste (optionnel)</label>
        <div className="planb-input-row">
          <input
            id="home-planb-input"
            type="text"
            maxLength={200}
            value={planBText}
            onChange={(e) => setPlanBText(e.target.value)}
            placeholder="Ex. : Marche tranquille 15 min ou étirements"
            disabled={busy}
          />
          <button
            type="button"
            className="btn-ghost"
            disabled={busy}
            onClick={() => void onSavePlanB()}
          >
            Enregistrer
          </button>
        </div>
      </div>

      <fieldset className="planb-fieldset">
        <legend>Contexte du jour</legend>
        <div className="planb-chips">
          {DAY_CONDITIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              disabled={busy}
              className={dayCondition === item.value ? 'pill active' : 'pill'}
              aria-pressed={dayCondition === item.value}
              onClick={() => setDayCondition(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="planb-check">
        <input
          type="checkbox"
          checked={counterfactualSaved}
          disabled={busy}
          onChange={(e) => setCounterfactualSaved(e.target.checked)}
        />
        <span>Sans ce Plan B, j’aurais probablement abandonné cette séance</span>
      </label>

      {error ? <p role="alert">{error}</p> : null}
      {status ? <p role="status">{status}</p> : null}

      <div className="planb-actions">
        <button type="button" disabled={busy} onClick={() => void onActivatePlanB()}>
          {busy ? 'Adaptation…' : 'Activer le Plan B (séance adaptée)'}
        </button>
      </div>
    </section>
  );
}
