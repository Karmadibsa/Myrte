import { useState } from 'react';
import {
  activateSessionPlanB,
  COUNTERFACTUAL_ANSWERS,
  setSessionPlanB,
  type CounterfactualAnswer,
} from '@myrte/database';
import { formatPlanned, formatPlannedWeek } from '../lib/format-planned';
import { DAY_CONDITIONS, toggleDayCondition, type DayCondition } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

export interface HomePlanBSession {
  id: string;
  planned_date: string | null;
  planned_time: string | null;
  planned_week_start: string | null;
  activity_label?: string | undefined;
  plan_b_description?: string | null | undefined;
}

interface HomePlanBCardProps {
  session: HomePlanBSession;
  onUpdated?: () => void;
}

export function HomePlanBCard({ session, onUpdated }: HomePlanBCardProps) {
  const [planBText, setPlanBText] = useState(session.plan_b_description ?? '');
  const [dayConditions, setDayConditions] = useState<DayCondition[]>([]);
  const [counterfactual, setCounterfactual] = useState<CounterfactualAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        dayConditions,
        markCompleted: true,
        counterfactualAnswer: counterfactual,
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
          {session.activity_label ? `${session.activity_label} · ` : ''}
          {session.planned_date
            ? formatPlanned(session.planned_date, session.planned_time)
            : session.planned_week_start
              ? formatPlannedWeek(session.planned_week_start)
              : 'Jour libre'}
        </p>
      </div>

      {expanded ? null : (
        <div className="planb-actions">
          <button type="button" onClick={() => setExpanded(true)} aria-expanded={false}>
            Adapter avec mon Plan B
          </button>
        </div>
      )}
      {expanded || status || error ? (
        <div className="planb-body">
          <div className="planb-field">
            <label htmlFor="home-planb-input">Alternative réaliste (facultatif)</label>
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
                  className={dayConditions.includes(item.value) ? 'pill active' : 'pill'}
                  aria-pressed={dayConditions.includes(item.value)}
                  onClick={() =>
                    setDayConditions((current) => toggleDayCondition(current, item.value))
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="planb-fieldset">
            <legend>
              Sans cette possibilité d’adaptation, qu’auriez-vous probablement fait ? (facultatif)
            </legend>
            {COUNTERFACTUAL_ANSWERS.map((item) => (
              <label key={item.value} className="planb-check">
                <input
                  type="radio"
                  name="counterfactual"
                  checked={counterfactual === item.value}
                  disabled={busy}
                  onChange={() => setCounterfactual(item.value)}
                />
                <span>{item.label}</span>
              </label>
            ))}
            <p className="muted">
              C’est une déclaration de votre part, pas une preuve que la séance a été sauvée.
            </p>
          </fieldset>

          {error ? <p role="alert">{error}</p> : null}
          {status ? <p role="status">{status}</p> : null}

          <div className="planb-actions">
            <button type="button" disabled={busy} onClick={() => void onActivatePlanB()}>
              {busy ? 'Adaptation…' : 'Activer le Plan B (séance adaptée)'}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
