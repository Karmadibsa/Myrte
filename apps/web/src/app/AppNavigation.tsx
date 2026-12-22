import { Link, NavLink, useLocation } from 'react-router';
import {
  BarChartIcon,
  ChevronLeftIcon,
  CalendarCheckIcon,
  TargetIcon,
  UserIcon,
  UsersIcon,
  type IconProps,
} from '@myrte/ui';
import { useEffect, useRef, type JSX } from 'react';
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

// Les cinq onglets du cahier des charges (§ Les 5 onglets de l'application utilisateur).
const sections: readonly Section[] = [
  {
    id: 'aujourdhui',
    label: 'Aujourd’hui',
    to: '/accueil',
    Icon: CalendarCheckIcon,
    prefixes: ['/accueil', '/semaine', '/seances'],
    subs: [
      { to: '/accueil', label: 'Accueil' },
      { to: '/semaine', label: 'Ma semaine' },
      { to: '/seances/spontanee', label: 'Activité spontanée' },
    ],
  },
  {
    id: 'cercle',
    label: 'Cercle',
    to: '/cercle',
    Icon: UsersIcon,
    prefixes: ['/cercle'],
    subs: [
      { to: '/cercle', label: 'Amis' },
      { to: '/cercle/fil', label: 'Fil, défis et sorties' },
    ],
  },
  {
    id: 'objectifs',
    label: 'Objectifs',
    to: '/objectifs',
    Icon: TargetIcon,
    prefixes: ['/objectifs'],
    subs: [],
  },
  {
    id: 'bilan',
    label: 'Bilan',
    to: '/suivi',
    Icon: BarChartIcon,
    prefixes: ['/suivi'],
    subs: [
      { to: '/suivi', label: 'Résumé' },
      { to: '/suivi/bilans', label: 'Bilans' },
      { to: '/suivi/tendances', label: 'Tendances' },
      { to: '/suivi/historique', label: 'Historique' },
    ],
  },
  {
    id: 'profil',
    label: 'Profil',
    to: '/reglages',
    Icon: UserIcon,
    prefixes: ['/reglages', '/profil', '/parametres', '/etude', '/aide'],
    // Huit pages : trop pour une rangée de choix. Elles vivent dans la liste de réglages.
    subs: [],
  },
];

const publicRoutes = new Set([
  '/connexion',
  '/bienvenue',
  '/inscription',
  '/mot-de-passe-oublie',
  '/nouveau-mot-de-passe',
  '/liste-attente/quitter',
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
  const current = sections.find((section) => inSection(pathname, section));
  const subRef = useRef<HTMLUListElement>(null);

  // La page active reste visible dans la rangée défilante, sans faire défiler la page elle-même.
  useEffect(() => {
    const list = subRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !active) return;
    list.scrollTo({
      left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2,
      behavior: 'auto',
    });
  }, [pathname, user]);

  // Indice de défilement : un fondu sur le bord tant qu'il reste des pages hors écran.
  useEffect(() => {
    const list = subRef.current;
    if (!list) return;
    const update = () => {
      const more = list.scrollLeft + list.clientWidth < list.scrollWidth - 4;
      const before = list.scrollLeft > 4;
      list.dataset.fadeEnd = more ? 'true' : 'false';
      list.dataset.fadeStart = before ? 'true' : 'false';
    };
    update();
    list.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      list.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [pathname, user]);

  if (!user || publicRoutes.has(pathname)) return null;

  return (
    <>
      <nav className="web-nav" aria-label="Navigation principale">
        <ul>
          {sections.map(({ id, label, to, Icon }) => {
            const active = current?.id === id;
            return (
              <li key={id}>
                {/* Link et non NavLink : NavLink retire aria-current dès que l'adresse n'est pas la sienne
                    (« Aujourd'hui » sur /semaine), alors que l'onglet reste celui de la rubrique. */}
                <Link
                  to={to}
                  viewTransition
                  {...(active ? { className: 'is-active', 'aria-current': 'page' as const } : {})}
                >
                  {active ? <span className="web-nav-pill" aria-hidden="true" /> : null}
                  <Icon className="web-nav-ic" size={22} />
                  <span className="web-nav-label">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {current?.id === 'profil' && pathname !== '/reglages' ? (
        <nav className="web-subnav web-back" aria-label="Retour aux réglages">
          <Link to="/reglages" viewTransition>
            <ChevronLeftIcon size={18} />
            <span>Profil</span>
          </Link>
        </nav>
      ) : null}
      {current && current.subs.length > 0 ? (
        <nav className="web-subnav" aria-label={`Pages de la rubrique ${current.label}`}>
          <ul ref={subRef}>
            {current.subs.map((sub) => (
              <li key={sub.to}>
                <NavLink to={sub.to} end viewTransition>
                  {({ isActive }) => (
                    <>
                      {isActive ? <span className="web-subnav-pill" aria-hidden="true" /> : null}
                      <span className="web-subnav-label">{sub.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </>
  );
}
