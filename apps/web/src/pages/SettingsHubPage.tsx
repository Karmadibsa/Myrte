import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { getMyProfile } from '@myrte/database';
import {
  BellIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  ChevronRightIcon,
  HelpCircleIcon,
  LockIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SunIcon,
} from '@myrte/ui';
import { BODY_METRICS_ENABLED } from '../body-metrics/enabled';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { SignOutSection } from '../profile/SignOutSection';

type Row = { label: string; to: string; icon: ReactNode };

const size = 20;

const groups: readonly { id: string; title: string; rows: readonly Row[] }[] = [
  {
    id: 'hub-settings',
    title: 'Réglages',
    rows: [
      {
        label: 'Mes activités',
        to: '/parametres/activites',
        icon: <CalendarCheckIcon size={size} />,
      },
      ...(BODY_METRICS_ENABLED
        ? [{ label: 'Poids (privé)', to: '/profil/poids', icon: <ScaleIcon size={size} /> }]
        : []),
      { label: 'Notifications', to: '/parametres/notifications', icon: <BellIcon size={size} /> },
      { label: 'Affichage', to: '/parametres/affichage', icon: <SunIcon size={size} /> },
    ],
  },
  {
    id: 'hub-data',
    title: 'Vie privée et étude',
    rows: [
      {
        label: 'Confidentialité et partage',
        to: '/parametres/confidentialite',
        icon: <ShieldCheckIcon size={size} />,
      },
      { label: 'Mes données', to: '/parametres/donnees', icon: <LockIcon size={size} /> },
      { label: 'Participation à l’étude', to: '/etude', icon: <BookOpenIcon size={size} /> },
      { label: 'Aide', to: '/aide', icon: <HelpCircleIcon size={size} /> },
    ],
  },
];

async function loadName(): Promise<string | null> {
  const { data, error } = await getMyProfile(supabase);
  if (error) throw error;
  const name: unknown = (data as { display_name?: unknown } | null)?.display_name;
  return typeof name === 'string' && name.trim() ? name.trim() : null;
}
const nameError = (cause: unknown) => publicErrorMessage(cause, 'profile');

/** Profil : la personne d'abord, ses réglages ensuite, la déconnexion en bas. Un seul écran. */
export function SettingsHubPage() {
  // Sans réseau, la carte garde un titre neutre : le nom n'est qu'un repère.
  const { data: name } = usePrivateRead(loadName, nameError);
  return (
    <section className="ak-page ak-hub" aria-labelledby="hub-title">
      <h1 id="hub-title" className="h1">
        Profil
      </h1>
      <Link to="/profil" className="ak-me" viewTransition>
        <span className="ak-me-initial" aria-hidden="true">
          {(name ?? 'Moi').slice(0, 1).toLocaleUpperCase('fr-FR')}
        </span>
        <span>
          <strong>{name ?? 'Mon profil'}</strong>
          <small>Profil et repères</small>
        </span>
        <ChevronRightIcon size={20} />
      </Link>
      {groups.map((group) => (
        <section key={group.id} className="ak-block" aria-labelledby={group.id}>
          <h2 id={group.id} className="h3">
            {group.title}
          </h2>
          <ul className="ak-list">
            {group.rows.map((row) => (
              <li key={row.to}>
                <Link to={row.to} className="ak-row" viewTransition>
                  <span className="ak-row-ic" aria-hidden="true">
                    {row.icon}
                  </span>
                  <span>{row.label}</span>
                  <ChevronRightIcon size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <SignOutSection />
    </section>
  );
}
