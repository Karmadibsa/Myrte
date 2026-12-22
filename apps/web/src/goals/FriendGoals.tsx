import { useCallback } from 'react';
import { getFriendGoals, type FriendGoal } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { formatGoalValue, requireFriendGoals } from './goals';

const readError = (cause: unknown) => publicErrorMessage(cause, 'goals');

function figures(goal: FriendGoal): string {
  if (goal.status === 'achieved') return 'Atteint';
  if (goal.current_value === null) return 'Vient de commencer';
  if (goal.category === 'wellbeing') return `${formatGoalValue(goal.current_value, null)} / 10`;
  const now = formatGoalValue(goal.current_value, goal.unit);
  return goal.target_value === null
    ? now
    : `${now} sur ${formatGoalValue(goal.target_value, goal.unit)}`;
}

/** Les objectifs qu'un ami a choisi de montrer. Rien ne s'affiche s'il n'en montre aucun. */
export function FriendGoals({ ownerId }: { ownerId: string }) {
  const load = useCallback(async () => {
    const result = await getFriendGoals(supabase, ownerId);
    if (result.error) throw result.error;
    return requireFriendGoals(result.data);
  }, [ownerId]);
  const { data } = usePrivateRead(load, readError);
  if (!data || data.length === 0) return null;
  return (
    <section className="ak-card" aria-labelledby="friend-goals-title" data-user-content>
      <h2 id="friend-goals-title" className="h3">
        Ses objectifs
      </h2>
      <ul className="ak-friends">
        {data.map((goal) => (
          <li key={goal.id}>
            <strong>{goal.title}</strong>
            <p className="ak-fine">{figures(goal)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
