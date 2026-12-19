import { LoadingState } from '@myrte/ui';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { usePrivateRead } from '../lib/usePrivateRead';
import { loadStudyOverview, studyError } from './overview';

const declinedKey = (userId: string) => `myrte:study-offer-declined:${userId}`;

// Repli en mémoire : si le stockage local est bloqué, un refus doit quand même mener au profil.
const declinedInMemory = new Set<string>();

export function markStudyOfferDeclined(userId: string): void {
  declinedInMemory.add(userId);
  try {
    window.localStorage.setItem(declinedKey(userId), '1');
  } catch {
    // Sans stockage local, l'offre sera simplement reproposée : aucune donnée n'est perdue.
  }
}

function wasDeclined(userId: string): boolean {
  if (declinedInMemory.has(userId)) return true;
  try {
    return window.localStorage.getItem(declinedKey(userId)) === '1';
  } catch {
    return false;
  }
}

/**
 * Première étape du parcours d'arrivée (maquette, CDC V2 §9.2) : l'étude est proposée avant le
 * profil. Sont dispensés de l'offre : une étude fermée, une personne déjà inscrite ou retirée,
 * un refus déjà donné sur cet appareil, et toute erreur de lecture (rien ne doit bloquer l'accès
 * à l'application).
 */
export function StudyOfferFirst() {
  const { user } = useAuth();
  const location = useLocation();
  const { data, error, phase } = usePrivateRead(loadStudyOverview, studyError);

  if (phase === 'loading') return <LoadingState label="Chargement…" />;
  const offer =
    !error &&
    data &&
    data.enrollment === 'open' &&
    !data.participating &&
    !data.withdrawn &&
    user?.id &&
    !wasDeclined(user.id);
  if (!offer) return <Outlet />;
  return <Navigate to="/bienvenue/etude" replace state={location.state} />;
}
