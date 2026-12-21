import { useCallback } from 'react';
import { Link } from 'react-router';
import { StatusMark } from '@myrte/ui';
import { getMyProfile, getWeekSessions } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { requireWeekSessions, type WeekSessionRow } from '../week/week-read-state';
import { sessionMark } from '../week/session-mark';
import { spontaneousSessionDate } from '../week/week-date';

const shift = (iso: string, days: number) => {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const mondayOf = (iso: string) => shift(iso, -((new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7));
const short = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' });
const long = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', timeZone: 'UTC' });
const at = (iso: string) => new Date(`${iso}T12:00:00Z`);

/** Même fuseau que get_week_sessions (profil), jamais celui du navigateur. */
function dayOf(session: WeekSessionRow, timezone: string): string | null {
  if (session.planning_precision === 'week') return null;
  if (session.origin === 'planned') return session.planned_date;
  return session.actual_started_at
    ? spontaneousSessionDate(session.actual_started_at, timezone)
    : null;
}

/** La semaine d'un coup d'œil. Un complément : si sa lecture échoue, il ne s'affiche pas. */
export function HomeWeekStrip({ today }: { today: string }) {
  const monday = mondayOf(today);
  const load = useCallback(async () => {
    const [week, profile] = await Promise.all([
      getWeekSessions(supabase, monday),
      getMyProfile(supabase),
    ]);
    if (week.error) throw week.error;
    if (profile.error) throw profile.error;
    return {
      rows: requireWeekSessions(week.data),
      timezone: (profile.data?.timezone as string | null | undefined) ?? 'Europe/Paris',
    };
  }, [monday]);
  const { data, phase } = usePrivateRead(load, stripError);
  if (phase === 'error') return null;
  return (
    <Link className="ak-strip" to="/semaine" aria-busy={phase === 'loading'}>
      <span className="sr">Ma semaine : </span>
      {Array.from({ length: 7 }, (_, index) => {
        const day = shift(monday, index);
        // La séance la plus parlante du jour : la première qui attend encore, sinon la première.
        const sessions =
          data?.rows.filter((session) => dayOf(session, data.timezone) === day) ?? [];
        const shown = sessions.find((session) => !session.result_status) ?? sessions[0];
        const mark = shown ? sessionMark(shown, today) : null;
        return (
          <span key={day} className="ak-strip-day" data-today={day === today}>
            <span aria-hidden="true">{short.format(at(day)).replace('.', '')}</span>
            <StatusMark state={mark?.state ?? 'off'} />
            {mark ? (
              <span className="sr">
                {long.format(at(day))}, {mark.label.toLowerCase()}.{' '}
              </span>
            ) : null}
          </span>
        );
      })}
    </Link>
  );
}

const stripError = () => 'week_strip_unavailable';
