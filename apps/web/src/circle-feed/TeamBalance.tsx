import {
  applyChallengeTeams,
  suggestChallengeTeams,
  type TeamAffinity,
  type TeamPlace,
} from '@myrte/database';
import { InlineNotice } from '@myrte/ui';
import { useState } from 'react';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';
import { todayInZone } from '../trends/weekly-bars';
import { teamNames, teamsAreSettled, type TeamMember } from './team-balance';

const WISHES: readonly { id: TeamAffinity; label: string }[] = [
  { id: 'any', label: 'Peu importe' },
  { id: 'with', label: 'Avec mes proches' },
  { id: 'against', label: 'Contre mes proches' },
];

/** Myrte propose deux équipes équilibrées ; la personne qui a créé le défi décide. */
export function TeamBalance({
  challengeId,
  startsOn,
  members,
  onDone,
}: {
  challengeId: string;
  startsOn: string;
  members: TeamMember[];
  onDone: () => Promise<void>;
}) {
  const [proposal, setProposal] = useState<TeamPlace[] | null>(null);
  const [affinity, setAffinity] = useState<TeamAffinity>('any');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function suggest(wish: TeamAffinity) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    setAffinity(wish);
    const result = await suggestChallengeTeams(supabase, challengeId, wish);
    setBusy(false);
    if (result.error) return setError(socialErrorMessage(result.error));
    setProposal(result.data as TeamPlace[]);
  }

  async function apply(places: TeamPlace[]) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await applyChallengeTeams(supabase, challengeId, places);
    if (result.error) setError(socialErrorMessage(result.error));
    else setStatus('Équipes enregistrées.');
    setProposal(null);
    await onDone();
    setBusy(false);
  }

  // À deux, chacun son équipe : il n'y a rien à équilibrer.
  if (members.length < 3 || teamsAreSettled(members, startsOn, todayInZone()))
    return status ? <p role="status">{status}</p> : null;

  return (
    <div className="ak-stack">
      {proposal ? (
        <section className="ak-card" aria-labelledby="equipes-proposees">
          <h2 className="h3" id="equipes-proposees">
            Équipes proposées
          </h2>
          <div className="ak-pills" role="group" aria-label="Vous préférez jouer">
            {WISHES.map((wish) => (
              <button
                key={wish.id}
                type="button"
                className="ak-pill ak-pill-plain"
                aria-pressed={affinity === wish.id}
                disabled={busy}
                onClick={() => void suggest(wish.id)}
              >
                {wish.label}
              </button>
            ))}
          </div>
          <ul className="cf-teams">
            {([1, 2] as const).map((team) => (
              <li key={team}>
                <strong>Équipe {team}</strong>
                <span>{teamNames(members, proposal, team).join(', ') || 'Personne'}</span>
              </li>
            ))}
          </ul>
          <p className="ak-fine">
            Même nombre de personnes, à une près, et des contrats proches au total.
          </p>
          <div className="ak-after-actions">
            <button
              type="button"
              className="btn now"
              disabled={busy}
              onClick={() => void apply(proposal)}
            >
              Utiliser ces équipes
            </button>
            <button
              type="button"
              className="btn soft"
              disabled={busy}
              onClick={() => setProposal(null)}
            >
              Annuler
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          className="btn soft"
          disabled={busy}
          onClick={() => void suggest(affinity)}
        >
          Proposer des équipes équilibrées
        </button>
      )}
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {status ? <p role="status">{status}</p> : null}
    </div>
  );
}
