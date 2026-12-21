import { useState } from 'react';
import {
  activateSessionPlanB,
  COUNTERFACTUAL_ANSWERS,
  setSessionPlanB,
  type CounterfactualAnswer,
} from '@myrte/database';
import { ChevronRightIcon, StatusMark } from '@myrte/ui';
import { DAY_CONDITIONS, toggleDayCondition, type DayCondition } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

export interface HomePlanBSession {
  id: string;
  plan_b_description?: string | null | undefined;
}

interface HomePlanBCardProps {
  session: HomePlanBSession;
  onUpdated?: () => void;
  /** Ouvert d'emblée (« Adapter » depuis l'accueil). */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}

/** Le Plan B d'une séance : une réponse à part entière, repliée tant qu'on ne la choisit pas. */
export function HomePlanBCard({
  session,
  onUpdated,
  expanded,
  onExpandedChange,
}: HomePlanBCardProps) {
  const [planBText, setPlanBText] = useState(session.plan_b_description ?? '');
  const [dayConditions, setDayConditions] = useState<DayCondition[]>([]);
  const [counterfactual, setCounterfactual] = useState<CounterfactualAnswer | null>(null);
  const [busy, setBusy] = useState(false);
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

  if (!expanded && !status && !error)
    return (
      <button
        type="button"
        className="ak-choice ak-choice-planb"
        aria-expanded={false}
        onClick={() => onExpandedChange(true)}
      >
        <StatusMark state="planb" />
        <span>
          <strong>Adapter avec mon Plan B</strong>
          <small>{session.plan_b_description ?? 'Plus court, plus doux, à un autre moment'}</small>
        </span>
        <ChevronRightIcon size={18} />
      </button>
    );

  return (
    <section className="ak-card ak-planb" aria-labelledby="home-planb-title">
      <div className="ak-planb-head">
        <StatusMark state="planb" />
        <h2 id="home-planb-title" className="h3">
          Mon Plan B
        </h2>
      </div>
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
                className="chip"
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

        <div className="ak-actions">
          <button
            type="button"
            className="btn now big"
            disabled={busy}
            onClick={() => void onActivatePlanB()}
          >
            {busy ? 'Adaptation…' : 'Activer le Plan B (séance adaptée)'}
          </button>
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={() => {
              setError(null);
              onExpandedChange(false);
            }}
          >
            Choisir une autre réponse
          </button>
        </div>
      </div>
    </section>
  );
}
