/** Relance des notifications (décision d'Axel du 20/12/2026) : expliquer pourquoi, puis relancer
 *  avec tact. Le refus reste possible et l'appli marche sans. */

export const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const NUDGE_KEY = 'myrte.nudge.notifications.at';

export type NudgeKind = 'ask' | 'blocked';

export interface NudgeInput {
  /** Résultat de pushSupportState() : 'default' | 'denied' | 'granted' | 'unsupported'. */
  permission: string;
  /** Les notifications comptent surtout sur téléphone, dans l'appli installée. */
  phone: boolean;
  standalone: boolean;
  lastDismissedAt: number | null;
  now: number;
}

export function nudgeToShow(input: NudgeInput): NudgeKind | null {
  if (!input.phone || !input.standalone) return null;
  if (input.permission === 'granted' || input.permission === 'unsupported') return null;
  if (input.lastDismissedAt !== null && input.now - input.lastDismissedAt < NUDGE_COOLDOWN_MS)
    return null;
  return input.permission === 'denied' ? 'blocked' : 'ask';
}

export function readLastDismissed(): number | null {
  try {
    const raw = window.localStorage.getItem(NUDGE_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

export function writeDismissed(at: number): void {
  try {
    window.localStorage.setItem(NUDGE_KEY, String(at));
  } catch {
    /* stockage indisponible : la carte reviendra, sans conséquence */
  }
}
