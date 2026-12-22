/**
 * Dernière visite du Cercle, gardée sur l'appareil : le serveur ne sait pas quand on l'ouvre.
 * Elle sert à ne pas annoncer deux fois le même commentaire sur l'accueil.
 */
const key = (userId: string) => `myrte.cercle-vu.${userId}`;

export function lastCircleVisit(userId: string): string | null {
  try {
    return localStorage.getItem(key(userId));
  } catch {
    return null;
  }
}

export function markCircleVisit(userId: string, at = new Date()): void {
  try {
    localStorage.setItem(key(userId), at.toISOString());
  } catch {
    // Stockage refusé : la nouvelle reste affichée un jour, sans gravité.
  }
}
