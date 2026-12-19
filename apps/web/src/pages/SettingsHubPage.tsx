import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BODY_METRICS_ENABLED } from '../body-metrics/enabled';
import {
  BellIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  FormGroup,
  HelpCircleIcon,
  LockIcon,
  NavRow,
  ShieldCheckIcon,
  ScaleIcon,
  SlidersIcon,
  SunIcon,
  UserIcon,
  type NavLinkComponent,
} from '@myrte/ui';

const RouterLink: NavLinkComponent = ({ to, className, children, onClick }) => (
  <Link
    to={to}
    viewTransition
    {...(className ? { className } : {})}
    {...(onClick ? { onClick } : {})}
  >
    {children}
  </Link>
);

type Row = { label: string; to: string; icon: ReactNode };
type Group = { title: string; rows: readonly Row[] };

const size = 18;

const groups: readonly Group[] = [
  {
    title: 'Moi',
    rows: [
      { label: 'Profil et repères', to: '/profil', icon: <UserIcon size={size} /> },
      {
        label: 'Mes activités',
        to: '/parametres/activites',
        icon: <CalendarCheckIcon size={size} />,
      },
      ...(BODY_METRICS_ENABLED
        ? [{ label: 'Poids (privé)', to: '/profil/poids', icon: <ScaleIcon size={size} /> }]
        : []),
    ],
  },
  {
    title: 'Confidentialité et partage',
    rows: [
      {
        label: 'Confidentialité',
        to: '/parametres/confidentialite',
        icon: <ShieldCheckIcon size={size} />,
      },
    ],
  },
  {
    title: 'Préférences',
    rows: [
      { label: 'Notifications', to: '/parametres/notifications', icon: <BellIcon size={size} /> },
      { label: 'Affichage', to: '/parametres/affichage', icon: <SunIcon size={size} /> },
    ],
  },
  {
    title: 'Mes données et l’étude',
    rows: [
      { label: 'Mes données', to: '/parametres/donnees', icon: <LockIcon size={size} /> },
      { label: 'Participation à l’étude', to: '/etude', icon: <BookOpenIcon size={size} /> },
    ],
  },
  {
    title: 'Besoin d’un coup de main ?',
    rows: [{ label: 'Aide', to: '/aide', icon: <HelpCircleIcon size={size} /> }],
  },
];

/** Les huit pages du profil, en une liste de réglages : un seul coup d'œil, jamais de défilement caché. */
export function SettingsHubPage() {
  return (
    <section className="hub" aria-labelledby="hub-title">
      <h1 id="hub-title">Profil</h1>
      <p className="hub-lead">
        <SlidersIcon className="hub-lead-ic" size={16} /> Vos réglages, vos données et l’aide, au
        même endroit.
      </p>
      {groups.map((group) => (
        <FormGroup key={group.title} title={group.title} titleAs="h2">
          {group.rows.map((row) => (
            <NavRow key={row.to} label={row.label} icon={row.icon} href={row.to} as={RouterLink} />
          ))}
        </FormGroup>
      ))}
    </section>
  );
}
