import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';

// Functional route access only. Claude will decide the final responsive
// hierarchy, menu presentation and design system after the Codex review.
const links = [
  { to: '/accueil', label: 'Accueil' },
  { to: '/semaine', label: 'Ma semaine' },
  { to: '/objectifs', label: 'Objectifs' },
  { to: '/seances/spontanee', label: 'Activité spontanée' },
  { to: '/suivi/historique', label: 'Historique' },
  { to: '/suivi/bilans', label: 'Bilans' },
  { to: '/suivi/tendances', label: 'Tendances' },
  { to: '/cercle', label: 'Cercle' },
  { to: '/profil', label: 'Profil' },
  { to: '/parametres/activites', label: 'Mes activités' },
  { to: '/parametres/confidentialite', label: 'Confidentialité' },
  { to: '/parametres/notifications', label: 'Notifications' },
  { to: '/parametres/donnees', label: 'Mes données' },
  { to: '/parametres/affichage', label: 'Affichage' },
  { to: '/etude', label: 'Étude' },
  { to: '/aide', label: 'Aide' },
] as const;

const publicRoutes = new Set([
  '/connexion',
  '/inscription',
  '/mot-de-passe-oublie',
  '/nouveau-mot-de-passe',
  '/onboarding',
]);

export function AppNavigation() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  // Phone only: remembers the page where the menu was opened, so that it
  // closes by itself as soon as another page is shown.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const current = links.find((link) => pathname.startsWith(link.to));
  if (!user || publicRoutes.has(pathname)) return null;

  return (
    <nav className="web-nav" aria-label="Navigation principale">
      <button
        type="button"
        className="web-nav-toggle"
        aria-expanded={open}
        aria-controls="web-nav-links"
        onClick={() => setOpenOn(open ? null : pathname)}
      >
        {open ? 'Fermer le menu' : 'Menu'}
        {!open && current ? <span> · {current.label}</span> : null}
      </button>
      <ul id="web-nav-links" className={open ? 'is-open' : undefined}>
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.to === '/accueil'}
              onClick={() => setOpenOn(null)}
              className={({ isActive }) => (isActive ? 'is-active' : undefined)}
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
