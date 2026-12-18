import { NavLink, useLocation } from 'react-router';
import {
  BarChartIcon,
  CalendarCheckIcon,
  CompassIcon,
  UserIcon,
  UsersIcon,
  type IconProps,
} from '@myrte/ui';
import type { JSX } from 'react';
import { useAuth } from '../auth/AuthProvider';

type SubLink = { to: string; label: string };
type Section = {
  id: string;
  label: string;
  to: string;
  Icon: (props: IconProps) => JSX.Element;
  /** Path prefixes that keep this section highlighted. */
  prefixes: readonly string[];
  /** Pages of the section, shown as a second row of the header. */
  subs: readonly SubLink[];
};

const sections: readonly Section[] = [
  {
    id: 'accueil',
    label: 'Accueil',
    to: '/accueil',
    Icon: CompassIcon,
    prefixes: ['/accueil'],
    subs: [],
  },
  {
    id: 'semaine',
    label: 'Ma semaine',
    to: '/semaine',
    Icon: CalendarCheckIcon,
    prefixes: ['/semaine', '/seances'],
    subs: [
      { to: '/semaine', label: 'Ma semaine' },
      { to: '/seances/spontanee', label: 'Activité spontanée' },
    ],
  },
  {
    id: 'suivi',
    label: 'Suivi',
    to: '/suivi/bilans',
    Icon: BarChartIcon,
    prefixes: ['/suivi', '/objectifs'],
    subs: [
      { to: '/suivi/bilans', label: 'Bilans' },
      { to: '/suivi/tendances', label: 'Tendances' },
      { to: '/suivi/historique', label: 'Historique' },
      { to: '/objectifs', label: 'Objectifs' },
    ],
  },
  {
    id: 'cercle',
    label: 'Cercle',
    to: '/cercle',
    Icon: UsersIcon,
    prefixes: ['/cercle'],
    subs: [],
  },
  {
    id: 'profil',
    label: 'Profil',
    to: '/profil',
    Icon: UserIcon,
    prefixes: ['/profil', '/parametres', '/etude', '/aide'],
    subs: [
      { to: '/profil', label: 'Profil' },
      { to: '/parametres/activites', label: 'Mes activités' },
      { to: '/parametres/confidentialite', label: 'Confidentialité' },
      { to: '/parametres/notifications', label: 'Notifications' },
      { to: '/parametres/donnees', label: 'Mes données' },
      { to: '/parametres/affichage', label: 'Affichage' },
      { to: '/etude', label: 'Étude' },
      { to: '/aide', label: 'Aide' },
    ],
  },
];

const publicRoutes = new Set([
  '/connexion',
  '/inscription',
  '/mot-de-passe-oublie',
  '/nouveau-mot-de-passe',
  '/onboarding',
]);

function inSection(pathname: string, section: Section): boolean {
  return section.prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Five tabs, as in the specification: a bar at the top on a computer, a bar at the bottom
 * of the screen on a phone. The pages of the current tab are listed under the header.
 */
export function AppNavigation() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user || publicRoutes.has(pathname)) return null;

  const current = sections.find((section) => inSection(pathname, section));

  return (
    <>
      <nav className="web-nav" aria-label="Navigation principale">
        <ul>
          {sections.map(({ id, label, to, Icon }) => {
            const active = current?.id === id;
            return (
              <li key={id}>
                <NavLink
                  to={to}
                  {...(active ? { className: 'is-active', 'aria-current': 'page' as const } : {})}
                >
                  <Icon className="web-nav-ic" size={22} />
                  <span>{label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
      {current && current.subs.length > 0 ? (
        <nav className="web-subnav" aria-label={`Pages de la rubrique ${current.label}`}>
          <ul>
            {current.subs.map((sub) => (
              <li key={sub.to}>
                <NavLink to={sub.to} end>
                  {sub.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </>
  );
}
